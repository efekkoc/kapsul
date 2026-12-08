import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createPresignedUploadUrl } from "@/lib/r2";
import { createSupabaseSignedUploadUrl } from "@/lib/supabase-storage";
import {
  isR2Configured,
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localGetPhotoStats,
} from "@/lib/local-store";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { hasValidPinCookie } from "@/lib/pin-auth";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_VIDEO_BYTES = 12 * 1024 * 1024;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "video/mp4",
  "video/webm",
]);
const ALLOWED_AUDIO_TYPES = new Set(["audio/mp4", "audio/webm", "audio/ogg"]);
const ALLOWED_FILMS = new Set([
  "natural",
  "kodak_gold",
  "portra_400",
  "ilford_bw",
  "cinestill_800t",
  "warm_leak",
  "super8_video",
]);

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`upload-url:${ip}`, 60, 5 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSec);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz yükleme isteği." },
        { status: 400 }
      );
    }

    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
    const purpose = body.purpose === "voice_note" ? "voice_note" : "shot";
    const contentType =
      typeof body.contentType === "string" ? body.contentType.trim() : "";
    const rawFilmStock =
      typeof body.filmStock === "string" ? body.filmStock.trim() : "kodak_gold";
    const filmStock = ALLOWED_FILMS.has(rawFilmStock)
      ? rawFilmStock
      : "kodak_gold";
    const fileSize = Number(body.fileSize);

    if (!slug || guestId.length < 8 || guestId.length > 100) {
      return NextResponse.json(
        { error: "Eksik veya geçersiz oturum bilgisi." },
        { status: 400 }
      );
    }

    const baseContentType = contentType.split(";")[0].trim();

    if (purpose === "voice_note") {
      if (!ALLOWED_AUDIO_TYPES.has(baseContentType)) {
        return NextResponse.json(
          { error: "Yalnızca MP4, WebM veya OGG ses kaydı desteklenir." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_AUDIO_BYTES) {
        return NextResponse.json(
          { error: "Ses notu en fazla 2 MB olabilir." },
          { status: 400 }
        );
      }
    } else {
      if (!ALLOWED_TYPES.has(baseContentType)) {
        return NextResponse.json(
          { error: "Yalnızca WebP, JPEG, MP4 veya WebM desteklenir." },
          { status: 400 }
        );
      }

      const isVideo = baseContentType.startsWith("video/");
      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

      if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > maxBytes) {
        return NextResponse.json(
          {
            error: isVideo
              ? "Video boyutu en fazla 12 MB olabilir."
              : "Fotoğraf boyutu izin verilen sınırı aşıyor.",
          },
          { status: 400 }
        );
      }
    }

    let capsule: { id: string; max_shots: number; reveal_at: string; pin_code?: string | null } | null = null;
    let shotsUsed = 0;

    if (!isSupabaseConfigured()) {
      const localCapsule = await localGetCapsuleBySlug(slug);
      if (localCapsule) {
        capsule = localCapsule;
        const stats = await localGetPhotoStats(localCapsule.id, guestId);
        shotsUsed = stats.guestShotsUsed;
      }
    } else {
      const supabase = getSupabaseAdmin();
      const { data, error: capsuleError } = await supabase
        .from("capsules")
        .select("id, max_shots, reveal_at, pin_code")
        .eq("slug", slug)
        .maybeSingle();

      if (capsuleError) {
        console.error("Upload URL capsule lookup error:", capsuleError);
        return NextResponse.json(
          { error: "Kapsül doğrulanamadı." },
          { status: 500 }
        );
      }

      if (data) {
        capsule = data;
        const { count, error: countError } = await supabase
          .from("photos")
          .select("id", { count: "exact", head: true })
          .eq("capsule_id", data.id)
          .eq("guest_id", guestId);

        if (countError) {
          console.error("Shot count error:", countError);
          return NextResponse.json(
            { error: "Poz hakkı kontrol edilemedi." },
            { status: 500 }
          );
        }
        shotsUsed = count ?? 0;
      }
    }

    if (!capsule) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    if (!hasValidPinCookie(request, slug, capsule.pin_code)) {
      return NextResponse.json(
        { error: "Bu kapsül şifreli. Önce 4 haneli giriş kodunu doğrula." },
        { status: 403 }
      );
    }

    if (purpose !== "voice_note") {
      if (Date.now() >= new Date(capsule.reveal_at).getTime()) {
        return NextResponse.json(
          { error: "Film zaten yıkandı! Artık yeni poz çekilemez." },
          { status: 403 }
        );
      }

      if (shotsUsed >= capsule.max_shots) {
        return NextResponse.json(
          { error: "Tüm poz haklarını kullandın. Filmin yıkanmasını bekle!" },
          { status: 403 }
        );
      }
    }

    const photoId = randomUUID();
    const ext =
      baseContentType === "image/webp"
        ? "webp"
        : baseContentType === "image/jpeg"
          ? "jpg"
          : baseContentType === "video/mp4" || baseContentType === "audio/mp4"
            ? "mp4"
            : baseContentType === "audio/ogg"
              ? "ogg"
              : "webm";
    const r2Key =
      purpose === "voice_note"
        ? `capsules/${capsule.id}/audio-${photoId}.${ext}`
        : `capsules/${capsule.id}/${photoId}__${filmStock}.${ext}`;

    const uploadUrl = isR2Configured()
      ? await createPresignedUploadUrl({
          key: r2Key,
          contentType: baseContentType as
            | "image/webp"
            | "image/jpeg"
            | "video/mp4"
            | "video/webm",
          contentLength: fileSize,
          expiresInSeconds: 120,
        })
      : isSupabaseConfigured()
        ? await createSupabaseSignedUploadUrl(r2Key)
        : `/api/local-storage/${r2Key}`;

    return NextResponse.json({
      uploadUrl,
      r2Key,
      photoId,
      shotsUsed,
      maxShots: capsule.max_shots,
    });
  } catch (err) {
    console.error("POST /api/upload-url error:", err);
    return NextResponse.json(
      { error: "Yükleme bağlantısı oluşturulamadı." },
      { status: 500 }
    );
  }
}
