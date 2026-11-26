import type { CapsuleRecord, RevealedPhoto } from "./types";
import { formatTurkishDateTime } from "./time";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel yüklenemedi."));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Renders a 1080×1920 (9:16) Instagram Story / WhatsApp Status recap card
 * featuring up to 4 Polaroid prints from the developed capsule roll.
 */
export async function generateStoryRecapBlob(params: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  participantCount: number;
}): Promise<Blob> {
  const { capsule, photos, participantCount } = params;
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Story kartı oluşturulamadı.");
  }

  // 1. Deep monochrome editorial background + soft bokeh glow
  ctx.fillStyle = "#060607";
  ctx.fillRect(0, 0, W, H);

  const glowTop = ctx.createRadialGradient(220, 320, 40, 220, 320, 620);
  glowTop.addColorStop(0, "rgba(255, 255, 255, 0.11)");
  glowTop.addColorStop(0.5, "rgba(180, 195, 220, 0.04)");
  glowTop.addColorStop(1, "rgba(6, 6, 7, 0)");
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, W, H);

  const glowBottom = ctx.createRadialGradient(860, 1520, 40, 860, 1520, 640);
  glowBottom.addColorStop(0, "rgba(255, 255, 255, 0.09)");
  glowBottom.addColorStop(1, "rgba(6, 6, 7, 0)");
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, W, H);

  // Subtle top pill badge
  ctx.save();
  const pillW = 340;
  const pillH = 52;
  const pillX = (W - pillW) / 2;
  const pillY = 128;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#E4E4E7";
  ctx.font = '600 20px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("35MM FİLM YIKANDI", W / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  // Capsule Title
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '700 68px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const displayTitle =
    capsule.title.length > 22
      ? `${capsule.title.slice(0, 21)}…`
      : capsule.title;
  ctx.fillText(displayTitle, W / 2, 210);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = '400 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(
    `${formatTurkishDateTime(capsule.reveal_at)} · ${capsule.created_by}`,
    W / 2,
    298
  );
  ctx.restore();

  // 2. Pick up to 4 evenly distributed photos and load them
  const selected: RevealedPhoto[] = [];
  if (photos.length <= 4) {
    selected.push(...photos);
  } else {
    const step = (photos.length - 1) / 3;
    for (let i = 0; i < 4; i++) {
      selected.push(photos[Math.round(i * step)]);
    }
  }

  const loadedImages = await Promise.all(
    selected.map(async (photo) => {
      try {
        const res = await fetch(photo.url);
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        try {
          const img = await loadImage(objectUrl);
          return { photo, img };
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      } catch {
        return null;
      }
    })
  );

  const validItems = loadedImages.filter(
    (item): item is { photo: RevealedPhoto; img: HTMLImageElement } =>
      item !== null
  );

  // 3. Draw Polaroid prints in an editorial staggered layout
  const slots =
    validItems.length === 1
      ? [{ cx: W / 2, cy: 960, w: 720, h: 840, rot: -0.03 }]
      : validItems.length === 2
        ? [
            { cx: W / 2 - 70, cy: 710, w: 600, h: 660, rot: -0.05 },
            { cx: W / 2 + 70, cy: 1210, w: 600, h: 660, rot: 0.045 },
          ]
        : [
            { cx: 310, cy: 710, w: 455, h: 525, rot: -0.055 },
            { cx: 770, cy: 745, w: 455, h: 525, rot: 0.048 },
            { cx: 325, cy: 1250, w: 455, h: 525, rot: 0.04 },
            { cx: 765, cy: 1280, w: 455, h: 525, rot: -0.048 },
          ];

  validItems.forEach((item, idx) => {
    const slot = slots[idx];
    if (!slot) return;

    ctx.save();
    ctx.translate(slot.cx, slot.cy);
    ctx.rotate(slot.rot);

    // Drop shadow
    ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 22;

    // Polaroid paper card
    const x = -slot.w / 2;
    const y = -slot.h / 2;
    ctx.fillStyle = "#F6F4EF";
    ctx.beginPath();
    ctx.roundRect(x, y, slot.w, slot.h, 10);
    ctx.fill();

    // Reset shadow for inner photo & text
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    const pad = Math.round(slot.w * 0.055);
    const photoW = slot.w - pad * 2;
    const photoH = Math.round(slot.h * 0.72);
    drawCoverImage(ctx, item.img, x + pad, y + pad, photoW, photoH);

    // Caption text
    ctx.fillStyle = "#18181B";
    ctx.font = `italic 600 ${Math.round(slot.w * 0.068)}px Georgia, serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      item.photo.guestName,
      x + pad + 4,
      y + pad + photoH + (slot.h - photoH - pad) * 0.5
    );

    ctx.fillStyle = "#71717A";
    ctx.font = `600 ${Math.round(slot.w * 0.042)}px "SF Mono", ui-monospace, monospace`;
    ctx.textAlign = "right";
    ctx.fillText(
      `#${String(idx + 1).padStart(2, "0")}`,
      x + slot.w - pad - 4,
      y + pad + photoH + (slot.h - photoH - pad) * 0.5
    );

    // Top translucent tape strip
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.fillRect(-56, y - 18, 112, 34);

    ctx.restore();
  });

  // 4. Footer stats & Kapsül watermark
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(170, 1645, W - 340, 92, 46);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FAFAFA";
  ctx.font = '600 28px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `${photos.length} POZ  ·  ${participantCount} KATILIMCI`,
    W / 2,
    1691
  );

  ctx.fillStyle = "#71717A";
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText("KAPSÜL · 35MM DİJİTAL", W / 2, 1805);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Story görseli oluşturulamadı."));
      },
      "image/jpeg",
      0.9
    );
  });
}
