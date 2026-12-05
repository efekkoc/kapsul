import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Çerez Politikası | Kapsül Cam",
  description: "Kapsül Cam çerez politikası ve çerez kullanım bilgileri.",
};

export default function CookiePolicyPage() {
  return (
    <div className="min-h-dvh bg-[#060607]">
      <header className="border-b border-white/[0.06] bg-[#060607]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="mx-auto max-w-4xl px-5 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-white">Kapsül</span>
          </Link>
          <Link href="/" className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:text-white hover:border-white/20">← Ana Sayfa</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <article className="space-y-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Çerez Politikası</h1>
          <p className="text-zinc-400 text-sm">Son güncelleme: {new Date().toLocaleDateString("tr-TR")}</p>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">Çerez Nedir?</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">Çerezler, sitenizi ziyaret ettiğinizde cihazınıza kaydedilen küçük metin dosyalarıdır.</p>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">Hangi Çerezleri Kullanıyoruz?</h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>Zorunlu çerezler: Site işleyişi için gerekli (oturum, güvenlik)</li>
              <li>Analitik çerezler: Ziyaretçi davranışını analiz etmek için (isteğe bağlı)</li>
              <li>Tercih çerezleri: Dil ve tema tercihlerinizi hatırlamak için</li>
            </ul>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">Çerezleri Yönetme</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">Tarayıcı ayarlarınızdan çerezleri kabul edebilir veya reddedebilirsiniz. Ancak bazı çerezleri devre dışı bırakmak site işlevselliğini etkileyebilir.</p>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">İletişim</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">hello@kapsulcam.com.tr</p>
          </section>
        </article>
      </main>
    </div>
  );
}
