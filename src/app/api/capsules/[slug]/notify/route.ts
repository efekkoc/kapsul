import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isSupabaseConfigured, localGetCapsuleBySlug } from "@/lib/local-store";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug?.trim().toLowerCase();
    const body = await request.json().catch(() => null);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!cleanSlug || !EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir e-posta adresi girin." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const capsule = await localGetCapsuleBySlug(cleanSlug);
      if (!capsule) {
        return NextResponse.json(
          { error: "Kapsül bulunamadı." },
          { status: 404 }
        );
      }
      return NextResponse.json({ saved: true, slug: cleanSlug, email });
    }

    const supabase = getSupabaseAdmin();
    const { data: capsule, error: lookupError } = await supabase
      .from("capsules")
      .select("id, title, reveal_at")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (lookupError || !capsule) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    const { error: upsertError } = await supabase
      .from("capsule_reminders")
      .upsert(
        {
          capsule_id: capsule.id,
          email,
        },
        { onConflict: "capsule_id,email" }
      );

    if (upsertError) {
      console.error("capsule_reminders upsert error:", upsertError);
      return NextResponse.json(
        { error: "E-posta kaydedilemedi." },
        { status: 500 }
      );
    }

    // Optional: send instant confirmation if RESEND_API_KEY is configured
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
        "https://www.kapsulcam.com.tr";
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Kapsül Cam <noreply@kapsulcam.com.tr>",
          to: [email],
          subject: `🎞️ "${capsule.title}" kapsül hatırlatıcın kaydedildi`,
          html: `<p>Merhaba! <strong>${capsule.title}</strong> kapsülü yıkanma saatine ulaştığında fotoğraflara buradan ulaşabilirsin:</p><p><a href="${appUrl}/c/${cleanSlug}">${appUrl}/c/${cleanSlug}</a></p>`,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ saved: true, slug: cleanSlug, email });
  } catch (err) {
    console.error("POST /api/capsules/[slug]/notify error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
