"use client";

import React, { useEffect, useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Unobtrusive Monochrome Editorial button + guide modal to install Kapsül
 * as a full-screen standalone PWA on iPhone/iPad (Safari) and Android (Chrome).
 */
export function PwaInstallGuide() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const [isStandalone, setIsStandalone] = useState<boolean>(true);
  const [isIos, setIsIos] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = navigator.userAgent || "";
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (isStandalone) return null;

  async function handleTriggerInstall() {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setDeferredPrompt(null);
          return;
        }
      } catch {
        // Fallback to manual guide
      }
    }
    setShowGuideModal(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleTriggerInstall}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-xl transition active:scale-95 hover:border-white/30 hover:text-white"
      >
        <Smartphone className="h-3.5 w-3.5" />
        {isEn ? "Install App" : "Uygulama Gibi Kur"}
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-xl sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-[28px] border border-white/15 bg-zinc-950/95 p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Kapat"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <img
                src="/icons/apple-touch-icon.png"
                alt="Kapsül Ana Ekran İkonu"
                className="h-14 w-14 rounded-2xl border border-white/15 shadow-lg"
              />
              <div>
                <h2 className="text-base font-semibold text-white">
                  {isEn ? "Add to Home Screen" : "Ana Ekrana Ekle"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isEn
                    ? "Use Kapsül as a full-screen camera app without browser bars"
                    : "Tarayıcı çubuğu olmadan tam ekran kamera uygulaması gibi kullan"}
                </p>
              </div>
            </div>

            {isIos ? (
              <ol className="mt-5 space-y-3 text-xs text-zinc-200">
                <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-zinc-950">
                    1
                  </span>
                  <span className="flex-1 leading-relaxed">
                    {isEn ? "In Safari, tap the " : "Safari'de alt/üst çubuktaki "}
                    <strong className="inline-flex items-center gap-1 text-white">
                      {isEn ? "Share" : "Paylaş"} <Share className="inline h-3.5 w-3.5" />
                    </strong>
                    {isEn ? " icon." : " ikonuna dokun."}
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-zinc-950">
                    2
                  </span>
                  <span className="flex-1 leading-relaxed">
                    {isEn ? "Scroll down and tap " : "Aşağı kaydırıp "}
                    <strong className="inline-flex items-center gap-1 text-white">
                      {isEn ? "Add to Home Screen" : "Ana Ekrana Ekle"}{" "}
                      <PlusSquare className="inline h-3.5 w-3.5" />
                    </strong>
                    {isEn ? "." : " seçeneğine dokun."}
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-zinc-950">
                    3
                  </span>
                  <span className="flex-1 leading-relaxed">
                    {isEn ? (
                      <>
                        Tap <strong className="text-white">Add</strong> — Kapsül
                        will appear right on your home screen!
                      </>
                    ) : (
                      <>
                        Sağ üstten <strong className="text-white">Ekle</strong>
                        &apos;ye bas — Kapsül ikonu ana ekranına yerleşir!
                      </>
                    )}
                  </span>
                </li>
              </ol>
            ) : (
              <div className="mt-5 space-y-3 text-xs text-zinc-200">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <Download className="h-5 w-5 shrink-0 text-white" />
                  <p className="leading-relaxed">
                    {isEn ? (
                      <>
                        Open the browser menu (<strong className="text-white">⋮</strong>)
                        and tap <strong className="text-white">&quot;Install app&quot;</strong> or{" "}
                        <strong className="text-white">&quot;Add to Home screen&quot;</strong>.
                      </>
                    ) : (
                      <>
                        Tarayıcı menüsünden (<strong className="text-white">⋮</strong>)
                        <strong className="text-white"> &quot;Ana ekrana ekle&quot;</strong> veya{" "}
                        <strong className="text-white">&quot;Uygulamayı yükle&quot;</strong>{" "}
                        seçeneğine tıklayarak Kapsül&apos;ü masaüstüne/ana ekranına kurabilirsin.
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full rounded-2xl bg-white py-3 text-xs font-semibold text-zinc-950 transition active:scale-95 hover:bg-zinc-200"
            >
              {isEn ? "Got it" : "Anladım"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
