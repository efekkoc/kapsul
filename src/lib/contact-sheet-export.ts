"use client";

import type { CapsuleRecord, RevealedPhoto } from "@/lib/types";
import { formatTurkishDateTime } from "@/lib/time";

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel yüklenemedi."));
    img.src = url;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tr = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > tr) {
    sw = img.naturalHeight * tr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / tr;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Generates an authentic darkroom 35mm Film Contact Sheet PNG featuring
 * all image frames arranged across 35mm sprocketed film strips with
 * edge codes (KAPSUL 35MM SAFETY FILM) and frame numbers (#01A, #02A...).
 */
export async function exportContactSheetPoster(input: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  fileName: string;
}): Promise<"shared" | "downloaded"> {
  const imagePhotos = input.photos.filter((p) => p.mediaType !== "video");
  if (imagePhotos.length === 0) {
    throw new Error("Kontak baskı için en az bir fotoğraf gerekli.");
  }

  const cols = 4;
  const rows = Math.ceil(imagePhotos.length / cols);
  const W = 1600;
  const headerH = 210;
  const footerH = 110;
  const stripGap = 36;
  const sprocketBand = 38;
  const cellW = 344;
  const cellH = 260;
  const stripH = sprocketBand * 2 + cellH + 54;
  const H = headerH + rows * stripH + Math.max(0, rows - 1) * stripGap + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas başlatılamadı.");

  // Darkroom matte paper background
  ctx.fillStyle = "#08080A";
  ctx.fillRect(0, 0, W, H);

  // Subtle darkroom border
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Header
  ctx.fillStyle = "#A1A1AA";
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = "left";
  ctx.fillText("KAPSÜL DARKROOM LAB · 35MM CONTACT SHEET", 64, 82);

  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '700 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif';
  ctx.fillText(input.capsule.title, 64, 138);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = '400 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `HOST: ${input.capsule.created_by.toUpperCase()}  ·  ${imagePhotos.length} FRAMES  ·  ${formatTurkishDateTime(input.capsule.reveal_at)}`,
    64,
    176
  );

  // Load all images concurrently
  const loadedImages = await Promise.all(
    imagePhotos.map((p) => loadImage(p.url).catch(() => null))
  );

  const sideMargin = 64;
  const stripW = W - sideMargin * 2;
  const colGap = (stripW - cols * cellW - 48) / (cols - 1);

  for (let r = 0; r < rows; r++) {
    const stripY = headerH + r * (stripH + stripGap);

    // Film strip base
    ctx.fillStyle = "#111114";
    ctx.fillRect(sideMargin, stripY, stripW, stripH);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sideMargin, stripY, stripW, stripH);

    // Top & bottom 35mm sprocket holes
    const holeW = 22;
    const holeH = 16;
    const holeStep = 44;
    ctx.fillStyle = "#060607";
    for (let hx = sideMargin + 16; hx < sideMargin + stripW - 28; hx += holeStep) {
      ctx.beginPath();
      ctx.roundRect(hx, stripY + 11, holeW, holeH, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(hx, stripY + stripH - 27, holeW, holeH, 4);
      ctx.fill();
    }

    // Film edge markings
    ctx.fillStyle = "rgba(255, 165, 64, 0.72)";
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = "left";
    ctx.fillText(
      `KAPSUL 400 · SAFETY FILM · STRIP ${String(r + 1).padStart(2, "0")}`,
      sideMargin + 24,
      stripY + sprocketBand + cellH + 34
    );

    // Draw frames in row
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (idx >= imagePhotos.length) break;
      const photo = imagePhotos[idx];
      const img = loadedImages[idx];
      const fx = sideMargin + 24 + c * (cellW + colGap);
      const fy = stripY + sprocketBand + 6;

      ctx.fillStyle = "#050506";
      ctx.fillRect(fx, fy, cellW, cellH);

      if (img) {
        drawCover(ctx, img, fx, fy, cellW, cellH);
      }

      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(fx, fy, cellW, cellH);

      // Frame number + guest name under frame
      ctx.fillStyle = "rgba(255, 165, 64, 0.88)";
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "right";
      ctx.fillText(
        `#${String(idx + 1).padStart(2, "0")}A · ${photo.guestName.slice(0, 12).toUpperCase()}`,
        fx + cellW,
        fy + cellH + 22
      );
    }
  }

  // Footer
  ctx.fillStyle = "#71717A";
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = "center";
  ctx.fillText("www.kapsulcam.com.tr · 35MM ANALOG CONTACT SHEET", W / 2, H - 52);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Kontak baskı oluşturulamadı."))),
      "image/png"
    );
  });

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([blob], input.fileName, { type: "image/png" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${input.capsule.title} — 35mm Kontak Baskı`,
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
  anchor.download = input.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  return "downloaded";
}
