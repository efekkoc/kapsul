import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localGetCapsuleBySlug,
} from "@/lib/local-store";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { setPinCookie } from "@/lib/pin-auth";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();
    const ip = getClientIp(request);
    const rl = checkRateLimit(`pin:${ip}:${cleanSlug || "none"}`, 8, 5 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(
        rl.retryAfterSec,
        "Çok fazla hatalı şifre denemesi. Lütfen birkaç dakika sonra tekrar dene."
      );
    }

    const body = await request.json().catch(() => null);
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

    if (!cleanSlug || !/^[0-9]{4}$/.test(pin)) {
      return NextResponse.json(
        { error: "4 haneli şifre girmelisin." },
        { status: 400 }
      );
    }

    let expectedPin: string | null = null;
    if (!isSupabaseConfigured()) {
      const capsule = await localGetCapsuleBySlug(cleanSlug);
      if (!capsule) {
        return NextResponse.json(
          { error: "Kapsül bulunamadı." },
          { status: 404 }
        );
      }
      expectedPin = capsule.pin_code ?? null;
    } else {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("capsules")
        .select("pin_code")
        .eq("slug", cleanSlug)
        .maybeSingle();

      if (!data) {
        return NextResponse.json(
          { error: "Kapsül bulunamadı." },
          { status: 404 }
        );
      }
      expectedPin = (data.pin_code as string | null) ?? null;
    }

    if (expectedPin && expectedPin !== pin) {
      return NextResponse.json(
        { error: "Şifre hatalı. Ev sahibinden doğru 4 haneli kodu iste." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({ ok: true });
    if (expectedPin) {
      setPinCookie(response, cleanSlug, expectedPin);
    }
    return response;
  } catch (err) {
    console.error("POST /api/capsules/[slug]/verify-pin error:", err);
    return NextResponse.json(
      { error: "Şifre doğrulanamadı." },
      { status: 500 }
    );
  }
}
