import { NextResponse } from "next/server";
import {
  isR2Configured,
  isSupabaseConfigured,
  localGetCapsuleById,
  localReadUploadBytes,
  localSaveUploadBytes,
} from "@/lib/local-store";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LOCAL_BYTES = 12 * 1024 * 1024;

function extractCapsuleIdFromKey(r2Key: string): string | null {
  const match = r2Key.match(/^capsules\/([^/]+)\/[^/]+\.(webp|jpg|mp4|webm)$/);
  return match ? match[1] : null;
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  if (isR2Configured()) {
    return NextResponse.json(
      { error: "Yerel depolama devre dışı." },
      { status: 404 }
    );
  }

  try {
    const { key } = await context.params;
    const r2Key = key.join("/");
    const capsuleId = extractCapsuleIdFromKey(r2Key);

    if (!capsuleId) {
      return NextResponse.json(
        { error: "Geçersiz dosya anahtarı." },
        { status: 400 }
      );
    }

    const arrayBuffer = await request.arrayBuffer();
    if (arrayBuffer.byteLength <= 0 || arrayBuffer.byteLength > MAX_LOCAL_BYTES) {
      return NextResponse.json(
        { error: "Geçersiz dosya boyutu." },
        { status: 400 }
      );
    }

    await localSaveUploadBytes(r2Key, Buffer.from(arrayBuffer));
    return new NextResponse(null, { status: 200 });
  } catch (err) {
    console.error("Local storage PUT error:", err);
    return NextResponse.json(
      { error: "Fotoğraf kaydedilemedi." },
      { status: 500 }
    );
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  if (isR2Configured()) {
    return NextResponse.json(
      { error: "Yerel depolama devre dışı." },
      { status: 404 }
    );
  }

  try {
    const { key } = await context.params;
    const r2Key = key.join("/");
    const capsuleId = extractCapsuleIdFromKey(r2Key);

    if (!capsuleId) {
      return NextResponse.json(
        { error: "Geçersiz dosya anahtarı." },
        { status: 400 }
      );
    }

    // Strictly verify reveal_at even in local mode
    let revealAtIso: string | null = null;
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("capsules")
        .select("reveal_at")
        .eq("id", capsuleId)
        .maybeSingle();
      revealAtIso = data?.reveal_at ?? null;
    } else {
      const capsule = await localGetCapsuleById(capsuleId);
      revealAtIso = capsule?.reveal_at ?? null;
    }

    if (!revealAtIso || Date.now() < new Date(revealAtIso).getTime()) {
      return NextResponse.json(
        { error: "Film henüz yıkanmadı!" },
        { status: 403 }
      );
    }

    const bytes = await localReadUploadBytes(r2Key);
    const contentType = r2Key.endsWith(".jpg")
      ? "image/jpeg"
      : r2Key.endsWith(".mp4")
        ? "video/mp4"
        : r2Key.endsWith(".webm")
          ? "video/webm"
          : "image/webp";

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Fotoğraf bulunamadı." },
      { status: 404 }
    );
  }
}
