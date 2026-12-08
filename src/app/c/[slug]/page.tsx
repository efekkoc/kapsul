import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isSupabaseConfigured, localGetCapsuleBySlug } from "@/lib/local-store";
import type { CapsuleRecord } from "@/lib/types";
import { CapsuleRoom } from "@/components/CapsuleRoom";

export const dynamic = "force-dynamic";

async function fetchCapsuleBySlug(slug: string): Promise<CapsuleRecord | null> {
  const cleanSlug = slug?.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    return null;
  }

  if (!isSupabaseConfigured()) {
    const local = await localGetCapsuleBySlug(cleanSlug);
    if (!local) return null;
    return {
      id: local.id,
      slug: local.slug,
      title: local.title,
      max_shots: local.max_shots,
      reveal_at: local.reveal_at,
      created_by: local.created_by,
      created_at: local.created_at,
      has_pin: Boolean(local.pin_code),
      blind_mode: Boolean(local.blind_mode),
      frame_theme: local.frame_theme === "dark" ? "dark" : "cream",
      prompts: Array.isArray(local.prompts) ? local.prompts : [],
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("capsules")
    .select(
      "id, slug, title, max_shots, reveal_at, created_by, created_at, pin_code, blind_mode, frame_theme, prompts"
    )
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    max_shots: data.max_shots,
    reveal_at: data.reveal_at,
    created_by: data.created_by,
    created_at: data.created_at,
    has_pin: Boolean(data.pin_code),
    blind_mode: Boolean(data.blind_mode),
    frame_theme: data.frame_theme === "dark" ? "dark" : "cream",
    prompts: Array.isArray(data.prompts) ? (data.prompts as string[]) : [],
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const capsule = await fetchCapsuleBySlug(slug);
    if (!capsule) {
      return {
        title: "Kapsül Bulunamadı — Kapsül",
        robots: { index: false, follow: false },
      };
    }

    const title = `${capsule.title} — Kapsül`;
    const description = `${capsule.created_by} seni "${capsule.title}" kapsülüne davet etti. ${capsule.max_shots} poz hakkın var — uygulama indirmeden 35mm analog efektli anı yakala!`;

    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description,
        type: "website",
        locale: "tr_TR",
        siteName: "Kapsül",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return {
      title: "Kapsül",
    };
  }
}

export default async function CapsulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const capsule = await fetchCapsuleBySlug(slug);

  if (!capsule) {
    notFound();
  }

  const serverNow = new Date().toISOString();

  return (
    <CapsuleRoom initialCapsule={capsule} initialServerNow={serverNow} />
  );
}
