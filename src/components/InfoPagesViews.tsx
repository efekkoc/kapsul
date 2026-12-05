"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import { ContactForm } from "@/components/ContactForm";

const PLANS = {
  tr: [
    {
      name: "Ücretsiz Başlangıç",
      desc: "Doğum günü, küçük buluşma",
      price: "0",
      period: "ücretsiz",
      shots: "10 poz / kişi",
      capsules: "Sınırsız deneme",
      features: [
        "Kişi başına 10 poz",
        "Özel yıkanma saati",
        "QR kodlu katılım kartı",
        "Tüm fotoğrafları ZIP indir",
        "35mm analog filtreler",
      ],
      popular: false,
      href: "/",
    },
    {
      name: "Orta Etkinlik",
      desc: "Düğün, nişan, yılbaşı",
      price: "299",
      period: "kapsül başına",
      shots: "15 poz / kişi",
      capsules: "6-20 kapsül",
      features: [
        "Kişi başına 15 poz",
        "Özel yıkanma saati",
        "QR kodlu katılım kartı",
        "Tüm fotoğrafları ZIP indir",
        "Story 9:16 & Photo Booth şeridi",
        "Öncelikli destek",
      ],
      popular: true,
      href: "/iletisim",
    },
    {
      name: "Büyük Etkinlik",
      desc: "Kurumsal, konser, festival",
      price: "599",
      period: "kapsül başına",
      shots: "20 poz / kişi",
      capsules: "21+ kapsül",
      features: [
        "Kişi başına 20 poz",
        "Özel yıkanma saati",
        "QR kodlu katılım kartı",
        "Tüm fotoğrafları ZIP indir",
        "Story 9:16 dışa aktarım",
        "Reels video dışa aktarım",
        "35mm kontak baskı",
        "Kurumsal fatura",
        "24/7 destek",
      ],
      popular: false,
      href: "/iletisim",
    },
  ],
  en: [
    {
      name: "Free Starter",
      desc: "Birthdays & casual hangouts",
      price: "0",
      period: "free forever",
      shots: "10 shots / guest",
      capsules: "Unlimited tries",
      features: [
        "10 shots per guest",
        "Custom reveal time",
        "Printable QR table card",
        "Download all photos as ZIP",
        "35mm analog film stocks",
      ],
      popular: false,
      href: "/",
    },
    {
      name: "Mid-Size Event",
      desc: "Weddings, engagements, NYE",
      price: "299",
      period: "per capsule",
      shots: "15 shots / guest",
      capsules: "6-20 capsules",
      features: [
        "15 shots per guest",
        "Custom reveal time",
        "Printable QR table card",
        "Download all photos as ZIP",
        "9:16 Story & Photo Booth strip",
        "Priority support",
      ],
      popular: true,
      href: "/iletisim",
    },
    {
      name: "Large Event",
      desc: "Corporate, concerts, festivals",
      price: "599",
      period: "per capsule",
      shots: "20 shots / guest",
      capsules: "21+ capsules",
      features: [
        "20 shots per guest",
        "Custom reveal time",
        "Printable QR table card",
        "Download all photos as ZIP",
        "9:16 Story export",
        "Reels recap video export",
        "35mm contact sheet",
        "Corporate invoicing",
        "24/7 support",
      ],
      popular: false,
      href: "/iletisim",
    },
  ],
};

