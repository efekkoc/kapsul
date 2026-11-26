"use client";

import React, { useState } from "react";
import { Aperture, ArrowRight, Film } from "lucide-react";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";

interface GuestOnboardingModalProps {
  capsuleTitle: string;
  hostName: string;
  maxShots: number;
  onSubmitName: (name: string) => void;
}

export function GuestOnboardingModal({
  capsuleTitle,
  hostName,
  maxShots,
  onSubmitName,
}: GuestOnboardingModalProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError("Devam etmek için bir isim veya takma ad yaz.");
      return;
    }
    setError(null);
    onSubmitName(cleaned);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      <AmbientPingPongBg />

      <div className="relative z-10 w-full max-w-sm rounded-[28px] border border-white/[0.12] bg-white/[0.05] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.08]">
            <Aperture className="h-5 w-5 text-white" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-3 py-1 font-mono text-[11px] text-zinc-200">
            <Film className="h-3 w-3 text-zinc-400" />
            {maxShots} POZ
          </span>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-white">
          {capsuleTitle}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
          <span className="text-zinc-100">{hostName}</span> seni bu kapsüle
          davet etti. Fotoğraflarda görünecek adını yaz ve çekime başla.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="guest-name-input"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Adın veya Takma Adın
            </label>
            <input
              id="guest-name-input"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Örn: Zeynep, Mert..."
              className="w-full rounded-2xl border border-white/[0.12] bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/15"
            />
            {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_10px_30px_rgba(255,255,255,0.16)] transition active:scale-[0.98] hover:bg-zinc-200"
          >
            Kamerayı Aç
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-zinc-500">
          Hesap gerekmez · Çektiğin fotoğraflar yıkanana kadar gizli kalır
        </p>
      </div>
    </div>
  );
}
