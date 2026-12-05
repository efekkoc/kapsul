import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Fiyatlandırma | Kapsül Cam",
  description:
    "Kapsül Cam fiyatlandırma paketleri. Etkinlik büyüklüğüne göre poz hakkı, kapsül sayısı ve özellikleri seçin.",
};

const PLANS_TR = [
  {
    name: "Küçük Buluşma",
    desc: "Doğum günü, kleine parti",
    price: "499",
    period: "kapsül başına",
    shots: "10 poz / kişi",
    capsules: "1-5 kapsül",
    features: [
      "Kişi başına 10 poz",
      "Özel yıkanma saati",
      "QR kodlu katılım kartı",
      "Tüm fotoğrafları ZIP indir",
      "E-posta desteği",
    ],
    popular: false,
  },
  {
    name: "Orta Etkinlik",
    desc: "Düğün, nişan, yılbaşı",
    price: "399",
    period: "kapsül başına",
    shots: "15 poz / kişi",
    capsules: "6-20 kapsül",
    features: [
      "Kişi başına 15 poz",
      "Özel yıkanma saati",
      "QR kodlu katılım kartı",
      "Tüm fotoğrafları ZIP indir",
      "Story 9:16 dışa aktarım",
      "Öncelikli destek",
    ],
    popular: true,
  },
  {
    name: "Büyük Etkinlik",
    desc: "Kurumsal, konser, festival",
    price: "299",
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
  },
];

export default function PricingPage() {
  const plans = PLANS_TR;

  return (
    <div className="min-h-dvh bg-[#060607]">
      <header className="border-b border-white/[0.06] bg-[#060607]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="mx-auto max-w-4xl px-5 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-white">
              Kapsül
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:text-white hover:border-white/20"
          >
            ← Ana Sayfa
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12">
        <section className="text-center mb-12">
          <h2 className="text-3xl font-semibold tracking-tight text-white mb-4">
            Fiyatlandırma
          </h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto leading-relaxed">
            Etkinlik büyüklüğünüze uygun paket seçin. Tüm paketler uygulama
            indirilmemiş, hesap açılmamış tek bağlantıyla çalışır.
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
                    Popüler
                  </span>
                </div>
              )}
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">
                  {plan.desc}
                </p>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2 justify-center">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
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
                href="/iletisim"
                className={`block text-center rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  plan.popular
                    ? "bg-white text-zinc-950 shadow-[0_10px_30px_rgba(255,255,255,0.15)] hover:bg-zinc-100"
                    : "border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {plan.popular ? "Bu Paketi Seç" : "Daha Fazla Bilgi"}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-xs text-zinc-500">
            Fiyatlar KDV hariçdir. Özel etkinlik paketleri için lütfen iletişime geçin.
          </p>
        </div>
      </main>
    </div>
  );
}
