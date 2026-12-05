"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";

const COOKIE_KEY = "kapsul_cookie_consent";

export function CookieConsent() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const consent = localStorage.getItem(COOKIE_KEY);
    if (consent !== "true") {
      setShow(true);
    }
  }, []);

  function accept() {
    localStorage.setItem(COOKIE_KEY, "true");
    setShow(false);
  }

  if (!show || pathname?.startsWith("/c/")) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Cookie Policy" : "Çerez Politikası"}
      className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6"
    >
      <div className="mx-auto max-w-md rounded-[24px] border border-white/[0.12] bg-[#0a0a0b]/90 p-5 shadow-2xl backdrop-blur-2xl">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <h3 className="mb-1 text-xs font-semibold text-white">
              {isEn ? "We Use Cookies" : "Çerezleri Kullanıyoruz"}
            </h3>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {isEn
                ? "We use cookies to improve your experience and analyze site traffic."
                : "Site deneyimini iyileştirmek ve trafiği analiz etmek için çerezler kullanıyoruz."}{" "}
              <Link
                href="/cerez-politikasi"
                className="text-zinc-300 underline underline-offset-2 hover:text-white"
              >
                {isEn ? "Learn more" : "Daha fazla bilgi"}
              </Link>
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2 sm:pt-0">
            <button
              type="button"
              onClick={accept}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition active:scale-[0.98] hover:bg-zinc-100"
            >
              {isEn ? "Accept" : "Kabul Et"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}