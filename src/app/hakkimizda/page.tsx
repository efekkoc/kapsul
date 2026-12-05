import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Hakkımızda | Kapsül Cam",
  description:
    "Kapsül Cam hakkında. Etkinlikler, düğünler ve partiler için tek kullanımlık 35mm dijital film kamerası hikayemiz.",
};

export default function AboutPage() {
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

      <main className="mx-auto max-w-3xl px-5 py-12">
        <section className="space-y-12">
          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-white mb-4">
              Kapsül Nedir?
            </h1>
            <p className="text-zinc-300 leading-relaxed text-lg">
              Kapsül, etkinlikler, düğünler, doğum günleri ve arkadaş
              buluşmaları için tasarlanmış uygulama indirmeden, hesap açmadan
              çalışan tek kullanımlık 35mm dijital film kamerasıdır. Tek bir
              link veya QR kod ile tüm misafiriniz anında çekime başlar,
              fotoğraflar ise belirlediğiniz saatte hep birlikte “yıkanır” ve
              ortaya çıkar.
            </p>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              Hikayemiz
            </h2>
            <p className="text-zinc-300 leading-relaxed text-lg mb-4">
              Her etkinlikte fotoğrafların telefonunuzda kalıp kalmadığını,
              misafirlerin application indirmek zorunda olduğunu, anların
              kaybolduğunu görünce “bir şeyler değişmeli” dedik. Doğal film
              gürültüsüyle, 35mm kare estetiğiyle ve aynı anda bütününün
              gördüğü anda açılan gizlilikle Kapsül doğdu.
            </p>
            <p className="text-zinc-300 leading-relaxed text-lg">
              Uygulama yok, hesap yok, sadece tek bir link. Herkes fotoğraf
              çeker, fotoğraflar kilitli kalır, zamanı gelince birlikte
              açılır. Bu, anı capture etmek için en sade ve en duygusal
              yoludur.
            </p>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              Neden Kapsül?
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  Uygulama Yok
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Misafirler tarayıcından doğrudan çekime başlar. İndirme
                  gerektirmez.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  Hesap Yok
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Kayıt olma zorunluluğu yok. Sadece isim yazın ve çekmeye
                  başlayın.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/35 p-4">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase mb-2">
                  Birlikte Yıka
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Tüm fotoğraflar belirlediğiniz saatte birlikte kilidi açılır.
                  Anı paylaşmanın en hali olan şekli bu.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white mb-4">
              İletişime Geçin
            </h2>
            <p className="text-zinc-300 leading-relaxed text-lg mb-6">
              Etkinlikleriniz için Kapsül Cam kullanmak isterseniz veya her
              türlü sorunuz için bize yazabilirsiniz.
            </p>
            <Link
              href="/iletisim"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
            >
              İletişim Sayfasına Git <span className="text-[10px]">→</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}