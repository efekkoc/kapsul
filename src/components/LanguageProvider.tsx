"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type AppLang = "tr" | "en";

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "tr",
  setLang: () => {},
  toggleLang: () => {},
});

const STORAGE_KEY = "kapsul_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("tr");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "tr" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  function setLang(next: AppLang) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }

  function toggleLang() {
    setLang(lang === "tr" ? "en" : "tr");
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSwitchButton({ className = "" }: { className?: string }) {
  const { lang, toggleLang } = useLanguage();
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label="Dil değiştir / Switch language"
      className={`inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 backdrop-blur-xl transition active:scale-95 hover:border-white/30 hover:text-white ${className}`}
    >
      <span className={lang === "tr" ? "text-white" : "text-zinc-500"}>TR</span>
      <span className="text-zinc-600">/</span>
      <span className={lang === "en" ? "text-white" : "text-zinc-500"}>EN</span>
    </button>
  );
}
