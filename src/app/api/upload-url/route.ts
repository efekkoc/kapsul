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

export const runtime = "nodejs";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg"]);
const ALLOWED_FILMS = new Set(["kodak_gold", "ilford_bw", "cinestill_800t"]);

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz yükleme isteği." },
        { status: 400 }
      );
    }

    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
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

    if (!ALLOWED_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: "Yalnızca WebP veya JPEG görseller desteklenir." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Fotoğraf boyutu izin verilen sınırı aşıyor." },
        { status: 400 }
      );
    }

    let capsule: { id: string; max_shots: number; reveal_at: string } | null = null;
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
        .select("id, max_shots, reveal_at")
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

    const photoId = randomUUID();
    const ext = contentType === "image/webp" ? "webp" : "jpg";
    const r2Key = `capsules/${capsule.id}/${photoId}__${filmStock}.${ext}`;

    const uploadUrl = isR2Configured()
      ? await createPresignedUploadUrl({
          key: r2Key,
          contentType: contentType as "image/webp" | "image/jpeg",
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
