"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Aperture,
  ArrowLeft,
  Camera,
  Heart,
  Layers,
  Palette,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";

interface DemoPhoto {
  id: string;
  guestName: string;
  filmLabel: string;
  caption: string;
  enCaption: string;
  time: string;
  likes: number;
  tilt: string;
  imageUrl: string;
  dateStamp: string;
  cssFilter: string;
}

const DEMO_PHOTOS: DemoPhoto[] = [
  {
    id: "d1",
    guestName: "Efe",
    filmLabel: "KODAK GOLD 200",
    caption: "Mumları üflemeden 1 saniye önce 🎂",
    enCaption: "1 second before blowing the candles 🎂",
    time: "22:14",
    likes: 12,
    tilt: "-rotate-1",
    imageUrl: "/demo/demo-1.jpg",
    dateStamp: "01.12.2026",
    cssFilter: "contrast(1.1) saturate(1.18) sepia(0.22)",
  },
  {
    id: "d2",
    guestName: "Selin",
    filmLabel: "CINESTILL 800T",
    caption: "Gece yarısı Boğaz ışıkları ✨",
    enCaption: "Midnight Bosphorus lights ✨",
    time: "23:40",
    likes: 18,
    tilt: "rotate-1",
    imageUrl: "/demo/demo-2.jpg",
    dateStamp: "01.12.2026",
    cssFilter: "contrast(1.16) saturate(1.12) brightness(0.98)",
  },
  {
    id: "d3",
    guestName: "Can",
    filmLabel: "KODAK PORTRA 400",
    caption: "İlk kadeh kalkarken 🥂",
    enCaption: "First toast of the night 🥂",
    time: "21:05",
    likes: 9,
    tilt: "-rotate-2",
    imageUrl: "/demo/demo-3.jpg",
    dateStamp: "01.12.2026",
    cssFilter: "none",
  },
  {
    id: "d4",
    guestName: "Efe",
    filmLabel: "ILFORD HP5 B&W",
    caption: "Siyah beyaz klasik poz",
    enCaption: "Classic monochrome frame",
    time: "00:12",
    likes: 14,
    tilt: "rotate-2",
    imageUrl: "/demo/demo-4.jpg",
    dateStamp: "02.12.2026",
    cssFilter: "none",
  },
  {
    id: "d5",
    guestName: "Selin",
    filmLabel: "35MM IŞIK SIZINTISI",
    caption: "Gün batımı yürüyüşü 🔥",
    enCaption: "Golden hour sunset walk 🔥",
    time: "19:48",
    likes: 11,
    tilt: "-rotate-1",
    imageUrl: "/demo/demo-5.jpg",
    dateStamp: "01.12.2026",
    cssFilter: "contrast(1.1) saturate(1.2) sepia(0.18)",
  },
  {
    id: "d6",
    guestName: "Can",
    filmLabel: "KODAK GOLD 200",
    caption: "Gecenin kapanış karesi 🎆",
    enCaption: "Closing shot of the night 🎆",
    time: "01:30",
    likes: 16,
    tilt: "rotate-1",
    imageUrl: "/demo/demo-6.jpg",
    dateStamp: "02.12.2026",
    cssFilter: "contrast(1.12) saturate(1.15) sepia(0.15)",
  },
];

