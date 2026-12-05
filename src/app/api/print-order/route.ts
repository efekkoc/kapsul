import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isSupabaseConfigured, localGetCapsuleBySlug } from "@/lib/local-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz sipariş isteği." },
        { status: 400 }
      );
    }

    const slug =
      typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const customerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";
    const contact =
      typeof body.contact === "string" ? body.contact.trim() : "";
    const address =
      typeof body.address === "string" ? body.address.trim() : "";
    const frameTheme = body.frameTheme === "dark" ? "dark" : "cream";
    const photoIds = Array.isArray(body.photoIds)
      ? body.photoIds
          .filter((id: unknown): id is string => typeof id === "string")
          .slice(0, 50)
      : [];

    if (
      !slug ||
      customerName.length < 2 ||
      contact.length < 4 ||
      address.length < 6 ||
      photoIds.length === 0
    ) {
      return NextResponse.json(
        { error: "Lütfen ad, iletişim, adres ve en az 1 fotoğraf seçin." },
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
      return NextResponse.json({
        ordered: true,
        orderId: `local-${Date.now()}`,
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: capsule, error: lookupError } = await supabase
      .from("capsules")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (lookupError || !capsule) {
      return NextResponse.json(
        { error: "Kapsül bulunamadı." },
        { status: 404 }
      );
    }

    const { data: order, error: insertError } = await supabase
      .from("print_orders")
      .insert({
        capsule_id: capsule.id,
        customer_name: customerName.slice(0, 80),
        contact: contact.slice(0, 120),
        address: address.slice(0, 300),
        frame_theme: frameTheme,
        photo_count: photoIds.length,
        photo_ids: photoIds,
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("print_orders insert error:", insertError);
      return NextResponse.json(
        { error: "Sipariş kaydedilemedi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ordered: true, orderId: order.id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/print-order error:", err);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
