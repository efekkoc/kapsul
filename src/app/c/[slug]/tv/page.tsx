import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  isSupabaseConfigured,
  localGetCapsuleBySlug,
  localGetPhotoStats,
} from "@/lib/local-store";
import type { CapsuleRecord } from "@/lib/types";
import { LivePartyTvBoard } from "@/components/LivePartyTvBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Canlı Parti Ekranı — Kapsül",
  robots: { index: false, follow: false },
};

export default async function CapsuleTvPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = slug?.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    notFound();
  }

  let capsule: CapsuleRecord | null = null;
  let totalPhotos = 0;
  let participantCount = 0;

  if (!isSupabaseConfigured()) {
    const local = await localGetCapsuleBySlug(cleanSlug);
    if (!local) notFound();
    capsule = {
      id: local.id,
      slug: local.slug,
      title: local.title,
      max_shots: local.max_shots,
      reveal_at: local.reveal_at,
      created_by: local.created_by,
      created_at: local.created_at,
      has_pin: Boolean(local.pin_code),
    };
    const stats = await localGetPhotoStats(local.id, null);
    totalPhotos = stats.totalPhotos;
    participantCount = stats.participantCount;
  } else {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("capsules")
      .select(
        "id, slug, title, max_shots, reveal_at, created_by, created_at, pin_code"
      )
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (!data) notFound();

    capsule = {
      id: data.id,
      slug: data.slug,
      title: data.title,
      max_shots: data.max_shots,
      reveal_at: data.reveal_at,
      created_by: data.created_by,
      created_at: data.created_at,
      has_pin: Boolean(data.pin_code),
    };

    const { data: rows } = await supabase
      .from("photos")
      .select("guest_id")
      .eq("capsule_id", data.id);

    const list = rows ?? [];
    totalPhotos = list.length;
    participantCount = new Set(list.map((r) => r.guest_id)).size;
  }

  return (
    <LivePartyTvBoard
      initialCapsule={capsule}
      initialServerNow={new Date().toISOString()}
      initialTotalPhotos={totalPhotos}
      initialParticipantCount={participantCount}
    />
  );
}
