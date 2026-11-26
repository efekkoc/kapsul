"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeCardProps {
  url: string;
  size?: number;
  label?: string;
}

export function QrCodeCard({
  url,
  size = 168,
  label = "Kamerayla okut, anında katıl",
}: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 2,
      color: {
        dark: "#09090B",
        light: "#F6F4EF",
      },
      errorCorrectionLevel: "M",
    })
      .then((generated) => {
        if (active) setDataUrl(generated);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="mx-auto animate-pulse rounded-2xl bg-white/10"
      />
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-2xl bg-[#F6F4EF] p-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.5)] ring-1 ring-black/10">
        <img
          src={dataUrl}
          alt="Kapsül katılım QR kodu"
          width={size}
          height={size}
          className="block rounded-lg"
        />
      </div>
      {label && (
        <span className="mt-2.5 font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
          {label}
        </span>
      )}
    </div>
  );
}
