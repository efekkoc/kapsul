import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "İletişim | Kapsül Cam",
  description:
    "Kapsül Cam ile iletişime geçin. Etkinlikleriniz için tek kullanımlık 35mm dijital kamera hakkında bilgi alabilir, destek talep edebilirsiniz.",
};

export default function ContactPage() {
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

      <main className="mx-auto max-w-2xl px-5 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          <ContactForm />
          <section className="space-y-6">
            <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <h3 className="mb-5 text-lg font-semibold tracking-tight text-white">
                İletişim Bilgileri
              </h3>
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <span className="text-zinc-400 shrink-0">✉</span>
                  <div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase">
                      E-posta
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
                  <span className="text-zinc-400 shrink-0">📞</span>
                  <div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase">
                      Telefon
                    </div>
                    <a
                      href="tel:+902125550199"
                      className="text-sm text-zinc-200 hover:text-white transition"
                    >
                      +90 212 555 0199
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <span className="text-zinc-400 shrink-0">📍</span>
                  <div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase">
                      Adres
                    </div>
                    <div className="text-sm text-zinc-200">
                      İstanbul, Türkiye
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <h3 className="mb-4 text-lg font-semibold tracking-tight text-white">
                Sıkça Sorulan Sorular
              </h3>
              <div className="space-y-4 text-xs text-zinc-300 leading-relaxed">
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    Kapsül nedir?
                  </div>
                  <div className="text-zinc-500">
                    Etkinlikler için uygulama indirmeden çalışan tek kullanımlık 35mm dijital film kamerasıdır.
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    Misafirler hesap açmalı mı?
                  </div>
                  <div className="text-zinc-500">
                    Hayır. QR kodla veya linkle anında çekime başlarlar.
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-zinc-200">
                    Fotoğraflar ne zaman görünür?
                  </div>
                  <div className="text-zinc-500">
                    Etkinlik sahibinin belirlediği yıkanma saatinde birlikte açılır.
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
