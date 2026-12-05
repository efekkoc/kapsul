import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Gizlilik Politikası (KVKK) | Kapsül Cam",
  description: "Kapsül Cam gizlilik politikası ve KVKK uyarınca kişisel veri işleme bilgileri.",
};

export default function PrivacyPage() {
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
        <article className="space-y-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Gizlilik Politikası
          </h1>
          <p className="text-zinc-400 text-sm">
            Son güncelleme: {new Date().toLocaleDateString("tr-TR")}
          </p>
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">1. Kimler İçin?</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Bu gizlilik politikası, Kapsül Cam (kapsulcam.com.tr) web sitesi
              ve web uygulaması kullanıcıları için geçerlidir. Kapsül Cam,
              Türkiye Cumhuriyeti Kişisel Verilerin Korunması Kanunu numbered
              6698 (“KVKK”) uyarınca işlemleri gerçekleştirir.
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">2. İşlenen Kişisel Veriler</h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>Ad ve soyad (kapsül oluşturan ve katılımcılar)</li>
              <li>E-posta adresi (isteğe bağlı, iletişim için)</li>
              <li>Fotoğraf ve video içerikleri (kapsül içindeki çekimler)</li>
              <li>IP adresi ve cihaz bilgileri (teknik gereklilikler için)</li>
              <li>Çerez ve benzeri teknolojiler (site işlevselliği için)</li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">3. Verilerin İşlenme Amacı</h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>Kapsül oluşturma ve yönetimi</li>
              <li>Katılımcıların fotoğraf çekimine erişimi</li>
              <li>Fotoğrafların yıkanma saatiyle birlikte açılması</li>
              <li>İletişim formu üzerinden gelen taleplerin yanıtlanması</li>
              <li>Güvenlik ve hata ayıklama</li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">4. Verilerin Paylaşılması</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Kişisel verileriniz, hizmet sağlayıcılarımız (Supabase, AWS R2,
              e-posta servisleri) ile paylaşılabilir. Ancak verileriniz
              üçüncü taraflarla ticari amaçla paylaşılmaz.
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">5. Kullanıcı Haklarınız</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              KVKK kapsamında aşağıdaki haklarınız bulunmaktadır:
            </p>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5 mt-3">
              <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
              <li>Bilgilerinize erişim ve düzeltme talebi</li>
              <li>Silme veya yok etme talebi</li>
              <li>İşlemeye itiraz etme</li>
              <li>Otomasyonel sistemler üzerinden karar verme konusunda itiraz</li>
            </ul>
            <p className="text-zinc-300 text-sm leading-relaxed mt-4">
              Hak talepleriniz için <a
                href="mailto:hello@kapsulcam.com.tr"
                className="text-zinc-200 underline underline-offset-2 hover:text-white"
              >hello@kapsulcam.com.tr</a> adresinden bize ulaşabilirsiniz.
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">6. Veri Güvenliği</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Kişisel verilerinizin güvenliği için teknik ve idari tüm tedbirleri
              almakta, yetkisiz erişime karşı koruma altına almakta ve
              KVKK kapsamında gerekli güvenlik tedbirlerini uygulamaktadırız.
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">7. Çerezler</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Site işleyişi için gerekli çerezler kullanılır. Detaylı bilgi için{" "}
              <a
                href="/cerez-politikasi"
                className="text-zinc-200 underline underline-offset-2 hover:text-white"
              >
                Çerez Politikası sayfamıza
              </a>
              göz atabilirsiniz.
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">8. İletişim</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Gizlilik politikanıza ilişkin tüm sorularınız ve talepleriniz için:
            </p>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed mt-3">
              <li>E-posta: hello@kapsulcam.com.tr</li>
              <li>Adres: İstanbul, Türkiye</li>
            </ul>
          </section>
        </article>
      </main>
    </div>
  );
}
