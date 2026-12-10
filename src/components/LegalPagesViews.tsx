"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export function PrivacyView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const dateStr = new Date().toLocaleDateString(isEn ? "en-US" : "tr-TR");

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <article className="space-y-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {isEn ? "Privacy Policy (KVKK)" : "Gizlilik Politikası"}
          </h1>
          <p className="text-zinc-400 text-sm">
            {isEn ? `Last updated: ${dateStr}` : `Son güncelleme: ${dateStr}`}
          </p>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "1. Data Controller & Scope" : "1. Veri Sorumlusu ve Kapsam"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "This privacy policy applies to users of Kapsül (kapsulcam.com.tr). As data controller, Kapsül Cam (contact: kapsulcamapp@gmail.com) processes personal data in accordance with Turkish Personal Data Protection Law No. 6698 (KVKK)."
                : "Bu gizlilik politikası, Kapsül (kapsulcam.com.tr) web sitesi ve web uygulaması kullanıcıları için geçerlidir. Veri sorumlusu sıfatıyla Kapsül Cam (iletişim: kapsulcamapp@gmail.com), 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca kişisel verileri işler."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "2. Data We Process" : "2. İşlenen Kişisel Veriler"}
            </h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>
                {isEn
                  ? "Display name (capsule hosts and guests)"
                  : "Ad ve soyad (kapsül oluşturan ve katılımcılar)"}
              </li>
              <li>
                {isEn
                  ? "Email address (optional, for support inquiries)"
                  : "E-posta adresi (isteğe bağlı, iletişim için)"}
              </li>
              <li>
                {isEn
                  ? "Photos, videos, captions, and voice notes captured inside capsules"
                  : "Fotoğraf ve video içerikleri (kapsül içindeki çekimler)"}
              </li>
              <li>
                {isEn
                  ? "IP address and device metadata (for technical security)"
                  : "IP adresi ve cihaz bilgileri (teknik gereklilikler için)"}
              </li>
              <li>
                {isEn
                  ? "Cookies and local storage preferences (for language & session)"
                  : "Çerez ve benzeri teknolojiler (site işlevselliği için)"}
              </li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "3. Purpose of Processing" : "3. Verilerin İşlenme Amacı"}
            </h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>
                {isEn
                  ? "Creating and managing shared film capsules"
                  : "Kapsül oluşturma ve yönetimi"}
              </li>
              <li>
                {isEn
                  ? "Allowing guests to capture and upload shots"
                  : "Katılımcıların fotoğraf çekimine erişimi"}
              </li>
              <li>
                {isEn
                  ? "Unlocking the shared gallery at reveal time"
                  : "Fotoğrafların yıkanma saatiyle birlikte açılması"}
              </li>
              <li>
                {isEn
                  ? "Responding to contact form requests"
                  : "İletişim formu üzerinden gelen taleplerin yanıtlanması"}
              </li>
              <li>
                {isEn
                  ? "Security and troubleshooting"
                  : "Güvenlik ve hata ayıklama"}
              </li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "4. Legal Basis, Retention & Cross-Border Transfer" : "4. Hukuki Sebep, Saklama Süresi ve Yurt Dışı Aktarım"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Personal data is processed on the legal grounds of performance of a service requested by the user (KVKK Art. 5/2-c) and legitimate interest for technical security (KVKK Art. 5/2-f). Capsule photos, videos, and metadata are retained until the capsule host permanently deletes the capsule or individual frames, or upon a verified KVKK erasure request. Infrastructure providers (Supabase, Cloudflare R2, Vercel) may process data on servers located abroad in line with KVKK Art. 9 safeguards; data is never sold or used for advertising."
                : "Kişisel verileriniz; talep ettiğiniz kapsül hizmetinin kurulması ve ifası (KVKK m. 5/2-c) ile sistem güvenliğinin sağlanmasına yönelik meşru menfaat (KVKK m. 5/2-f) hukuki sebeplerine dayanılarak işlenir. Kapsül içi fotoğraf, video ve ses notları; ev sahibi kapsülü veya ilgili kareyi kalıcı olarak silene ya da KVKK kapsamında silme talebiniz yerine getirilene kadar saklanır. Hizmetin çalıştırılabilmesi için altyapı sağlayıcılarımız (Supabase, Cloudflare R2, Vercel) üzerinden yurt dışı sunucularda teknik barındırma yapılabilmektedir; verileriniz hiçbir koşulda üçüncü taraflara satılmaz veya reklam amacıyla paylaşılmaz."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "5. Your Rights" : "5. Kullanıcı Haklarınız"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Under KVKK, you have the right to:"
                : "KVKK kapsamında aşağıdaki haklarınız bulunmaktadır:"}
            </p>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5 mt-3">
              <li>
                {isEn
                  ? "Learn whether your personal data is processed"
                  : "Kişisel verilerinizin işlenip işlenmediğini öğrenme"}
              </li>
              <li>
                {isEn
                  ? "Request access and correction"
                  : "Bilgilerinize erişim ve düzeltme talebi"}
              </li>
              <li>
                {isEn
                  ? "Request deletion or erasure"
                  : "Silme veya yok etme talebi"}
              </li>
              <li>
                {isEn ? "Object to processing" : "İşlemeye itiraz etme"}
              </li>
            </ul>
            <p className="text-zinc-300 text-sm leading-relaxed mt-4">
              {isEn
                ? "To exercise your rights, contact us at "
                : "Hak talepleriniz için "}
              <a
                href="mailto:kapsulcamapp@gmail.com"
                className="text-zinc-200 underline underline-offset-2 hover:text-white"
              >
                kapsulcamapp@gmail.com
              </a>
              {isEn ? "." : " adresinden bize ulaşabilirsiniz."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "6. Data Security" : "6. Veri Güvenliği"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "We apply technical and administrative safeguards to protect your media and personal data against unauthorized access."
                : "Kişisel verilerinizin güvenliği için teknik ve idari tüm tedbirleri almakta, yetkisiz erişime karşı koruma altına almakta ve KVKK kapsamında gerekli güvenlik tedbirlerini uygulamaktayız."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "7. Cookies" : "7. Çerezler"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Essential cookies are used for site functionality. For details, see our "
                : "Site işleyişi için gerekli çerezler kullanılır. Detaylı bilgi için "}
              <Link
                href="/cerez-politikasi"
                className="text-zinc-200 underline underline-offset-2 hover:text-white"
              >
                {isEn ? "Cookie Policy" : "Çerez Politikası sayfamıza"}
              </Link>
              {isEn ? "." : " göz atabilirsiniz."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "8. Contact" : "8. İletişim"}
            </h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed mt-3">
              <li>
                {isEn ? "Email" : "E-posta"}: kapsulcamapp@gmail.com
              </li>
              <li>
                {isEn ? "Address" : "Adres"}:{" "}
                {isEn ? "Istanbul, Turkey" : "İstanbul, Türkiye"}
              </li>
            </ul>
          </section>
        </article>
      </main>
    </div>
  );
}

