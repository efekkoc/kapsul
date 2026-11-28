import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localGetCapsuleBySlug,
} from "@/lib/local-store";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();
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

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/capsules/[slug]/verify-pin error:", err);
    return NextResponse.json(
      { error: "Şifre doğrulanamadı." },
      { status: 500 }
    );
  }
}
