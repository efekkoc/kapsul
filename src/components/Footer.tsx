"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";
import {
  Instagram,
  Mail,
  MapPin,
} from "lucide-react";

const FOOTER_LINKS_TR = [
  { label: "Örnek Galeri", href: "/demo" },
  { label: "Blog", href: "/blog" },
  { label: "Hakkımızda", href: "/hakkimizda" },
  { label: "İletişim", href: "/iletisim" },
];

const FOOTER_LINKS_EN = [
  { label: "Example Gallery", href: "/demo" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/hakkimizda" },
  { label: "Contact", href: "/iletisim" },
];

const LEGAL_LINKS_TR = [
  { label: "Gizlilik Politikası (KVKK)", href: "/gizlilik-politikasi" },
  { label: "Kullanım Şartları", href: "/kullanim-sartlari" },
  { label: "Çerez Politikası", href: "/cerez-politikasi" },
];

const LEGAL_LINKS_EN = [
  { label: "Privacy Policy (KVKK)", href: "/gizlilik-politikasi" },
  { label: "Terms of Service", href: "/kullanim-sartlari" },
  { label: "Cookie Policy", href: "/cerez-politikasi" },
];

export function Footer() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const links = isEn ? FOOTER_LINKS_EN : FOOTER_LINKS_TR;
  const legal = isEn ? LEGAL_LINKS_EN : LEGAL_LINKS_TR;

  if (pathname?.startsWith("/c/")) {
    return null;
  }

  return (
    <footer className="relative z-10 border-t border-white/[0.06] bg-[#040405]">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl">
                <span className="text-[10px] font-bold text-white">K</span>
              </div>
              <span className="text-sm font-semibold tracking-tight text-white">
                Kapsül
              </span>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              {isEn
                ? "No app, no sign-up. One link for everyone — 35mm analog disposable camera for events, weddings, and parties."
                : "Uygulama yok, hesap yok. Tek linkle herkes katılsın — etkinlikler, düğünler ve partiler için tek kullanımlık 35mm dijital film kamerası."}
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-[10px] font-semibold tracking-widest text-zinc-400 uppercase">
              {isEn ? "Explore" : "Keşfet"}
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-300">
              {links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-[10px] font-semibold tracking-widest text-zinc-400 uppercase">
              {isEn ? "Legal" : "Yasal"}
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-300">
              {legal.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-[10px] font-semibold tracking-widest text-zinc-400 uppercase">
              {isEn ? "Follow" : "Takip Et"}
            </h3>
            <div className="flex gap-3">
              <a
                href="https://instagram.com/kapsulcam"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white hover:border-white/30"
                aria-label="Instagram"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://x.com/kapsulcam"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white hover:border-white/30"
                aria-label="X"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 fill-current"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-[10px] font-semibold tracking-widest text-zinc-400 uppercase">
              {isEn ? "Contact" : "İletişim"}
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-zinc-500" />
                <span>kapsulcamapp@gmail.com</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-zinc-500" />
                <span>{isEn ? "Istanbul, Turkey" : "İstanbul, Türkiye"}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/[0.06] pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] text-zinc-500">
            {isEn
              ? "Kapsül Cam (kapsulcam.com.tr) · Live camera only · 35mm analog effects"
              : "Kapsül Cam (kapsulcam.com.tr) · Sadece canlı çekim · 35mm analog efekt"}
          </p>
          <div className="flex gap-4 text-[10px] text-zinc-500">
            <span>
              © {new Date().getFullYear()} Kapsül.{" "}
              {isEn ? "All rights reserved." : "Tüm hakları saklıdır."}
            </span>
            <span>·</span>
            <span>{isEn ? "Made in Istanbul." : "Türkiye’de hizmet verilir."}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
