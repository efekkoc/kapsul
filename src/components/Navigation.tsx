"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Aperture,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useLanguage, LanguageSwitchButton } from "./LanguageProvider";

const NAV_ITEMS_TR = [
  { href: "/", label: "Ana Sayfa" },
  { href: "/fiyatlandirma", label: "Fiyatlandırma" },
  { href: "/hakkımızda", label: "Hakkımızda" },
  { href: "/iletisim", label: "İletişim" },
  { href: "/blog", label: "Blog" },
];

const NAV_ITEMS_EN = [
  { href: "/", label: "Home" },
  { href: "/fiyatlandirma", label: "Pricing" },
  { href: "/hakkımızda", label: "About" },
  { href: "/iletisim", label: "Contact" },
  { href: "/blog", label: "Blog" },
];

export function Navigation() {
  const pathname = usePathname();
  const { lang, toggleLang } = useLanguage();
  const isEn = lang === "en";
  const items = isEn ? NAV_ITEMS_EN : NAV_ITEMS_TR;
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 z-40 w-full border-b border-white/[0.06] bg-[#060607]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-3">
        <Link
          href="/"
          className="flex items-center gap-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl">
            <Aperture className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">
            Kapsül
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                pathname === item.href
                  ? "border-white bg-white text-zinc-950 shadow-[0_4px_12px_rgba(255,255,255,0.12)]"
                  : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:text-white hover:bg-white/[0.08]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <LanguageSwitchButton className="ml-1.5" />
          <Link
            href="/fiyatlandirma"
            className="ml-1.5 rounded-full border border-white/20 bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            {isEn ? "Pricing" : "Fiyatlandırma"}
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-zinc-200 transition hover:text-white"
          onClick={() => setIsMenuOpen((p) => !p)}
          aria-label="Menü aç/kapat"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-white/[0.06] bg-[#060607]">
          <div className="mx-auto max-w-sm px-5 py-4 space-y-2">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  pathname === item.href
                    ? "bg-white text-zinc-950"
                    : "text-zinc-300 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={toggleLang}
                className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-zinc-200 hover:text-white"
              >
                <span>{isEn ? "Türkçe" : "English"}</span>
                <ChevronRight className="h-4 w-4 text-zinc-500" />
              </button>
              <Link
                href="/fiyatlandirma"
                className="mt-2 block rounded-xl border border-white/20 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 text-center transition hover:bg-zinc-200"
              >
                {isEn ? "Pricing" : "Fiyatlandırma"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

// Force redeploy
