import type { CapsuleRecord, RevealedPhoto } from "@/lib/types";
import { formatTurkishDateTime } from "@/lib/time";

function loadImageCors(url: string): Promise<HTMLImageElement> {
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
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const srcRatio = sw / sh;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sWidth = sw;
  let sHeight = sh;
  if (srcRatio > dstRatio) {
    sWidth = sh * dstRatio;
    sx = (sw - sWidth) / 2;
  } else {
    sHeight = sw / dstRatio;
    sy = (sh - sHeight) / 2;
  }
  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
}

/**
 * Generates and shares/downloads a classic 4-frame vertical Photo Booth Strip PNG.
 */
export async function exportPhotoBoothStrip(options: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  fileName: string;
}): Promise<"shared" | "downloaded"> {
  const imagePhotos = options.photos.filter((p) => p.mediaType !== "video");
  if (imagePhotos.length === 0) {
    throw new Error("Photo Booth şeridi için en az 1 fotoğraf gerekiyor.");
  }

  // Pick up to 4 frames (repeating if < 4 so the 4-strip is always complete)
  const picked: RevealedPhoto[] = [];
  for (let i = 0; i < 4; i++) {
    picked.push(imagePhotos[i % imagePhotos.length]);
  }

  const loaded = await Promise.all(picked.map((p) => loadImageCors(p.url)));

  const isDark = options.capsule.frame_theme === "dark";
  const W = 900;
  const padX = 56;
  const padTop = 64;
  const gap = 28;
  const frameW = W - padX * 2;
  const frameH = Math.round(frameW * 0.7); // 4:3-ish classic booth frame
  const footerH = 220;
  const H = padTop + frameH * 4 + gap * 3 + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas başlatılamadı.");
  }

  // Strip paper background
  ctx.fillStyle = isDark ? "#111114" : "#F6F4EF";
  ctx.fillRect(0, 0, W, H);

  // Subtle film sprocket holes on left & right edges for dark 35mm theme
  if (isDark) {
    ctx.fillStyle = "#050506";
    for (let y = 36; y < H - 36; y += 68) {
      ctx.beginPath();
      ctx.roundRect(14, y, 22, 34, 4);
      ctx.roundRect(W - 36, y, 22, 34, 4);
      ctx.fill();
    }
  }

  // Draw 4 frames
  for (let i = 0; i < 4; i++) {
    const y = padTop + i * (frameH + gap);
    ctx.fillStyle = isDark ? "#08080a" : "#18181b";
    ctx.fillRect(padX, y, frameW, frameH);
    drawCover(ctx, loaded[i], padX, y, frameW, frameH);

    // Subtle inner frame border
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, y, frameW, frameH);
  }

  // Footer typography
  const footerY = padTop + frameH * 4 + gap * 3 + 58;
  ctx.textAlign = "center";
  ctx.fillStyle = isDark ? "#ffffff" : "#18181b";
  ctx.font = "700 40px Georgia, serif";
  ctx.fillText(options.capsule.title.slice(0, 28), W / 2, footerY);

  ctx.fillStyle = isDark ? "#a1a1aa" : "#52525b";
  ctx.font = "500 22px monospace";
  ctx.fillText(
    `${options.capsule.created_by} · ${formatTurkishDateTime(options.capsule.reveal_at)}`,
    W / 2,
    footerY + 46
  );

  ctx.fillStyle = isDark ? "#71717a" : "#71717a";
  ctx.font = "700 18px monospace";
  ctx.fillText("KAPSÜL · PHOTO BOOTH 35MM", W / 2, footerY + 94);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png", 0.95)
  );
  if (!blob) {
    throw new Error("Photo Booth şeridi oluşturulamadı.");
  }

  const file = new File([blob], options.fileName, { type: "image/png" });
  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `${options.capsule.title} — Photo Booth`,
      });
      return "shared";
    } catch {
      // Fall back to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = options.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
