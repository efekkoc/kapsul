import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kullanım Şartları | Kapsül Cam",
  description: "Kapsül Cam kullanım şartları ve hizmet kullanım koşulları.",
};

export default function TermsPage() {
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
          <h1 className="text-3xl font-semibold tracking-tight text-white">Kullanım Şartları</h1>
          <p className="text-zinc-400 text-sm">Son güncelleme: {new Date().toLocaleDateString("tr-TR")}</p>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">1. Kabul</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">Kapsül Cam web sitesini ve uygulamasını kullanarak bu şartları kabul etmiş sayılırsınız.</p>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">2. Hizmet Tanımı</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">Kapsül Cam, etkinlikler için tek kullanımlık 35mm dijital film kamera hizmeti sunar. Uygulama indirme veya hesap açma gerektirmez.</p>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">3. Kullanıcı Sorumlulukları</h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>Doğru ve güncel bilgi sağlamak</li>
              <li>Fotoğraf ve video içeriklerinizin telif hakkına sahip olmak</li>
              <li>Diğer kullanıcıların gizliliğini saymak</li>
            </ul>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">4. Fatura ve Ödeme</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">Ücretli paketler için fatura talep edilebilir. Ödeme işlemleri güvenli terce parti sağlayıcılar üzerinden gerçekleştirilir.</p>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">5. İletişim</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">hello@kapsulcam.com.tr adresinden bize ulaşabilirsiniz.</p>
          </section>
        </article>
      </main>
    </div>
  );
}
