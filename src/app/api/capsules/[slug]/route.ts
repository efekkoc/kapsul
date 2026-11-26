import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localGetPhotoStats,
} from "@/lib/local-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
        capsule,
        serverNow: now.toISOString(),
        isRevealed: now.getTime() >= new Date(capsule.reveal_at).getTime(),
        ...stats,
      });
    }

    const supabase = getSupabaseAdmin();

    const { data: capsule, error: capsuleError } = await supabase
      .from("capsules")
      .select("*")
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
      capsule,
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
