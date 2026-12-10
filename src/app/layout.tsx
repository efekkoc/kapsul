import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { CookieConsent } from "@/components/CookieConsent";
import { Analytics } from "@vercel/analytics/next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://www.kapsulcam.com.tr";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kapsül — Tek Kullanımlık 35mm Dijital Film Kamerası",
    template: "%s | Kapsül",
  },
  description:
    "Kapsül (kapsulcam.com.tr): Uygulama indirmeden, hesap açmadan tek linkle arkadaşlarınla 35mm analog efektli fotoğraflar çek, filmi kilitle, zamanı gelince hep birlikte yıka.",
  keywords: [
    "Kapsül",
    "Kapsül Cam",
    "kapsül cam",
    "Kapsül kamera",
    "tek kullanımlık dijital kamera",
    "35mm analog kamera",
    "etkinlik fotoğraf paylaşım",
    "parti kamerası",
    "düğün fotoğraf kapsülü",
    "disposable camera web app",
    "kapsulcam",
    "kapsulcam.com.tr",
  ],
  authors: [{ name: "Efe Koç" }],
  creator: "Kapsül",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: SITE_URL,
    siteName: "Kapsül",
    title: "Kapsül — Tek Kullanımlık 35mm Dijital Film Kamerası",
    description:
      "Uygulama yok, hesap yok. Tek linkle herkes katılsın; 35mm analog efektli fotoğraflar belirlediğin saatte hep birlikte yıkansın.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kapsül — Tek Kullanımlık 35mm Dijital Film Kamerası",
    description:
      "Uygulama yok, hesap yok. Arkadaşlarınla anı yakala, filmi kilitle, zamanı gelince hep birlikte yıka.",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kapsül",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#060607",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Kapsül",
    alternateName: ["Kapsül Cam", "KapsulCam", "Kapsül Kamera"],
    url: SITE_URL,
    applicationCategory: "PhotographyApplication",
    operatingSystem: "iOS, Android, Web",
    inLanguage: "tr-TR",
    description:
      "Etkinlikler, partiler ve düğünler için uygulama indirmeden çalışan tek kullanımlık 35mm dijital film kamerası.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "TRY",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Kapsül (kapsulcam.com.tr) nedir ve nasıl çalışır?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Kapsül, etkinlikler, doğum günleri, düğünler ve arkadaş buluşmaları için uygulama indirmeden çalışan tek kullanımlık 35mm dijital film kamerasıdır. Tek link veya QR kod ile herkes katılır, poz hakkı kadar fotoğraf ve video çeker; tüm kareler belirlenen yıkanma saatinde hep birlikte açılır.",
        },
      },
      {
        "@type": "Question",
        name: "Misafirlerin uygulama indirmesi veya hesap açması gerekiyor mu?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Hayır. Kapsül tamamen tarayıcı üzerinden çalışır. Misafirler QR kodu okutup veya linke tıklayıp sadece isimlerini yazarak saniyeler içinde çekime başlar.",
        },
      },
      {
        "@type": "Question",
        name: "Fotoğraflar ne zaman görünür olur?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Ev sahibinin belirlediği yıkanma saatine kadar tüm fotoğraflar kilitli kalır. Süre dolduğunda film rulosu banyo edilir ve tüm Polaroid kareler ortak galeride açılır.",
        },
      },
    ],
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-dvh bg-[#060607] font-sans text-zinc-50 antialiased selection:bg-white/20 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LanguageProvider>
          <Navigation />
          <ToastProvider>{children}</ToastProvider>
          <Footer />
          <CookieConsent />
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
