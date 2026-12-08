import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { verifyR2ObjectExists } from "@/lib/r2";
import { verifySupabaseObjectExists } from "@/lib/supabase-storage";
import {
  isR2Configured,
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localInsertPhoto,
  localUploadExists,
} from "@/lib/local-store";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { hasValidPinCookie } from "@/lib/pin-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`photos:${ip}`, 60, 5 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSec);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz kayıt isteği." },
        { status: 400 }
      );
    }

    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
    const guestName =
      typeof body.guestName === "string" ? body.guestName.trim() : "";
    const r2Key = typeof body.r2Key === "string" ? body.r2Key.trim() : "";
    const rawCaption = typeof body.caption === "string" ? body.caption.trim() : "";
    const caption = rawCaption.length > 0 ? rawCaption.slice(0, 80) : null;

    if (!slug || guestId.length < 8 || guestId.length > 100) {
      return NextResponse.json(
        { error: "Eksik oturum bilgisi." },
        { status: 400 }
      );
    }

    if (guestName.length < 1 || guestName.length > 50) {
      return NextResponse.json(
        { error: "Geçerli bir isim girin." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const capsule = await localGetCapsuleBySlug(slug);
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

      const expectedPrefix = `capsules/${capsule.id}/`;
      if (
        !r2Key.startsWith(expectedPrefix) ||
        r2Key.includes("..") ||
        !/\.(webp|jpg|mp4|webm)$/.test(r2Key)
      ) {
        return NextResponse.json(
          { error: "Geçersiz fotoğraf anahtarı." },
          { status: 400 }
        );
      }

      const exists = isR2Configured()
        ? await verifyR2ObjectExists(r2Key)
        : await localUploadExists(r2Key);
      if (!exists) {
        return NextResponse.json(
          { error: "Fotoğraf depolama alanına ulaşmadı. Lütfen tekrar dene." },
          { status: 400 }
        );
      }

      try {
        const result = await localInsertPhoto({
          capsuleId: capsule.id,
          guestId,
          guestName,
          r2Key,
          caption,
        });
        return NextResponse.json(
          {
            photoId: result.photo.id,
            shotsUsed: result.shotsUsed,
            shotsRemaining: Math.max(0, result.maxShots - result.shotsUsed),
            maxShots: result.maxShots,
          },
          { status: 201 }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "SHOT_LIMIT_REACHED") {
          return NextResponse.json(
            { error: "Tüm poz haklarını kullandın!" },
            { status: 403 }
          );
        }
        if (msg === "CAPSULE_ALREADY_REVEALED") {
          return NextResponse.json(
            { error: "Film yıkandı, artık yeni poz eklenemez." },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    const supabase = getSupabaseAdmin();

    const { data: capsule, error: capsuleError } = await supabase
      .from("capsules")
      .select("id, max_shots, reveal_at, pin_code")
      .eq("slug", slug)
      .maybeSingle();

    if (capsuleError || !capsule) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    if (!hasValidPinCookie(request, slug, capsule.pin_code as string | null)) {
      return NextResponse.json(
        { error: "Bu kapsül şifreli. Önce 4 haneli giriş kodunu doğrula." },
        { status: 403 }
      );
    }

    const expectedPrefix = `capsules/${capsule.id}/`;
    if (
      !r2Key.startsWith(expectedPrefix) ||
      r2Key.includes("..") ||
      !/\.(webp|jpg|mp4|webm)$/.test(r2Key)
    ) {
      return NextResponse.json(
        { error: "Geçersiz fotoğraf anahtarı." },
        { status: 400 }
      );
    }

    if (Date.now() >= new Date(capsule.reveal_at).getTime()) {
      return NextResponse.json(
        { error: "Film yıkandı, artık yeni poz eklenemez." },
        { status: 403 }
      );
    }

    const exists = isR2Configured()
      ? await verifyR2ObjectExists(r2Key)
      : await verifySupabaseObjectExists(r2Key);
    if (!exists) {
      return NextResponse.json(
        { error: "Fotoğraf depolama alanına ulaşmadı. Lütfen tekrar dene." },
        { status: 400 }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("photos")
      .insert({
        capsule_id: capsule.id,
        guest_id: guestId,
        guest_name: guestName,
        r2_key: r2Key,
        ...(caption ? { caption } : {}),
      })
      .select("id, created_at")
      .single();

    if (insertError) {
      const msg = insertError.message || "";
      if (msg.includes("SHOT_LIMIT_REACHED")) {
        return NextResponse.json(
          { error: "Tüm poz haklarını kullandın!" },
          { status: 403 }
        );
      }
      if (msg.includes("CAPSULE_ALREADY_REVEALED")) {
        return NextResponse.json(
          { error: "Film yıkandı, artık yeni poz eklenemez." },
          { status: 403 }
        );
      }
      console.error("Photo insert error:", insertError);
      return NextResponse.json(
        { error: "Poz kaydedilemedi." },
        { status: 500 }
      );
    }

    const { count } = await supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("capsule_id", capsule.id)
      .eq("guest_id", guestId);

    const shotsUsed = count ?? 1;
    const shotsRemaining = Math.max(0, capsule.max_shots - shotsUsed);

    return NextResponse.json(
      {
        photoId: inserted.id,
        shotsUsed,
        shotsRemaining,
        maxShots: capsule.max_shots,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/photos error:", err);
    return NextResponse.json(
      { error: "Poz kaydedilirken sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
