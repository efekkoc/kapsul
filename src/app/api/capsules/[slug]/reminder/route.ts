import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isSupabaseConfigured, localGetCapsuleBySlug } from "@/lib/local-store";
import type { CapsuleRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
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
    if (!isSupabaseConfigured()) {
      capsule = await localGetCapsuleBySlug(cleanSlug);
    } else {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("capsules")
        .select("*")
        .eq("slug", cleanSlug)
        .maybeSingle();
      capsule = (data as CapsuleRecord) ?? null;
    }

    if (!capsule) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    const reqUrl = new URL(request.url);
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || reqUrl.origin;
    const capsuleUrl = `${origin}/c/${capsule.slug}`;

    const start = new Date(capsule.reveal_at);
    const end = new Date(start.getTime() + 15 * 60 * 1000);
    const now = new Date();

    const summary = escapeIcsText(`📸 ${capsule.title} — Film Yıkandı!`);
    const description = escapeIcsText(
      `${capsule.created_by} tarafından oluşturulan "${capsule.title}" kapsülünün fotoğrafları açıldı!\n\nHemen izle ve indir: ${capsuleUrl}`
    );

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Kapsul//35mm Digital Camera//TR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:kapsul-${capsule.id}@kapsul.app`,
      `DTSTAMP:${formatIcsUtc(now)}`,
      `DTSTART:${formatIcsUtc(start)}`,
      `DTEND:${formatIcsUtc(end)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `URL:${capsuleUrl}`,
      `LOCATION:${escapeIcsText(capsuleUrl)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${summary}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    const icsContent = `${icsLines.join("\r\n")}\r\n`;

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="kapsul-${capsule.slug}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/capsules/[slug]/reminder error:", err);
    return NextResponse.json(
      { error: "Hatırlatıcı oluşturulamadı." },
      { status: 500 }
    );
  }
}
