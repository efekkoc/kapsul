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

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Draws subtle 35mm film sprocket holes along the left and right edges.
 */
function drawFilmSprockets(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number
) {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  const holeW = 22;
  const holeH = 34;
  const gap = 74;
  for (let y = 52; y < H - 40; y += gap) {
    ctx.beginPath();
    ctx.roundRect(18, y, holeW, holeH, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(W - 18 - holeW, y, holeW, holeH, 6);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders a crisp, editorial 1080×1920 (9:16) Instagram Story recap card
 * using the exact 1–4 photos chosen by the user.
 */
export async function generateStoryRecapBlob(params: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  totalPhotos: number;
  participantCount: number;
}): Promise<Blob> {
  const { capsule, photos, totalPhotos, participantCount } = params;
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Story kartı oluşturulamadı.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // 1. Rich obsidian editorial gradient + layered soft silver bokeh
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, "#0A0B0E");
  baseGrad.addColorStop(0.5, "#050506");
  baseGrad.addColorStop(1, "#0C0D12");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  const bokehSpots = [
    { x: 200, y: 260, r: 420, a: 0.1 },
    { x: 880, y: 520, r: 360, a: 0.075 },
    { x: 240, y: 1460, r: 460, a: 0.08 },
    { x: 860, y: 1620, r: 420, a: 0.09 },
  ];
  for (const spot of bokehSpots) {
    const g = ctx.createRadialGradient(
      spot.x,
      spot.y,
      20,
      spot.x,
      spot.y,
      spot.r
    );
    g.addColorStop(0, `rgba(235, 240, 255, ${spot.a})`);
    g.addColorStop(0.5, `rgba(180, 195, 225, ${spot.a * 0.35})`);
    g.addColorStop(1, "rgba(6, 6, 7, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle 35mm film strip sprocket holes along edges
  drawFilmSprockets(ctx, W, H);

  // Subtle hairline editorial frame
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(62, 56, W - 124, H - 112, 36);
  ctx.stroke();
  ctx.restore();

  // 2. Top header block
  ctx.save();
  const pillW = 310;
  const pillH = 48;
  const pillX = (W - pillW) / 2;
  const pillY = 114;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#F4F4F5";
  ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("35MM FİLM YIKANDI", W / 2, pillY + pillH / 2 + 1);

  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '700 72px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textBaseline = "top";
  const displayTitle =
    capsule.title.length > 20
      ? `${capsule.title.slice(0, 19)}…`
      : capsule.title;
  ctx.fillText(displayTitle, W / 2, 192);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = '400 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(
    `${formatTurkishDateTime(capsule.reveal_at)}  ·  ${capsule.created_by}`,
    W / 2,
    284
  );
  ctx.restore();

  // 3. Load user-selected photos (up to 4)
  const selected = photos.slice(0, 4);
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

  // 4. Clean, non-overlapping high-res Polaroid layouts for 1, 2, 3, or 4 photos
  const slots =
    validItems.length === 1
      ? [{ cx: W / 2, cy: 980, w: 780, h: 940, rot: -0.022 }]
      : validItems.length === 2
        ? [
            { cx: W / 2 - 44, cy: 690, w: 620, h: 555, rot: -0.032 },
            { cx: W / 2 + 44, cy: 1270, w: 620, h: 555, rot: 0.028 },
          ]
        : validItems.length === 3
          ? [
              { cx: 325, cy: 685, w: 425, h: 505, rot: -0.035 },
              { cx: 755, cy: 715, w: 425, h: 505, rot: 0.03 },
              { cx: W / 2, cy: 1275, w: 500, h: 530, rot: -0.015 },
            ]
          : [
              { cx: 318, cy: 685, w: 428, h: 520, rot: -0.032 },
              { cx: 762, cy: 710, w: 428, h: 520, rot: 0.028 },
              { cx: 322, cy: 1275, w: 428, h: 520, rot: 0.024 },
              { cx: 758, cy: 1295, w: 428, h: 520, rot: -0.03 },
            ];

  validItems.forEach((item, idx) => {
    const slot = slots[idx];
    if (!slot) return;

    ctx.save();
    ctx.translate(slot.cx, slot.cy);
    ctx.rotate(slot.rot);

    // Crisp elevated paper shadow
    ctx.shadowColor = "rgba(0, 0, 0, 0.68)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 20;

    const x = -slot.w / 2;
    const y = -slot.h / 2;
    ctx.fillStyle = "#F7F5F0";
    ctx.beginPath();
    ctx.roundRect(x, y, slot.w, slot.h, 10);
    ctx.fill();

    // Crisp hairline border on paper
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const pad = Math.round(slot.w * 0.052);
    const photoW = slot.w - pad * 2;
    const photoH = Math.round(slot.h * 0.74);

    // Clip image cleanly inside crisp rectangle
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, photoW, photoH, 4);
    ctx.clip();
    drawCoverImage(ctx, item.img, x + pad, y + pad, photoW, photoH);
    ctx.restore();

    // Caption area
    const captionCenterY = y + pad + photoH + (slot.h - photoH - pad) * 0.44;
    ctx.fillStyle = "#18181B";
    ctx.font = `italic 600 ${Math.round(slot.w * 0.064)}px Georgia, serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(item.photo.guestName, x + pad + 2, captionCenterY);

    ctx.fillStyle = "#71717A";
    ctx.font = `600 ${Math.round(slot.w * 0.036)}px "SF Mono", ui-monospace, monospace`;
    ctx.textAlign = "left";
    ctx.fillText(
      item.photo.filmLabel || "35MM FİLM",
      x + pad + 2,
      captionCenterY + Math.round(slot.w * 0.062)
    );

    ctx.fillStyle = "#52525B";
    ctx.font = `600 ${Math.round(slot.w * 0.04)}px "SF Mono", ui-monospace, monospace`;
    ctx.textAlign = "right";
    ctx.fillText(
      `#${String(idx + 1).padStart(2, "0")}`,
      x + slot.w - pad - 2,
      captionCenterY
    );

    ctx.restore();
  });

  // 5. Footer stats & Kapsül signature
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(180, 1650, W - 360, 86, 43);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FAFAFA";
  ctx.font = '600 26px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `${totalPhotos} POZ  ·  ${participantCount} KATILIMCI`,
    W / 2,
    1693
  );

  ctx.fillStyle = "#71717A";
  ctx.font = '600 22px "SF Mono", ui-monospace, monospace';
  ctx.fillText("KAPSÜL · 35MM DİJİTAL", W / 2, 1796);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Story görseli oluşturulamadı."));
      },
      "image/jpeg",
      0.96
    );
  });
}
