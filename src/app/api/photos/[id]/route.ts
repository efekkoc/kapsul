import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localDeletePhoto,
  localUpdatePhotoMeta,
} from "@/lib/local-store";
import { deleteSupabaseObjects } from "@/lib/supabase-storage";

export const runtime = "nodejs";

const ALLOWED_EMOJIS = new Set(["❤️", "🔥", "😂"]);

function sanitizeReactionCounts(
  raw: Record<string, unknown> | null | undefined
): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!raw) return counts;
  for (const [k, v] of Object.entries(raw)) {
    if (k !== "_byGuest" && typeof v === "number" && v > 0) {
      counts[k] = v;
    }
  }
  return counts;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const photoId = id?.trim();
    if (!photoId) {
      return NextResponse.json(
        { error: "Geçersiz fotoğraf kimliği." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz istek." },
        { status: 400 }
      );
    }

    const guestId =
      typeof body.guestId === "string" ? body.guestId.trim() : undefined;
    const caption =
      typeof body.caption === "string"
        ? body.caption.trim().slice(0, 80)
        : undefined;
    const audioR2Key =
      typeof body.audioR2Key === "string" ? body.audioR2Key.trim() : undefined;
    const reactionEmoji =
      typeof body.reactionEmoji === "string"
        ? body.reactionEmoji.trim()
        : undefined;

    if (reactionEmoji && !ALLOWED_EMOJIS.has(reactionEmoji)) {
      return NextResponse.json(
        { error: "Desteklenmeyen tepki." },
        { status: 400 }
      );
    }

    if (reactionEmoji && (!guestId || guestId.length < 8)) {
      return NextResponse.json(
        { error: "Tepki için oturum kimliği gerekli." },
        { status: 400 }
      );
    }

    if (caption === undefined && audioR2Key === undefined && !reactionEmoji) {
      return NextResponse.json(
        { error: "Güncellenecek alan belirtilmedi." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      try {
        const updated = await localUpdatePhotoMeta({
          photoId,
          guestId,
          caption,
          audioR2Key,
          reactionEmoji,
        });
        if (!updated) {
          return NextResponse.json(
            { error: "Fotoğraf bulunamadı." },
            { status: 404 }
          );
        }
        return NextResponse.json(updated);
      } catch (err) {
        if (err instanceof Error && err.message === "FORBIDDEN_CAPTION") {
          return NextResponse.json(
            { error: "Sadece kendi çektiğin fotoğrafa not ekleyebilirsin." },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: photo, error: fetchError } = await supabase
      .from("photos")
      .select("id, capsule_id, guest_id, caption, reactions")
      .eq("id", photoId)
      .maybeSingle();

    if (fetchError || !photo) {
      return NextResponse.json(
        { error: "Fotoğraf bulunamadı." },
        { status: 404 }
      );
    }

    const { data: capsule } = await supabase
      .from("capsules")
      .select("reveal_at")
      .eq("id", photo.capsule_id)
      .maybeSingle();

    if (!capsule || Date.now() < new Date(capsule.reveal_at).getTime()) {
      return NextResponse.json(
        { error: "Film henüz yıkanmadı." },
        { status: 403 }
      );
    }

    const updates: {
      caption?: string | null;
      audio_r2_key?: string | null;
      reactions?: Record<string, unknown>;
    } = {};

    if (caption !== undefined) {
      if (!guestId || photo.guest_id !== guestId) {
        return NextResponse.json(
          { error: "Sadece kendi çektiğin fotoğrafa not ekleyebilirsin." },
          { status: 403 }
        );
      }
      updates.caption = caption.length > 0 ? caption : null;
    }

    if (audioR2Key !== undefined) {
      if (!guestId || photo.guest_id !== guestId) {
        return NextResponse.json(
          { error: "Sadece kendi çektiğin fotoğrafa ses notu ekleyebilirsin." },
          { status: 403 }
        );
      }
      updates.audio_r2_key = audioR2Key.length > 0 ? audioR2Key : null;
    }

    const rawReactions =
      (photo.reactions as Record<string, unknown> | null) ?? {};
    const byGuest: Record<string, string[]> =
      rawReactions._byGuest && typeof rawReactions._byGuest === "object"
        ? { ...(rawReactions._byGuest as Record<string, string[]>) }
        : {};
    const counts = sanitizeReactionCounts(rawReactions);

    if (reactionEmoji && guestId) {
      const mine = new Set(byGuest[guestId] ?? []);
      if (mine.has(reactionEmoji)) {
        mine.delete(reactionEmoji);
        counts[reactionEmoji] = Math.max(0, (counts[reactionEmoji] ?? 1) - 1);
      } else {
        mine.add(reactionEmoji);
        counts[reactionEmoji] = (counts[reactionEmoji] ?? 0) + 1;
      }
      byGuest[guestId] = Array.from(mine);
      updates.reactions = {
        ...counts,
        _byGuest: byGuest,
      };
    }

    const { data: updated, error: updateError } = await supabase
      .from("photos")
      .update(updates)
      .eq("id", photoId)
      .select("id, caption, audio_r2_key, reactions")
      .single();

    if (updateError || !updated) {
      console.error("PATCH /api/photos/[id] update error:", updateError);
      return NextResponse.json(
        { error: "Güncellenemedi." },
        { status: 500 }
      );
    }

    const finalRaw =
      (updated.reactions as Record<string, unknown> | null) ?? {};
    const finalByGuest =
      (finalRaw._byGuest as Record<string, string[]> | undefined) ?? {};

    return NextResponse.json({
      id: updated.id,
      caption: updated.caption ?? null,
      reactions: sanitizeReactionCounts(finalRaw),
      myReactions: guestId ? finalByGuest[guestId] ?? [] : [],
    });
  } catch (err) {
    console.error("PATCH /api/photos/[id] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}

/**
 * Host-only individual photo moderation (permanent delete from gallery & storage).
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const photoId = id?.trim();
    const body = await request.json().catch(() => null);
    const hostToken =
      typeof body?.hostToken === "string" ? body.hostToken.trim() : "";

    if (!photoId || !hostToken) {
      return NextResponse.json(
        { error: "Geçersiz silme isteği." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      try {
        const deleted = await localDeletePhoto({ photoId, hostToken });
        if (!deleted) {
          return NextResponse.json(
            { error: "Fotoğraf bulunamadı." },
            { status: 404 }
          );
        }
        return NextResponse.json({ deleted: true });
      } catch (err) {
        if (err instanceof Error && err.message === "FORBIDDEN_HOST") {
          return NextResponse.json(
            { error: "Yalnızca ev sahibi bu fotoğrafı silebilir." },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: photo, error: fetchError } = await supabase
      .from("photos")
      .select("id, capsule_id, r2_key, audio_r2_key")
      .eq("id", photoId)
      .maybeSingle();

    if (fetchError || !photo) {
      return NextResponse.json(
        { error: "Fotoğraf bulunamadı." },
        { status: 404 }
      );
    }

    const { data: capsule } = await supabase
      .from("capsules")
      .select("host_token")
      .eq("id", photo.capsule_id)
      .maybeSingle();

    if (!capsule || !capsule.host_token || capsule.host_token !== hostToken) {
      return NextResponse.json(
        { error: "Yalnızca ev sahibi bu fotoğrafı silebilir." },
        { status: 403 }
      );
    }

    const keysToRemove = [photo.r2_key, photo.audio_r2_key].filter(
      (k): k is string => typeof k === "string" && k.length > 0
    );
    if (keysToRemove.length > 0) {
      await deleteSupabaseObjects(keysToRemove).catch(() => {});
    }

    const { error: deleteError } = await supabase
      .from("photos")
      .delete()
      .eq("id", photo.id);

    if (deleteError) {
      return NextResponse.json(
        { error: "Fotoğraf silinemedi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/photos/[id] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
