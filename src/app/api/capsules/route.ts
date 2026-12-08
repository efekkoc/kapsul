import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { generateSlug } from "@/lib/slug";
import { isSupabaseConfigured, localCreateCapsule } from "@/lib/local-store";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { setPinCookie } from "@/lib/pin-auth";

export const runtime = "nodejs";

const ALLOWED_MAX_SHOTS_MIN = 1;
const ALLOWED_MAX_SHOTS_MAX = 50;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`create-capsule:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(
        rl.retryAfterSec,
        "Kısa sürede çok fazla kapsül oluşturdun. Lütfen biraz bekleyip tekrar dene."
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz istek gövdesi." },
        { status: 400 }
      );
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const createdBy =
      typeof body.createdBy === "string" ? body.createdBy.trim() : "";
    const maxShots = Number(body.maxShots);
    const revealAtRaw =
      typeof body.revealAt === "string" ? body.revealAt : "";
    const rawPin = typeof body.pinCode === "string" ? body.pinCode.trim() : "";
    const pinCode = rawPin.length > 0 ? rawPin : null;
    const blindMode = Boolean(body.blindMode);
    const frameTheme = body.frameTheme === "dark" ? "dark" : "cream";
    const prompts = Array.isArray(body.prompts)
      ? body.prompts
          .filter((p: unknown): p is string => typeof p === "string")
          .map((p: string) => p.trim().slice(0, 60))
          .filter((p: string) => p.length > 0)
          .slice(0, 6)
      : [];

    if (pinCode !== null && !/^[0-9]{4}$/.test(pinCode)) {
      return NextResponse.json(
        { error: "Kapsül şifresi 4 haneli rakam olmalıdır." },
        { status: 400 }
      );
    }

    if (title.length < 1 || title.length > 80) {
      return NextResponse.json(
        { error: "Kapsül adı 1 ile 80 karakter arasında olmalıdır." },
        { status: 400 }
      );
    }

    if (createdBy.length < 1 || createdBy.length > 50) {
      return NextResponse.json(
        { error: "Ev sahibi adı 1 ile 50 karakter arasında olmalıdır." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(maxShots) ||
      maxShots < ALLOWED_MAX_SHOTS_MIN ||
      maxShots > ALLOWED_MAX_SHOTS_MAX
    ) {
      return NextResponse.json(
        { error: "Poz limiti 1 ile 50 arasında tam sayı olmalıdır." },
        { status: 400 }
      );
    }

    const revealAtDate = new Date(revealAtRaw);
    if (Number.isNaN(revealAtDate.getTime())) {
      return NextResponse.json(
        { error: "Geçerli bir film yıkanma zamanı seçin." },
        { status: 400 }
      );
    }

    if (revealAtDate.getTime() <= Date.now() + 10 * 1000) {
      return NextResponse.json(
        { error: "Filmin yıkanma saati gelecekte bir zaman olmalıdır." },
        { status: 400 }
      );
    }

    const maxFutureMs = 90 * 24 * 60 * 60 * 1000;
    if (revealAtDate.getTime() > Date.now() + maxFutureMs) {
      return NextResponse.json(
        { error: "Yıkanma saati en fazla 90 gün sonrası olabilir." },
        { status: 400 }
      );
    }

    const hostToken = randomBytes(24).toString("hex");

    if (!isSupabaseConfigured()) {
      const capsule = await localCreateCapsule({
        title,
        createdBy,
        maxShots,
        revealAtIso: revealAtDate.toISOString(),
        pinCode,
        hostToken,
        blindMode,
        frameTheme,
        prompts,
      });
      const response = NextResponse.json({ capsule, hostToken }, { status: 201 });
      if (pinCode) {
        setPinCookie(response, capsule.slug, pinCode);
      }
      return response;
    }

    const supabase = getSupabaseAdmin();

    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = generateSlug(7);
      const { data, error } = await supabase
        .from("capsules")
        .insert({
          slug,
          title,
          max_shots: maxShots,
          reveal_at: revealAtDate.toISOString(),
          created_by: createdBy,
          pin_code: pinCode,
          host_token: hostToken,
          blind_mode: blindMode,
          frame_theme: frameTheme,
          prompts,
        })
        .select(
          "id, slug, title, max_shots, reveal_at, created_by, created_at, blind_mode, frame_theme, prompts"
        )
        .single();

      if (!error && data) {
        const response = NextResponse.json(
          {
            capsule: { ...data, has_pin: Boolean(pinCode) },
            hostToken,
          },
          { status: 201 }
        );
        if (pinCode) {
          setPinCookie(response, data.slug as string, pinCode);
        }
        return response;
      }

      if (error?.code !== "23505") {
        console.error("Capsule insert error:", error);
        return NextResponse.json(
          { error: "Kapsül oluşturulurken bir hata oluştu." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { error: "Benzersiz kapsül bağlantısı üretilemedi. Lütfen tekrar deneyin." },
      { status: 500 }
    );
  } catch (err) {
    console.error("POST /api/capsules error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası. Ortam değişkenlerini kontrol edin." },
      { status: 500 }
    );
  }
}
