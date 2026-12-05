import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-[#060607] flex flex-col items-center justify-center text-center px-5">
      <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
        <div className="text-6xl font-mono text-zinc-800 mb-4">404</div>
        <h1 className="text-2xl font-semibold text-white mb-3">
          Sayfa Bulunamadı
        </h1>
        <p className="text-zinc-400 text-sm mb-8">
          Aradığınız sayfa mevcut değil veya bağlantı bozulmuş olabilir.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100"
        >
          Ana Sayfaya Dön <span className="text-[10px]">→</span>
        </Link>
      </div>
    </div>
  );
}