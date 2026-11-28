import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localUpdatePhotoMeta,
} from "@/lib/local-store";

export const runtime = "nodejs";

const ALLOWED_EMOJIS = new Set(["❤️", "🔥", "😂"]);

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
      typeof body.caption === "string" ? body.caption.trim().slice(0, 80) : undefined;
    const reactionEmoji =
      typeof body.reactionEmoji === "string" ? body.reactionEmoji.trim() : undefined;

    if (reactionEmoji && !ALLOWED_EMOJIS.has(reactionEmoji)) {
      return NextResponse.json(
        { error: "Desteklenmeyen tepki." },
        { status: 400 }
      );
    }

    if (caption === undefined && !reactionEmoji) {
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
          reactionEmoji,
        });
        if (!updated) {
          return NextResponse.json(
            { error: "Fotoğraf bulunamadı." },
            { status: 404 }
          );
        }
        return NextResponse.json({
          id: updated.id,
          caption: updated.caption ?? null,
          reactions: updated.reactions ?? {},
        });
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

    // Verify capsule is already revealed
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
      reactions?: Record<string, number>;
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

    if (reactionEmoji) {
      const currentReactions =
        (photo.reactions as Record<string, number> | null) ?? {};
      updates.reactions = {
        ...currentReactions,
        [reactionEmoji]: (currentReactions[reactionEmoji] ?? 0) + 1,
      };
    }

    const { data: updated, error: updateError } = await supabase
      .from("photos")
      .update(updates)
      .eq("id", photoId)
      .select("id, caption, reactions")
      .single();

    if (updateError || !updated) {
      console.error("PATCH /api/photos/[id] update error:", updateError);
      return NextResponse.json(
        { error: "Güncellenemedi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: updated.id,
      caption: updated.caption ?? null,
      reactions: (updated.reactions as Record<string, number> | null) ?? {},
    });
  } catch (err) {
    console.error("PATCH /api/photos/[id] error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
