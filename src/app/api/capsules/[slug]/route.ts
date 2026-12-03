import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localDeleteCapsule,
  localGetCapsuleBySlug,
  localGetPhotoStats,
  localUpdateCapsuleRevealAt,
} from "@/lib/local-store";
import { deleteSupabaseObjects } from "@/lib/supabase-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toPublicCapsule(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    max_shots: row.max_shots as number,
    reveal_at: row.reveal_at as string,
    created_by: row.created_by as string,
    created_at: row.created_at as string,
    has_pin: Boolean(row.pin_code || row.has_pin),
    blind_mode: Boolean(row.blind_mode),
    frame_theme: row.frame_theme === "dark" ? ("dark" as const) : ("cream" as const),
    prompts: Array.isArray(row.prompts)
      ? (row.prompts as unknown[]).filter(
          (p): p is string => typeof p === "string" && p.trim().length > 0
        )
      : [],
  };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();

    if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
      return NextResponse.json(
        { error: "Geçersiz kapsül bağlantısı." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const guestId = searchParams.get("guestId")?.trim() || null;
    const hostTokenParam = searchParams.get("hostToken")?.trim() || null;

    if (!isSupabaseConfigured()) {
      const capsule = await localGetCapsuleBySlug(cleanSlug);
      if (!capsule) {
        return NextResponse.json(
          { error: "Böyle bir kapsül bulunamadı." },
          { status: 404 }
        );
      }
      const stats = await localGetPhotoStats(capsule.id, guestId);
      const now = new Date();
      return NextResponse.json({
        capsule: toPublicCapsule(capsule as unknown as Record<string, unknown>),
        serverNow: now.toISOString(),
        isRevealed: now.getTime() >= new Date(capsule.reveal_at).getTime(),
        ...stats,
      });
    }

    const supabase = getSupabaseAdmin();

    const { data: capsule, error: capsuleError } = await supabase
      .from("capsules")
      .select(
        "id, slug, title, max_shots, reveal_at, created_by, created_at, pin_code, host_token, blind_mode, frame_theme, prompts"
      )
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (capsuleError) {
      console.error("Capsule fetch error:", capsuleError);
      return NextResponse.json(
        { error: "Kapsül bilgileri alınamadı." },
        { status: 500 }
      );
    }

    if (!capsule) {
      return NextResponse.json(
        { error: "Böyle bir kapsül bulunamadı." },
        { status: 404 }
      );
    }

    const { data: photoMeta, error: photoMetaError } = await supabase
      .from("photos")
      .select("guest_id, guest_name, created_at")
      .eq("capsule_id", capsule.id);

    if (photoMetaError) {
      console.error("Photo metadata fetch error:", photoMetaError);
      return NextResponse.json(
        { error: "Kapsül istatistikleri alınamadı." },
        { status: 500 }
      );
    }

    const rows = photoMeta ?? [];
    const totalPhotos = rows.length;
    const uniqueGuests = new Set(rows.map((row) => row.guest_id));
    const guestShotsUsed = guestId
      ? rows.filter((row) => row.guest_id === guestId).length
      : 0;

    const isValidHost = Boolean(
      hostTokenParam && capsule.host_token && hostTokenParam === capsule.host_token
    );

    let participants:
      | { guestName: string; count: number; lastShotAt: string }[]
      | undefined;

    if (isValidHost) {
      const map = new Map<
        string,
        { guestName: string; count: number; lastShotAt: string }
      >();
      for (const row of rows) {
        const existing = map.get(row.guest_id);
        if (existing) {
          existing.count += 1;
          if (row.created_at > existing.lastShotAt) {
            existing.lastShotAt = row.created_at;
          }
        } else {
          map.set(row.guest_id, {
            guestName: row.guest_name,
            count: 1,
            lastShotAt: row.created_at,
          });
        }
      }
      participants = Array.from(map.values()).sort((a, b) => b.count - a.count);
    }

    const now = new Date();
    const isRevealed = now.getTime() >= new Date(capsule.reveal_at).getTime();

    const recentActivity = [...rows]
      .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
      .slice(0, 6)
      .map((r) => ({
        guestName: r.guest_name,
        createdAt: r.created_at,
      }));

    return NextResponse.json({
      capsule: toPublicCapsule(capsule as unknown as Record<string, unknown>),
      serverNow: now.toISOString(),
      isRevealed,
      totalPhotos,
      participantCount: uniqueGuests.size,
      guestShotsUsed,
      recentActivity,
      ...(participants ? { participants } : {}),
    });
  } catch (err) {
    console.error("GET /api/capsules/[slug] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}

/**
 * Host-only controls: "reveal_now" (unlock film immediately) or "extend_2h" (+2 hours).
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();
    const body = await request.json().catch(() => null);

    const hostToken =
      typeof body?.hostToken === "string" ? body.hostToken.trim() : "";
    const action = typeof body?.action === "string" ? body.action.trim() : "";

    if (!cleanSlug || !hostToken || !["reveal_now", "extend_2h"].includes(action)) {
      return NextResponse.json(
        { error: "Geçersiz ev sahibi isteği." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const existing = await localGetCapsuleBySlug(cleanSlug);
      if (!existing) {
        return NextResponse.json(
          { error: "Kapsül bulunamadı." },
          { status: 404 }
        );
      }
      const nextRevealAt =
        action === "reveal_now"
          ? new Date(Date.now() - 1000).toISOString()
          : new Date(
              Math.max(Date.now(), new Date(existing.reveal_at).getTime()) +
                2 * 60 * 60 * 1000
            ).toISOString();

      try {
        const updated = await localUpdateCapsuleRevealAt({
          slug: cleanSlug,
          hostToken,
          newRevealAtIso: nextRevealAt,
        });
        return NextResponse.json({
          capsule: updated,
          serverNow: new Date().toISOString(),
        });
      } catch (err) {
        if (err instanceof Error && err.message === "FORBIDDEN_HOST") {
          return NextResponse.json(
            { error: "Bu işlemi yalnızca kapsülün ev sahibi yapabilir." },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: lookupError } = await supabase
      .from("capsules")
      .select("id, reveal_at, host_token")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (lookupError || !existing) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    if (!existing.host_token || existing.host_token !== hostToken) {
      return NextResponse.json(
        { error: "Bu işlemi yalnızca kapsülün ev sahibi yapabilir." },
        { status: 403 }
      );
    }

    const nextRevealAt =
      action === "reveal_now"
        ? new Date(Date.now() - 1000).toISOString()
        : new Date(
            Math.max(Date.now(), new Date(existing.reveal_at).getTime()) +
              2 * 60 * 60 * 1000
          ).toISOString();

    const { data: updated, error: updateError } = await supabase
      .from("capsules")
      .update({ reveal_at: nextRevealAt })
      .eq("id", existing.id)
      .select(
        "id, slug, title, max_shots, reveal_at, created_by, created_at, pin_code"
      )
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Kapsül güncellenemedi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      capsule: toPublicCapsule(updated as unknown as Record<string, unknown>),
      serverNow: new Date().toISOString(),
    });
  } catch (err) {
    console.error("PATCH /api/capsules/[slug] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}

/**
 * Host-only permanent capsule & storage deletion.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();
    const body = await request.json().catch(() => null);
    const hostToken =
      typeof body?.hostToken === "string" ? body.hostToken.trim() : "";

    if (!cleanSlug || !hostToken) {
      return NextResponse.json(
        { error: "Geçersiz silme isteği." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      try {
        const deleted = await localDeleteCapsule({ slug: cleanSlug, hostToken });
        if (!deleted) {
          return NextResponse.json(
            { error: "Kapsül bulunamadı." },
            { status: 404 }
          );
        }
        return NextResponse.json({ deleted: true });
      } catch (err) {
        if (err instanceof Error && err.message === "FORBIDDEN_HOST") {
          return NextResponse.json(
            { error: "Bu kapsülü yalnızca ev sahibi silebilir." },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: lookupError } = await supabase
      .from("capsules")
      .select("id, host_token")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (lookupError || !existing) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    if (!existing.host_token || existing.host_token !== hostToken) {
      return NextResponse.json(
        { error: "Bu kapsülü yalnızca ev sahibi silebilir." },
        { status: 403 }
      );
    }

    const { data: photoRows } = await supabase
      .from("photos")
      .select("r2_key, audio_r2_key")
      .eq("capsule_id", existing.id);

    const keys = (photoRows ?? [])
      .flatMap((p) => [p.r2_key, p.audio_r2_key])
      .filter((k): k is string => typeof k === "string" && k.length > 0);

    if (keys.length > 0) {
      await deleteSupabaseObjects(keys).catch(() => {});
    }

    const { error: deleteError } = await supabase
      .from("capsules")
      .delete()
      .eq("id", existing.id);

    if (deleteError) {
      console.error("DELETE capsule error:", deleteError);
      return NextResponse.json(
        { error: "Kapsül silinemedi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/capsules/[slug] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
