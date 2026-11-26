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
    return localGetCapsuleBySlug(cleanSlug);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("capsules")
    .select("*")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as CapsuleRecord;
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
      };
    }

    return {
      title: `${capsule.title} — Kapsül`,
      description: `${capsule.created_by} seni "${capsule.title}" kapsülüne davet etti. Tek kullanımlık 35mm dijital kamerayla anı yakala!`,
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
