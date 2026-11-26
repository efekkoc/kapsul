import Link from "next/link";
import { Aperture, ArrowLeft } from "lucide-react";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";

export default function CapsuleNotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <AmbientPingPongBg />
      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl">
          <Aperture className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Kapsül Bulunamadı
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
          Aradığın bağlantı hatalı olabilir ya da bu kapsül artık mevcut değil.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Yeni Kapsül Oluştur
        </Link>
      </div>
    </div>
  );
}