export function DemoGalleryView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [paperTheme, setPaperTheme] = useState<"cream" | "noir">("cream");
  const [activeGuestFilter, setActiveGuestFilter] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState<DemoPhoto | null>(null);

  const guests = Array.from(new Set(DEMO_PHOTOS.map((p) => p.guestName)));
  const visiblePhotos = activeGuestFilter
    ? DEMO_PHOTOS.filter((p) => p.guestName === activeGuestFilter)
    : DEMO_PHOTOS;

  if (!envelopeOpened) {
    return (
      <div className="relative z-10 flex min-h-[calc(100dvh-60px)] w-full items-center justify-center bg-[#060607] px-5 py-10">
        <AmbientPingPongBg />
        <div className="relative z-10 w-full max-w-md rounded-[32px] border border-white/15 bg-white/[0.045] p-8 text-center shadow-[0_32px_100px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-zinc-200 uppercase">
            <Sparkles className="h-3 w-3 text-amber-300" />
            {isEn ? "INTERACTIVE DEMO · 35MM" : "CANLI DEMO · 35MM BANYO"}
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">
            {isEn ? "Bosphorus Birthday" : "Boğaz'da Doğum Günü"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            {isEn
              ? "Preview what a developed Kapsül roll looks like when everyone opens the envelope together."
              : "Bir kapsülün banyo saati geldiğinde misafirlerin nasıl bir zarf açılışı ve Polaroid galeri gördüğünü deneyimle."}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-black/45 px-4 py-3">
              <div className="font-mono text-xl font-semibold text-white">
                {DEMO_PHOTOS.length}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                {isEn ? "Prints Ready" : "Baskı Hazır"}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/45 px-4 py-3">
              <div className="font-mono text-xl font-semibold text-white">
                {guests.length}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                {isEn ? "Guests" : "Katılımcı"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEnvelopeOpened(true)}
            className="mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-zinc-950 shadow-[0_12px_40px_rgba(255,255,255,0.22)] transition active:scale-[0.98] hover:bg-zinc-200"
          >
            <Sparkles className="h-4 w-4" />
            {isEn ? "Open Envelope & View Demo" : "Zarfı Aç & Demoyu Gör"}
          </button>

          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? "Back to Capsule Creator" : "Kapsül Oluşturmaya Dön"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607] pb-20">
      <AmbientPingPongBg />
      <main className="relative z-10 mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? "Create Your Own" : "Kendi Kapsülünü Aç"}
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPaperTheme((t) => (t === "cream" ? "noir" : "cream"))
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/30"
            >
              <Palette className="h-3.5 w-3.5" />
              {paperTheme === "cream"
                ? isEn
                  ? "Cream Polaroid"
                  : "Krem Polaroid"
                : isEn
                  ? "Dark 35mm"
                  : "Siyah 35mm"}
            </button>
          </div>
        </div>

        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[10px] tracking-widest text-zinc-300 uppercase">
            DEMO · {isEn ? "FILM DEVELOPED" : "FİLM YIKANDI"}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {isEn ? "Bosphorus Birthday" : "Boğaz'da Doğum Günü"}
          </h1>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs text-zinc-200">
              <Camera className="h-3.5 w-3.5 text-zinc-400" />
              {DEMO_PHOTOS.length} {isEn ? "Shots" : "Poz"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs text-zinc-200">
              <Users className="h-3.5 w-3.5 text-zinc-400" />
              {guests.length} {isEn ? "Guests" : "Katılımcı"}
            </span>
          </div>
        </div>

        {/* Filter by Guest Stack */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGuestFilter(null)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              activeGuestFilter === null
                ? "border-white bg-white text-zinc-950"
                : "border-white/12 bg-white/[0.05] text-zinc-300 hover:border-white/30"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {isEn ? "All Guests" : "Tüm Kareler"}
          </button>
          {guests.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() =>
                setActiveGuestFilter((prev) => (prev === g ? null : g))
              }
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                activeGuestFilter === g
                  ? "border-white bg-white text-zinc-950"
                  : "border-white/12 bg-white/[0.05] text-zinc-300 hover:border-white/30"
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Polaroid Grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePhotos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActivePhoto(photo)}
              className={`group text-left transition duration-300 hover:scale-[1.02] ${photo.tilt}`}
            >
              <div
                className={`rounded-[6px] p-3 pb-4 shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${
                  paperTheme === "noir"
                    ? "bg-[#141417] text-zinc-100 ring-1 ring-white/15"
                    : "bg-[#F6F4EF] text-zinc-900 ring-1 ring-black/15"
                }`}
              >
                <div className="relative overflow-hidden rounded-[2px] bg-zinc-900">
                  <img
                    src={photo.imageUrl}
                    alt={photo.caption}
                    style={{ filter: photo.cssFilter }}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <span className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[10px] font-bold tracking-widest text-[#ff7b29] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                    {photo.dateStamp}
                  </span>
                </div>
                <div className="mt-3 px-1">
                  <p
                    className={`font-serif text-sm italic ${
                      paperTheme === "noir" ? "text-zinc-200" : "text-zinc-800"
                    }`}
                  >
                    &ldquo;{isEn ? photo.enCaption : photo.caption}&rdquo;
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span
                      className={`font-mono uppercase tracking-wider ${
                        paperTheme === "noir" ? "text-zinc-400" : "text-zinc-500"
                      }`}
                    >
                      {photo.guestName} · {photo.filmLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-400">
                      <Heart className="h-3 w-3 fill-rose-400" />
                      {photo.likes}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-14 rounded-[28px] border border-white/15 bg-white/[0.05] p-8 text-center backdrop-blur-2xl">
          <h2 className="text-xl font-semibold text-white">
            {isEn
              ? "Ready to create your own 35mm capsule?"
              : "Kendi 35mm kapsülünü oluşturmaya hazır mısın?"}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            {isEn
              ? "Free to start — share one link and unlock memories together."
              : "Başlamak tamamen ücretsiz — tek linkle herkesi davet et."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Aperture className="h-4 w-4" />
            {isEn ? "Create Capsule Now" : "Hemen Kapsül Oluştur"}
          </Link>
        </div>
      </main>

      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-5 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-lg rounded-[8px] p-4 pb-6 shadow-2xl ${
              paperTheme === "noir"
                ? "bg-[#141417] text-zinc-100 ring-1 ring-white/15"
                : "bg-[#F6F4EF] text-zinc-900"
            }`}
          >
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label="Kapat"
              className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-zinc-950 shadow-lg"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="relative overflow-hidden rounded-[2px] bg-zinc-900">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.caption}
                style={{ filter: activePhoto.cssFilter }}
                className="max-h-[65dvh] w-full object-contain"
              />
              <span className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-xs font-bold tracking-widest text-[#ff7b29] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                {activePhoto.dateStamp}
              </span>
            </div>
            <p className="mt-3 font-serif text-base italic">
              &ldquo;{isEn ? activePhoto.enCaption : activePhoto.caption}&rdquo;
            </p>
            <div className="mt-1 font-mono text-[11px] opacity-60">
              {activePhoto.guestName} · {activePhoto.filmLabel} · {activePhoto.time}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
