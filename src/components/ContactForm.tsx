"use client";

import { useState } from "react";
import { Send, ArrowRight } from "lucide-react";

export function ContactForm() {
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await new Promise((r) => setTimeout(r, 1500));
    setSent(true);
    setIsSending(false);
  };

  return (
    <section className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          Bize Ulaşın
        </h2>
        <p className="mt-1.5 text-sm text-zinc-400">
          Etkinlikleriniz, fiyatlandırma veya teknik destek için mesaj gönderin.
        </p>
      </div>

      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-xs font-medium text-zinc-300"
            >
              Adınız Soyadınız
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              placeholder="Örn: Efe Koç"
              className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-xs font-medium text-zinc-300"
            >
              E-posta Adresiniz
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="efe@ornek.com"
              className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
            />
          </div>

          <div>
            <label
              htmlFor="subject"
              className="mb-2 block text-xs font-medium text-zinc-300"
            >
              Konu
            </label>
            <select
              id="subject"
              name="subject"
              className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
            >
              <option>Genel Bilgi Talebi</option>
              <option>Etkinlik Fiyatlandırması</option>
              <option>Teknik Destek</option>
              <option>Ortaklık ve İşbirliği</option>
              <option>Diğer</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="message"
              className="mb-2 block text-xs font-medium text-zinc-300"
            >
              Mesajınız
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              required
              placeholder="Ne hakkında konuşmak istersiniz?"
              className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
            />
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 shadow-[0_10px_35px_rgba(255,255,255,0.18)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSending ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                Gönderiliyor...
              </span>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Mesajı Gönder
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="text-center py-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-400 mb-4">
            <Send className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-white">
            Mesajınız Gönderildi!
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            En kısa sürede size dönüş yapacağız.
          </p>
          <button
            onClick={() => setSent(false)}
            className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:text-white hover:border-white/20"
          >
            <ArrowRight className="h-3.5 w-3.5" /> Yeni Mesaj
          </button>
        </div>
      )}
    </section>
  );
}