"use client";

import QRCode from "qrcode";
import { formatTurkishDateTime } from "@/lib/time";

export interface TableCardOptions {
  url: string;
  title: string;
  hostName: string;
  maxShots: number;
  revealAt: string;
  pinCode?: string | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("QR görseli oluşturulamadı."));
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

/**
 * Generates a high-resolution (1240x1754 — A5 print ratio) Monochrome Editorial
 * QR Table Card PNG for weddings, birthdays, and parties.
 */
export async function downloadPrintableTableCard(
  opts: TableCardOptions
): Promise<"shared" | "downloaded"> {
  const W = 1240;
  const H = 1754;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas başlatılamadı.");

  // Background gradient
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.25, 60, W * 0.5, H * 0.5, H * 0.85);
  bg.addColorStop(0, "#191B20");
  bg.addColorStop(0.55, "#0B0B0D");
  bg.addColorStop(1, "#060607");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle editorial outer frame
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 40);
  ctx.stroke();

  // Top brand pill
  ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
  drawRoundedRect(ctx, W / 2 - 250, 120, 500, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#E4E4E7";
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KAPSÜL · 35MM ETKİNLİK KAMERASI", W / 2, 148);

  // Event title
  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '700 84px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
  const titleLines = wrapLines(ctx, opts.title, W - 220);
  let y = 266;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, y);
    y += 96;
  }

  // Host subtitle
  ctx.fillStyle = "#A1A1AA";
  ctx.font =
    '400 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
  ctx.fillText(`${opts.hostName} ev sahipliğinde`, W / 2, y + 10);

  // Center QR Card
  const qrCardSize = 620;
  const qrCardX = (W - qrCardSize) / 2;
  const qrCardY = y + 72;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = "#F6F4EF";
  drawRoundedRect(ctx, qrCardX, qrCardY, qrCardSize, qrCardSize, 42);
  ctx.fill();
  ctx.restore();

  const qrDataUrl = await QRCode.toDataURL(opts.url, {
    width: 1024,
    margin: 2,
    color: { dark: "#09090B", light: "#F6F4EF" },
    errorCorrectionLevel: "H",
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrPad = 42;
  ctx.drawImage(
    qrImg,
    qrCardX + qrPad,
    qrCardY + qrPad,
    qrCardSize - qrPad * 2,
    qrCardSize - qrPad * 2
  );

  // Optional PIN pill below QR
  let infoY = qrCardY + qrCardSize + 64;
  if (opts.pinCode) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    drawRoundedRect(ctx, W / 2 - 230, infoY - 30, 460, 66, 33);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 30px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`GİRİŞ ŞİFRESİ: ${opts.pinCode}`, W / 2, infoY + 4);
    infoY += 86;
  }

  // Call to action
  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '600 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
  ctx.fillText("Kameranı aç, QR kodu okut ve anı yakala!", W / 2, infoY + 12);

  ctx.fillStyle = "#A1A1AA";
  ctx.font =
    '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
  ctx.fillText(
    "Uygulama indirme yok · Hesap yok · Sadece canlı 35mm çekim",
    W / 2,
    infoY + 66
  );

  // Info pills at bottom
  const pillY = H - 270;
  const pillW = 470;
  const pillH = 104;
  const gap = 36;
  const leftX = W / 2 - pillW - gap / 2;
  const rightX = W / 2 + gap / 2;

  for (const box of [
    {
      x: leftX,
      label: "KİŞİ BAŞI POZ HAKKI",
      value: `${opts.maxShots} poz`,
    },
    {
      x: rightX,
      label: "FİLMİN YIKANMA SAATİ",
      value: formatTurkishDateTime(opts.revealAt),
    },
  ]) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    drawRoundedRect(ctx, box.x, pillY, pillW, pillH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#A1A1AA";
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(box.label, box.x + pillW / 2, pillY + 34);

    ctx.fillStyle = "#FFFFFF";
    ctx.font =
      '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
    ctx.fillText(box.value, box.x + pillW / 2, pillY + 72);
  }

  // Footer
  ctx.fillStyle = "#71717A";
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText("www.kapsulcam.com.tr", W / 2, H - 108);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Poster oluşturulamadı."))),
      "image/png"
    );
  });

  const fileName = `kapsul-masa-karti-${opts.title
    .toLowerCase()
    .replace(/[^a-z0-9çğıöşü]+/gi, "-")
    .slice(0, 30)}.png`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([blob], fileName, { type: "image/png" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${opts.title} — Kapsül Masa Kartı`,
        });
        return "shared";
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "shared";
      }
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  return "downloaded";
}
