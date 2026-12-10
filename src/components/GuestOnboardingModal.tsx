"use client";

import React, { useState } from "react";
import { Aperture, ArrowRight, Film, Lock } from "lucide-react";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";
import {
  LanguageSwitchButton,
  useLanguage,
} from "@/components/LanguageProvider";

interface GuestOnboardingModalProps {
  capsuleSlug: string;
  capsuleTitle: string;
  hostName: string;
  maxShots: number;
  requiresPin: boolean;
  onComplete: (name: string) => void;
}

export function GuestOnboardingModal({
  capsuleSlug,
  capsuleTitle,
  hostName,
  maxShots,
  requiresPin,
  onComplete,
}: GuestOnboardingModalProps) {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError("Devam etmek için bir isim veya takma ad yaz.");
      return;
    }

    if (requiresPin) {
      const cleanPin = pin.replace(/\D/g, "").slice(0, 4);
      if (cleanPin.length !== 4) {
        setError("Bu kapsül şifreli. 4 haneli giriş kodunu yaz.");
        return;
      }

      setIsVerifying(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/capsules/${encodeURIComponent(capsuleSlug)}/verify-pin`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin: cleanPin }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Şifre hatalı.");
          return;
        }
      } catch {
        setError("Bağlantı hatası. Tekrar dene.");
        return;
      } finally {
        setIsVerifying(false);
      }
    }

    setError(null);
    onComplete(cleaned);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      <AmbientPingPongBg />

      <div className="relative z-10 w-full max-w-sm rounded-[28px] border border-white/[0.12] bg-white/[0.05] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.08]">
            <Aperture className="h-5 w-5 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitchButton />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-3 py-1 font-mono text-[11px] text-zinc-200">
              <Film className="h-3 w-3 text-zinc-400" />
              {maxShots} {isEn ? "SHOTS" : "POZ"}
            </span>
          </div>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-white">
          {capsuleTitle}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
          <span className="text-zinc-100">{hostName}</span>{" "}
          {isEn
            ? "invited you to this capsule. Enter your name to start shooting."
            : "seni bu kapsüle davet etti. Fotoğraflarda görünecek adını yaz ve çekime başla."}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="guest-name-input"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              {isEn ? "Your Name or Nickname" : "Adın veya Takma Adın"}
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
              placeholder={isEn ? "e.g. Alex, Maya..." : "Örn: Zeynep, Mert..."}
              className="w-full rounded-2xl border border-white/[0.12] bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/15"
            />
          </div>

          {requiresPin && (
            <div>
              <label
                htmlFor="capsule-pin-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300"
              >
                <Lock className="h-3.5 w-3.5 text-zinc-400" />
                {isEn ? "4-Digit Capsule PIN" : "4 Haneli Kapsül Şifresi"}
              </label>
              <input
                id="capsule-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (error) setError(null);
                }}
                placeholder="••••"
                className="w-full rounded-2xl border border-white/[0.12] bg-black/50 px-4 py-3 text-center font-mono text-lg font-semibold tracking-[0.4em] text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/15"
              />
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={isVerifying}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_10px_30px_rgba(255,255,255,0.16)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:opacity-60"
          >
            {isVerifying
              ? isEn
                ? "Verifying..."
                : "Doğrulanıyor..."
              : isEn
                ? "Open Camera"
                : "Kamerayı Aç"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-zinc-500">
          {isEn
            ? "No sign-up · Your shots stay sealed until reveal time"
            : "Hesap gerekmez · Çektiğin anılar yıkanana kadar zarfta bekler"}
        </p>
        <p className="mt-2 text-center text-[10px] leading-relaxed text-zinc-500">
          {isEn ? (
            <>
              By continuing, you acknowledge our{" "}
              <a
                href="/gizlilik-politikasi"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-zinc-300"
              >
                Privacy Policy (KVKK)
              </a>{" "}
              for processing your name and captures in this capsule.
            </>
          ) : (
            <>
              Devam ederek adının ve çekimlerinin bu kapsülde işlenmesine dair{" "}
              <a
                href="/gizlilik-politikasi"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-zinc-300"
              >
                Gizlilik Politikası (KVKK)
              </a>
              &apos;nı incelediğini onaylarsın.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
