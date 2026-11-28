import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localGetPhotoStats,
  localUpdateCapsuleRevealAt,
} from "@/lib/local-store";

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
        "id, slug, title, max_shots, reveal_at, created_by, created_at, pin_code"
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
      .select("guest_id")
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

    const now = new Date();
    const isRevealed = now.getTime() >= new Date(capsule.reveal_at).getTime();

    return NextResponse.json({
      capsule: toPublicCapsule(capsule as unknown as Record<string, unknown>),
      serverNow: now.toISOString(),
      isRevealed,
      totalPhotos,
      participantCount: uniqueGuests.size,
      guestShotsUsed,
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