export function PricingView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const plans = isEn ? PLANS.en : PLANS.tr;

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-5xl px-5 py-12">
        <section className="text-center mb-12">
          <h1 className="text-3xl font-semibold tracking-tight text-white mb-4">
            {isEn ? "Pricing" : "Fiyatlandırma"}
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto leading-relaxed">
            {isEn
              ? "Choose the plan that fits your event. Every plan works via a single link — no app download or sign-up required."
              : "Etkinlik büyüklüğünüze uygun paket seçin. Tüm paketler uygulama indirilmemiş, hesap açılmamış tek bağlantıyla çalışır."}
          </p>
        </section>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <div
              key={i}
              className={`rounded-[28px] border p-7 flex flex-col ${
                plan.popular
                  ? "border-white bg-white/[0.05] shadow-[0_24px_80px_rgba(255,255,255,0.1)]"
                  : "border-white/[0.1] bg-white/[0.03]"
              }`}
            >
              {plan.popular && (
                <div className="mb-4 flex items-center justify-center gap-1">
                  <span className="rounded-full border border-yellow-400 bg-yellow-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950 uppercase">
                    {isEn ? "Popular" : "Popüler"}
                  </span>
                </div>
              )}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">
                  {plan.desc}
                </p>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2 justify-center">
                  <span className="text-4xl font-bold text-white">
                    {plan.price}
                  </span>
                  <span className="text-sm text-zinc-400">TL</span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">{plan.period}</p>
              </div>

              <div className="mb-6 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-300 text-sm">{plan.shots}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-300 text-sm">{plan.capsules}</span>
                </div>
              </div>

              <ul className="mb-8 space-y-3 flex-1">
                {plan.features.map((feature, j) => (
                  <li
                    key={j}
                    className="flex items-start gap-2 text-xs text-zinc-400 leading-relaxed"
                  >
                    <span className="text-zinc-500 shrink-0">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`block text-center rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  plan.popular
                    ? "bg-white text-zinc-950 shadow-[0_10px_30px_rgba(255,255,255,0.15)] hover:bg-zinc-100"
                    : "border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {plan.price === "0"
                  ? isEn
                    ? "Start Free"
                    : "Ücretsiz Başla"
                  : plan.popular
                    ? isEn
                      ? "Choose Plan"
                      : "Bu Paketi Seç"
                    : isEn
                      ? "Learn More"
                      : "Daha Fazla Bilgi"}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-xs text-zinc-500">
            {isEn
              ? "Prices exclude VAT. Contact us for custom large-scale event packages."
              : "Fiyatlar KDV hariçtir. Özel etkinlik paketleri için lütfen iletişime geçin."}
          </p>
        </div>
      </main>
    </div>
  );
}

export function AboutView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <section className="space-y-10">
          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-white mb-4">
              {isEn ? "What is Kapsül?" : "Kapsül Nedir?"}
            </h1>
            <p className="text-zinc-300 leading-relaxed text-base sm:text-lg">
              {isEn
                ? "Kapsül is a disposable 35mm digital film camera built for events, weddings, birthdays, and hangouts — with zero app downloads or sign-ups. With a single link or QR code, all your guests start shooting instantly, and every photo develops together at the reveal time you choose."
                : "Kapsül, etkinlikler, düğünler, doğum günleri ve arkadaş buluşmaları için tasarlanmış uygulama indirmeden, hesap açmadan çalışan tek kullanımlık 35mm dijital film kamerasıdır. Tek bir link veya QR kod ile tüm misafirleriniz anında çekime başlar, fotoğraflar ise belirlediğiniz saatte hep birlikte yıkanır."}
            </p>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              {isEn ? "Our Story" : "Hikayemiz"}
            </h2>
            <p className="text-zinc-300 leading-relaxed text-base sm:text-lg mb-4">
              {isEn
                ? "At every event, photos either stay buried in individual phones or guests refuse to install yet another app. We wanted to bring back the excitement of disposable film cameras with organic grain, 35mm film stocks, and a shared reveal moment."
                : "Her etkinlikte fotoğrafların telefonlarda dağınık kalıp kaybolduğunu, misafirlerin ise ekstra uygulama indirmek istemediğini görünce 'bir şeyler değişmeli' dedik. Doğal film greni, 35mm kare estetiği ve aynı anda açılan ortak gizlilikle Kapsül doğdu."}
            </p>
            <p className="text-zinc-300 leading-relaxed text-base sm:text-lg">
              {isEn
                ? "No app, no account — just one link. Everyone captures the night, the roll stays locked, and when the timer hits zero, you relive the memories together."
                : "Uygulama yok, hesap yok, sadece tek bir link. Herkes fotoğraf çeker, fotoğraflar kilitli kalır, zamanı gelince hep birlikte açılır."}
            </p>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              {isEn ? "Why Kapsül?" : "Neden Kapsül?"}
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  {isEn ? "No App Needed" : "Uygulama Yok"}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {isEn
                    ? "Guests shoot straight from their mobile browser — nothing to install."
                    : "Misafirler tarayıcıdan doğrudan çekime başlar. İndirme gerektirmez."}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  {isEn ? "No Sign-Up" : "Hesap Yok"}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {isEn
                    ? "No registration walls. Just enter your name and start shooting."
                    : "Kayıt olma zorunluluğu yok. Sadece isim yazın ve çekmeye başlayın."}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  {isEn ? "Reveal Together" : "Birlikte Yıka"}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {isEn
                    ? "Every shot unlocks at the exact reveal time for everyone at once."
                    : "Tüm fotoğrafların kilidi belirlediğiniz saatte hep birlikte açılır."}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              {isEn ? "Get in Touch" : "İletişime Geçin"}
            </h2>
            <p className="text-zinc-300 leading-relaxed text-base sm:text-lg mb-6">
              {isEn
                ? "Want to use Kapsül Cam for your upcoming event or have questions? Write to us anytime."
                : "Etkinlikleriniz için Kapsül Cam kullanmak isterseniz veya her türlü sorunuz için bize yazabilirsiniz."}
            </p>
            <Link
              href="/iletisim"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
            >
              {isEn ? "Go to Contact Page" : "İletişim Sayfasına Git"}{" "}
              <span className="text-[10px]">→</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export function ContactView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          <ContactForm />
          <section className="space-y-6">
            <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <h3 className="mb-5 text-lg font-semibold tracking-tight text-white">
                {isEn ? "Contact Info" : "İletişim Bilgileri"}
              </h3>
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <span className="text-zinc-400 shrink-0">✉</span>
                  <div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase">
                      {isEn ? "Email" : "E-posta"}
                    </div>
                    <a
                      href="mailto:hello@kapsulcam.com.tr"
                      className="text-sm text-zinc-200 hover:text-white transition"
                    >
                      hello@kapsulcam.com.tr
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <span className="text-zinc-400 shrink-0">📍</span>
                  <div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase">
                      {isEn ? "Location" : "Adres"}
                    </div>
                    <div className="text-sm text-zinc-200">
                      {isEn ? "Istanbul, Turkey" : "İstanbul, Türkiye"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <h3 className="mb-4 text-lg font-semibold tracking-tight text-white">
                {isEn ? "FAQ" : "Sıkça Sorulan Sorular"}
              </h3>
              <div className="space-y-4 text-xs text-zinc-300 leading-relaxed">
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    {isEn ? "What is Kapsül?" : "Kapsül nedir?"}
                  </div>
                  <div className="text-zinc-500">
                    {isEn
                      ? "A web-based disposable 35mm digital film camera for events with zero app installs."
                      : "Etkinlikler için uygulama indirmeden çalışan tek kullanımlık 35mm dijital film kamerasıdır."}
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    {isEn
                      ? "Do guests need an account?"
                      : "Misafirler hesap açmalı mı?"}
                  </div>
                  <div className="text-zinc-500">
                    {isEn
                      ? "No. They scan the QR code or open the link and start shooting immediately."
                      : "Hayır. QR kodla veya linkle anında çekime başlarlar."}
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    {isEn
                      ? "When do photos become visible?"
                      : "Fotoğraflar ne zaman görünür?"}
                  </div>
                  <div className="text-zinc-500">
                    {isEn
                      ? "They unlock together at the reveal time set by the host."
                      : "Etkinlik sahibinin belirlediği yıkanma saatinde birlikte açılır."}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
