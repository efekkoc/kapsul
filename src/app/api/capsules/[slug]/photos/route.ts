import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createPresignedDownloadUrl } from "@/lib/r2";
import { createSupabaseSignedDownloadUrl } from "@/lib/supabase-storage";
import {
  isR2Configured,
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localListPhotos,
} from "@/lib/local-store";
import type { CapsuleRecord, PhotoRecord, RevealedPhoto } from "@/lib/types";
import { hasValidPinCookie } from "@/lib/pin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractFilmLabelFromKey(r2Key: string): string {
  if (r2Key.includes("__super8_video.") || /\.(mp4|webm)$/.test(r2Key)) {
    return "SUPER 8 · VİDEO";
  }
  if (r2Key.includes("__natural.")) return "DOĞAL KAMERA";
  if (r2Key.includes("__portra_400.")) return "KODAK PORTRA 400";
  if (r2Key.includes("__fisheye.")) return "35MM FİLM";
  if (r2Key.includes("__warm_leak.")) return "35MM IŞIK SIZINTISI";
  if (r2Key.includes("__ilford_bw.")) return "ILFORD HP5 B&W";
  if (r2Key.includes("__cinestill_800t.")) return "CINESTILL 800T";
  if (r2Key.includes("__kodak_gold.")) return "KODAK GOLD 200";
  return "35MM FİLM";
}

function extractPublicReactionCounts(
  raw: Record<string, unknown> | null | undefined
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (k !== "_byGuest" && typeof v === "number" && v > 0) {
      out[k] = v;
    }
  }
  return out;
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

    let capsule: CapsuleRecord | null = null;
    let records: PhotoRecord[] = [];

    if (!isSupabaseConfigured()) {
      capsule = await localGetCapsuleBySlug(cleanSlug);
      if (!capsule) {
        return NextResponse.json(
          { error: "Böyle bir kapsül bulunamadı." },
          { status: 404 }
        );
      }

      if (!hasValidPinCookie(request, cleanSlug, (capsule as CapsuleRecord & { pin_code?: string | null }).pin_code)) {
        return NextResponse.json(
          { error: "Bu kapsül şifreli. Fotoğrafları görmek için 4 haneli giriş kodunu doğrula." },
          { status: 403 }
        );
      }

      const serverNow = new Date();
      if (serverNow.getTime() < new Date(capsule.reveal_at).getTime()) {
        return NextResponse.json(
          {
            error: "Film henüz yıkanmadı! Fotoğraflar zamanı gelince açılacak.",
            serverNow: serverNow.toISOString(),
            revealAt: capsule.reveal_at,
          },
          { status: 403 }
        );
      }

      records = await localListPhotos(capsule.id);
    } else {
      const supabase = getSupabaseAdmin();

      const { data: fetchedCapsule, error: capsuleError } = await supabase
        .from("capsules")
        .select("*")
        .eq("slug", cleanSlug)
        .maybeSingle();

      if (capsuleError) {
        console.error("Gallery capsule lookup error:", capsuleError);
        return NextResponse.json(
          { error: "Kapsül bilgileri alınamadı." },
          { status: 500 }
        );
      }

      if (!fetchedCapsule) {
        return NextResponse.json(
          { error: "Böyle bir kapsül bulunamadı." },
          { status: 404 }
        );
      }

      capsule = fetchedCapsule as CapsuleRecord;

      if (!hasValidPinCookie(request, cleanSlug, (capsule as CapsuleRecord & { pin_code?: string | null }).pin_code)) {
        return NextResponse.json(
          { error: "Bu kapsül şifreli. Fotoğrafları görmek için 4 haneli giriş kodunu doğrula." },
          { status: 403 }
        );
      }

      const serverNow = new Date();
      if (serverNow.getTime() < new Date(capsule.reveal_at).getTime()) {
        return NextResponse.json(
          {
            error: "Film henüz yıkanmadı! Fotoğraflar zamanı gelince açılacak.",
            serverNow: serverNow.toISOString(),
            revealAt: capsule.reveal_at,
          },
          { status: 403 }
        );
      }

      const { data: photos, error: photosError } = await supabase
        .from("photos")
        .select("*")
        .eq("capsule_id", capsule.id)
        .order("created_at", { ascending: true });

      if (photosError) {
        console.error("Gallery photos fetch error:", photosError);
        return NextResponse.json(
          { error: "Fotoğraflar yüklenemedi." },
          { status: 500 }
        );
      }

      records = (photos ?? []) as PhotoRecord[];
    }

    const { searchParams } = new URL(request.url);
    const guestId = searchParams.get("guestId")?.trim() || null;

    const uniqueGuests = new Set(records.map((p) => p.guest_id));
    const useR2 = isR2Configured();
    const useSupabaseStorage = !useR2 && isSupabaseConfigured();

    const signedPhotos: RevealedPhoto[] = await Promise.all(
      records.map(async (photo) => {
        const url = useR2
          ? await createPresignedDownloadUrl({
              key: photo.r2_key,
              expiresInSeconds: 900,
            })
          : useSupabaseStorage
            ? await createSupabaseSignedDownloadUrl(photo.r2_key, 900)
            : `/api/local-storage/${photo.r2_key}`;

        const audioUrl = photo.audio_r2_key
          ? useR2
            ? await createPresignedDownloadUrl({
                key: photo.audio_r2_key,
                expiresInSeconds: 900,
              })
            : useSupabaseStorage
              ? await createSupabaseSignedDownloadUrl(photo.audio_r2_key, 900)
              : `/api/local-storage/${photo.audio_r2_key}`
          : null;

        const isVideo = /\.(mp4|webm)$/.test(photo.r2_key);
        const rawReactions =
          (photo.reactions as Record<string, unknown> | null) ?? {};
        const byGuest =
          (rawReactions._byGuest as Record<string, string[]> | undefined) ?? {};

        return {
          id: photo.id,
          guestId: photo.guest_id,
          guestName: photo.guest_name,
          url,
          audioUrl,
          mediaType: isVideo ? "video" : "image",
          filmLabel: extractFilmLabelFromKey(photo.r2_key),
          caption: photo.caption ?? null,
          reactions: extractPublicReactionCounts(rawReactions),
          myReactions: guestId ? byGuest[guestId] ?? [] : [],
          createdAt: photo.created_at,
        };
      })
    );

    return NextResponse.json({
      capsule,
      serverNow: new Date().toISOString(),
      totalPhotos: signedPhotos.length,
      participantCount: uniqueGuests.size,
      photos: signedPhotos,
    });
  } catch (err) {
    console.error("GET /api/capsules/[slug]/photos error:", err);
    return NextResponse.json(
      { error: "Galeri yüklenirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
