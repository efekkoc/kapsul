"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Aperture,
  ArrowLeft,
  Camera,
  Clock,
  Lock,
  Maximize2,
  Minimize2,
  Sparkles,
  Users,
} from "lucide-react";
import type { CapsuleActivityItem, CapsuleRecord } from "@/lib/types";
import { formatCountdownTurkish, formatTurkishDateTime } from "@/lib/time";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";
import { QrCodeCard } from "@/components/QrCodeCard";
import {
  LanguageSwitchButton,
  useLanguage,
} from "@/components/LanguageProvider";

interface LivePartyTvBoardProps {
  initialCapsule: CapsuleRecord;
  initialServerNow: string;
  initialTotalPhotos: number;
  initialParticipantCount: number;
  initialRecentActivity?: CapsuleActivityItem[];
}

export function LivePartyTvBoard({
  initialCapsule,
  initialServerNow,
  initialTotalPhotos,
  initialParticipantCount,
  initialRecentActivity = [],
}: LivePartyTvBoardProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [capsule, setCapsule] = useState<CapsuleRecord>(initialCapsule);
  const [totalPhotos, setTotalPhotos] = useState(initialTotalPhotos);
  const [participantCount, setParticipantCount] = useState(
    initialParticipantCount
  );
  const [recentActivity, setRecentActivity] = useState<CapsuleActivityItem[]>(
    initialRecentActivity
  );
  const [activityIdx, setActivityIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const clockOffsetMsRef = useRef<number>(
    new Date(initialServerNow).getTime() - Date.now()
  );

  const computeRemaining = useCallback(() => {
    const syncedNow = Date.now() + clockOffsetMsRef.current;
    return Math.max(0, new Date(capsule.reveal_at).getTime() - syncedNow);
  }, [capsule.reveal_at]);

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    computeRemaining()
  );
  const isRevealed = remainingMs <= 0;

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMs(computeRemaining());
    }, 1000);
    return () => clearInterval(interval);
  }, [computeRemaining]);

  useEffect(() => {
    let cancelled = false;
    async function refreshStats() {
      try {
        const res = await fetch(
          `/api/capsules/${encodeURIComponent(capsule.slug)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.serverNow) {
          clockOffsetMsRef.current =
            new Date(data.serverNow).getTime() - Date.now();
        }
        if (data.capsule) {
          setCapsule(data.capsule as CapsuleRecord);
        }
        if (typeof data.totalPhotos === "number") {
          setTotalPhotos(data.totalPhotos);
        }
        if (typeof data.participantCount === "number") {
          setParticipantCount(data.participantCount);
        }
        if (Array.isArray(data.recentActivity)) {
          setRecentActivity(data.recentActivity as CapsuleActivityItem[]);
        }
      } catch {
        // Non-fatal
      }
    }
    const poll = setInterval(refreshStats, 8000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [capsule.slug]);

  useEffect(() => {
    if (recentActivity.length <= 1) return;
    const t = setInterval(() => {
      setActivityIdx((i) => (i + 1) % recentActivity.length);
    }, 4000);
    return () => clearInterval(t);
  }, [recentActivity.length]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/c/${capsule.slug}`
      : `https://www.kapsulcam.com.tr/c/${capsule.slug}`;

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#060607] px-6 py-7 text-white sm:px-12 sm:py-10"
    >
      <AmbientPingPongBg />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push(`/c/${capsule.slug}`);
              }
            }}
            aria-label={isEn ? "Go back" : "Geri dön"}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xl transition active:scale-95 hover:border-white/40 hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? "Back" : "Geri Dön"}
          </button>
          <Link
            href={`/c/${capsule.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-zinc-300 backdrop-blur-xl transition hover:border-white/30 hover:text-white sm:gap-2 sm:px-3.5"
          >
            <Aperture className="h-3.5 w-3.5" />
            {isEn ? "Open Capsule" : "Kapsüle Git"}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-black/55 px-3.5 py-1.5 font-mono text-[11px] text-emerald-200 backdrop-blur-xl">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            {isEn ? "LIVE PARTY BOARD" : "CANLI PARTİ EKRANI"}
          </div>
          <LanguageSwitchButton />
          {typeof document !== "undefined" && document.fullscreenEnabled && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Tam ekran"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl transition hover:border-white/35"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Split Stage */}
      <main className="relative z-10 mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 py-8 lg:grid-cols-12">
        <div className="space-y-6 text-center lg:col-span-7 lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1 font-mono text-xs tracking-widest text-zinc-200 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            {isEn
              ? `HOSTED BY ${capsule.created_by}`
              : `${capsule.created_by} EV SAHİPLİĞİNDE`}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
            {capsule.title}
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg lg:mx-0">
            {isEn
              ? "Point your phone camera at the QR code to join instantly — no app download required. Every 35mm shot stays hidden until reveal time!"
              : "Telefonunun kamerasını QR koda tutarak anında katıl — uygulama indirme yok. Çekilen tüm 35mm kareler yıkanma saatine kadar gizli kalır!"}
          </p>

          {/* Live Counters */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-3xl border border-white/12 bg-white/[0.05] p-4 backdrop-blur-2xl">
              <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400 lg:justify-start">
                <Users className="h-3.5 w-3.5" />
                {isEn ? "Guests" : "Katılımcı"}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-white sm:text-4xl">
                {participantCount}
              </div>
            </div>

            <div className="rounded-3xl border border-white/12 bg-white/[0.05] p-4 backdrop-blur-2xl">
              <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400 lg:justify-start">
                <Camera className="h-3.5 w-3.5" />
                {isEn ? "Shots" : "Çekilen Poz"}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-white sm:text-4xl">
                {totalPhotos}
              </div>
            </div>

            <div className="rounded-3xl border border-white/12 bg-white/[0.05] p-4 backdrop-blur-2xl">
              <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400 lg:justify-start">
                <Clock className="h-3.5 w-3.5" />
                {isEn ? "Reveal" : "Kalan Süre"}
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white sm:text-2xl">
                {isRevealed
                  ? isEn
                    ? "READY!"
                    : "YIKANDI!"
                  : formatCountdownTurkish(remainingMs)}
              </div>
            </div>
          </div>

          {/* Live Activity Pulse */}
          {recentActivity.length > 0 && !isRevealed && (
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs text-zinc-200 backdrop-blur-xl">
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              <Camera className="h-3.5 w-3.5 text-zinc-300" />
              <span>
                <strong className="font-semibold text-white">
                  {recentActivity[activityIdx % recentActivity.length]?.guestName}
                </strong>{" "}
                {isEn ? "just snapped a shot!" : "az önce 1 kare yakaladı!"}
              </span>
            </div>
          )}

          {isRevealed && (
            <div>
              <Link
                href={`/c/${capsule.slug}`}
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-semibold text-zinc-950 shadow-[0_12px_36px_rgba(255,255,255,0.22)] transition hover:bg-zinc-200"
              >
                <Sparkles className="h-4 w-4" />
                {isEn
                  ? "Film Developed! Open Gallery"
                  : "Film Yıkandı! Galeriyi Aç"}
              </Link>
            </div>
          )}
        </div>

        {/* Right Giant QR Card */}
        <div className="flex flex-col items-center lg:col-span-5">
          <div className="w-full max-w-sm rounded-[36px] border border-white/15 bg-zinc-950/75 p-7 text-center shadow-[0_32px_100px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
            <QrCodeCard
              url={joinUrl}
              size={250}
              label={
                isEn
                  ? `${capsule.max_shots} SHOTS · SCAN TO JOIN`
                  : `${capsule.max_shots} POZ · OKUT VE ÇEKİME BAŞLA`
              }
            />

            <div className="mt-5 rounded-2xl border border-white/10 bg-black/50 px-4 py-3">
              <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                {isEn ? "CAPSULE CODE" : "KAPSÜL KODU"}
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tracking-[0.22em] text-white">
                {capsule.slug.toUpperCase()}
              </div>
            </div>

            {capsule.has_pin && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Lock className="h-3.5 w-3.5" />
                {isEn ? "PIN Protected Capsule" : "Giriş Şifreli Kapsül"}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>
          {isEn
            ? `Reveal Time: ${formatTurkishDateTime(capsule.reveal_at)}`
            : `Yıkanma Saati: ${formatTurkishDateTime(capsule.reveal_at)}`}
        </span>
        <span className="font-mono">www.kapsulcam.com.tr/c/{capsule.slug}</span>
      </footer>
    </div>
  );
}