export function CookiePolicyView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const dateStr = new Date().toLocaleDateString(isEn ? "en-US" : "tr-TR");

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <article className="space-y-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {isEn ? "Cookie Policy" : "Çerez Politikası"}
          </h1>
          <p className="text-zinc-400 text-sm">
            {isEn ? `Last updated: ${dateStr}` : `Son güncelleme: ${dateStr}`}
          </p>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "What Are Cookies?" : "Çerez Nedir?"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Cookies are small text files stored on your device when you visit a website."
                : "Çerezler, siteyi ziyaret ettiğinizde cihazınıza kaydedilen küçük metin dosyalarıdır."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn
                ? "Which Cookies Do We Use?"
                : "Hangi Çerezleri Kullanıyoruz?"}
            </h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>
                {isEn
                  ? "Essential storage: Needed for session & capsule access"
                  : "Zorunlu çerezler: Site işleyişi için gerekli (oturum, güvenlik)"}
              </li>
              <li>
                {isEn
                  ? "Analytics: Helps us understand overall traffic (optional)"
                  : "Analitik çerezler: Ziyaretçi davranışını analiz etmek için (isteğe bağlı)"}
              </li>
              <li>
                {isEn
                  ? "Preference storage: Remembers your TR / EN language choice"
                  : "Tercih çerezleri: Dil ve tema tercihlerinizi hatırlamak için"}
              </li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "Managing Cookies" : "Çerezleri Yönetme"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "You can accept or decline cookies in your browser settings. Disabling essential storage may affect camera or capsule access."
                : "Tarayıcı ayarlarınızdan çerezleri kabul edebilir veya reddedebilirsiniz. Ancak bazı çerezleri devre dışı bırakmak site işlevselliğini etkileyebilir."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "Contact" : "İletişim"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              kapsulcamapp@gmail.com
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

export function TermsView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const dateStr = new Date().toLocaleDateString(isEn ? "en-US" : "tr-TR");

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <article className="space-y-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {isEn ? "Terms of Service" : "Kullanım Şartları"}
          </h1>
          <p className="text-zinc-400 text-sm">
            {isEn ? `Last updated: ${dateStr}` : `Son güncelleme: ${dateStr}`}
          </p>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "1. Acceptance" : "1. Kabul"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "By using the Kapsül Cam website and web app, you agree to these terms of service."
                : "Kapsül Cam web sitesini ve uygulamasını kullanarak bu şartları kabul etmiş sayılırsınız."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "2. Service Description" : "2. Hizmet Tanımı"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Kapsül Cam provides a browser-based disposable 35mm digital film camera for events with zero app downloads or account sign-ups."
                : "Kapsül Cam, etkinlikler için tek kullanımlık 35mm dijital film kamera hizmeti sunar. Uygulama indirme veya hesap açma gerektirmez."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "3. User Responsibilities" : "3. Kullanıcı Sorumlulukları"}
            </h2>
            <ul className="space-y-2 text-zinc-300 text-sm leading-relaxed list-disc pl-5">
              <li>
                {isEn
                  ? "Provide accurate event and display name information"
                  : "Doğru ve güncel bilgi sağlamak"}
              </li>
              <li>
                {isEn
                  ? "Ensure you have rights to the photos and videos you capture"
                  : "Fotoğraf ve video içeriklerinizin telif hakkına sahip olmak"}
              </li>
              <li>
                {isEn
                  ? "Respect the privacy of other guests in the capsule"
                  : "Diğer kullanıcıların gizliliğine saygı göstermek"}
              </li>
            </ul>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "4. Billing & Payments" : "4. Fatura ve Ödeme"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "Invoices are available for paid event packages. Payments are processed through secure third-party providers."
                : "Ücretli paketler için fatura talep edilebilir. Ödeme işlemleri güvenli üçüncü parti sağlayıcılar üzerinden gerçekleştirilir."}
            </p>
          </section>

          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              {isEn ? "5. Contact" : "5. İletişim"}
            </h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              {isEn
                ? "You can reach us at kapsulcamapp@gmail.com."
                : "kapsulcamapp@gmail.com adresinden bize ulaşabilirsiniz."}
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
