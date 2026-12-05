import type { CapsuleRecord, RevealedPhoto } from "./types";
import { formatTurkishDateTime } from "./time";

export type StoryTemplateId = "polaroid" | "filmstrip" | "editorial";

export const STORY_TEMPLATES: {
  id: StoryTemplateId;
  label: string;
  desc: string;
}[] = [
  { id: "polaroid", label: "Polaroid", desc: "Eğik anı kartları" },
  { id: "filmstrip", label: "Film Şeridi", desc: "35mm kontak baskı" },
  { id: "editorial", label: "Dergi", desc: "Kapak + alt kareler" },
];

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

function drawFilmSprockets(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  opacity = 0.055
) {
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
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

function drawBaseBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number) {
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
}

function drawHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  capsule: CapsuleRecord,
  totalPhotos: number,
  participantCount: number
) {
  // Header
  ctx.save();
  const pillW = 310;
  const pillH = 46;
  const pillX = (W - pillW) / 2;
  const pillY = 98;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 23);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#F4F4F5";
  ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("35MM FİLM YIKANDI", W / 2, pillY + pillH / 2 + 1);

  ctx.fillStyle = "#FFFFFF";
  ctx.font =
    '700 68px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textBaseline = "top";
  const displayTitle =
    capsule.title.length > 20
      ? `${capsule.title.slice(0, 19)}…`
      : capsule.title;
  ctx.fillText(displayTitle, W / 2, 168);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = '400 25px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(
    `${formatTurkishDateTime(capsule.reveal_at)}  ·  ${capsule.created_by}`,
    W / 2,
    256
  );
  ctx.restore();

  // Footer
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(180, 1676, W - 360, 82, 41);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FAFAFA";
  ctx.font = '600 25px "SF Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `${totalPhotos} POZ  ·  ${participantCount} KATILIMCI`,
    W / 2,
    1717
  );

  ctx.fillStyle = "#71717A";
  ctx.font = '600 21px "SF Mono", ui-monospace, monospace';
  ctx.fillText("KAPSÜL · 35MM DİJİTAL", W / 2, 1812);
  ctx.restore();
}

function drawPolaroidCard(
  ctx: CanvasRenderingContext2D,
  item: { photo: RevealedPhoto; img: HTMLImageElement },
  slot: { cx: number; cy: number; w: number; h: number; rot: number },
  idx: number
) {
  ctx.save();
  ctx.translate(slot.cx, slot.cy);
  ctx.rotate(slot.rot);

  ctx.shadowColor = "rgba(0, 0, 0, 0.68)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;

  const x = -slot.w / 2;
  const y = -slot.h / 2;
  ctx.fillStyle = "#F7F5F0";
  ctx.beginPath();
  ctx.roundRect(x, y, slot.w, slot.h, 10);
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pad = Math.round(slot.w * 0.05);
  const photoW = slot.w - pad * 2;
  const photoH = Math.round(slot.h * 0.74);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, photoW, photoH, 4);
  ctx.clip();
  drawCoverImage(ctx, item.img, x + pad, y + pad, photoW, photoH);
  ctx.restore();

  const captionCenterY = y + pad + photoH + (slot.h - photoH - pad) * 0.44;
  ctx.fillStyle = "#18181B";
  ctx.font = `italic 600 ${Math.round(slot.w * 0.062)}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(item.photo.guestName, x + pad + 2, captionCenterY);

  ctx.fillStyle = "#71717A";
  ctx.font = `600 ${Math.round(slot.w * 0.034)}px "SF Mono", ui-monospace, monospace`;
  ctx.fillText(
    item.photo.filmLabel || "35MM FİLM",
    x + pad + 2,
    captionCenterY + Math.round(slot.w * 0.058)
  );

  ctx.fillStyle = "#52525B";
  ctx.font = `600 ${Math.round(slot.w * 0.038)}px "SF Mono", ui-monospace, monospace`;
  ctx.textAlign = "right";
  ctx.fillText(
    `#${String(idx + 1).padStart(2, "0")}`,
    x + slot.w - pad - 2,
    captionCenterY
  );

  ctx.restore();
}

/**
 * Renders a crisp, editorial 1080×1920 (9:16) Instagram Story recap card
 * supporting 1–6 user-selected photos across 3 distinct templates:
 * - `polaroid`: Tilted high-res Polaroid collage
 * - `filmstrip`: 35mm contact-sheet film strip with frame numbers
 * - `editorial`: Magazine hero cover + crisp supporting grid
 */
export async function generateStoryRecapBlob(params: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  totalPhotos: number;
  participantCount: number;
  template?: StoryTemplateId;
}): Promise<Blob> {
  const {
    capsule,
    photos,
    totalPhotos,
    participantCount,
    template = "polaroid",
  } = params;
  const W = 1080;
  const H = 1920;
  // Render at crisp 1440×2560 (4/3x supersampled 2K QHD) + lossless PNG for razor-sharp typography & photos
  const RENDER_SCALE = 4 / 3;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * RENDER_SCALE);
  canvas.height = Math.round(H * RENDER_SCALE);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Story kartı oluşturulamadı.");
  }

  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  drawBaseBackdrop(ctx, W, H);
  drawFilmSprockets(ctx, W, H, template === "filmstrip" ? 0.1 : 0.05);

  // Subtle editorial border frame
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(62, 52, W - 124, H - 104, 34);
  ctx.stroke();
  ctx.restore();

  drawHeaderAndFooter(ctx, W, capsule, totalPhotos, participantCount);

  // Load 1–6 user-selected photos
  const selected = photos.slice(0, 6);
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

  const count = validItems.length;

  // ------------------------------------------------------------------
  // TEMPLATE 1: POLAROID COLLAGE (1 to 6 photos)
  // ------------------------------------------------------------------
  if (template === "polaroid") {
    const slotsByCount: Record<
      number,
      { cx: number; cy: number; w: number; h: number; rot: number }[]
    > = {
      1: [{ cx: W / 2, cy: 980, w: 780, h: 960, rot: -0.02 }],
      2: [
        { cx: W / 2 - 44, cy: 670, w: 610, h: 560, rot: -0.03 },
        { cx: W / 2 + 44, cy: 1280, w: 610, h: 560, rot: 0.026 },
      ],
      3: [
        { cx: 325, cy: 670, w: 425, h: 510, rot: -0.032 },
        { cx: 755, cy: 700, w: 425, h: 510, rot: 0.028 },
        { cx: W / 2, cy: 1290, w: 500, h: 540, rot: -0.014 },
      ],
      4: [
        { cx: 318, cy: 670, w: 426, h: 525, rot: -0.03 },
        { cx: 762, cy: 695, w: 426, h: 525, rot: 0.026 },
        { cx: 322, cy: 1285, w: 426, h: 525, rot: 0.022 },
        { cx: 758, cy: 1305, w: 426, h: 525, rot: -0.028 },
      ],
      5: [
        { cx: 322, cy: 555, w: 396, h: 410, rot: -0.028 },
        { cx: 758, cy: 575, w: 396, h: 410, rot: 0.025 },
        { cx: 326, cy: 995, w: 396, h: 410, rot: 0.02 },
        { cx: 754, cy: 1015, w: 396, h: 410, rot: -0.024 },
        { cx: W / 2, cy: 1430, w: 440, h: 410, rot: -0.012 },
      ],
      6: [
        { cx: 322, cy: 555, w: 394, h: 405, rot: -0.025 },
        { cx: 758, cy: 570, w: 394, h: 405, rot: 0.022 },
        { cx: 326, cy: 990, w: 394, h: 405, rot: 0.02 },
        { cx: 754, cy: 1005, w: 394, h: 405, rot: -0.022 },
        { cx: 322, cy: 1425, w: 394, h: 405, rot: -0.018 },
        { cx: 758, cy: 1440, w: 394, h: 405, rot: 0.02 },
      ],
    };

    const slots = slotsByCount[count] ?? slotsByCount[6];
    validItems.forEach((item, idx) => {
      if (slots[idx]) {
        drawPolaroidCard(ctx, item, slots[idx], idx);
      }
    });
  }

  // ------------------------------------------------------------------
  // TEMPLATE 2: 35MM FILM STRIP / CONTACT SHEET (1 to 6 photos)
  // ------------------------------------------------------------------
  if (template === "filmstrip") {
    const areaX = 96;
    const areaY = 340;
    const areaW = W - 192;
    const areaH = 1280;

    // Dark contact sheet backing
    ctx.save();
    ctx.fillStyle = "rgba(14, 14, 16, 0.92)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(areaX, areaY, areaW, areaH, 18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const cols = count <= 2 ? 1 : 2;
    const rows = Math.ceil(count / cols);
    const padX = 28;
    const padY = 32;
    const gapX = 22;
    const gapY = 44;

    const cellW = (areaW - padX * 2 - gapX * (cols - 1)) / cols;
    const cellH = (areaH - padY * 2 - gapY * (rows - 1)) / rows;

    validItems.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = areaX + padX + col * (cellW + gapX);
      const y = areaY + padY + row * (cellH + gapY);

      // Frame number above film cell (amber analog contact sheet marking)
      ctx.save();
      ctx.fillStyle = "rgba(255, 165, 80, 0.85)";
      ctx.font = '600 17px "SF Mono", ui-monospace, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        `${24 + idx}A   ${item.photo.guestName.toUpperCase()}`,
        x + 2,
        y - 8
      );
      ctx.fillStyle = "rgba(161, 161, 170, 0.8)";
      ctx.textAlign = "right";
      ctx.fillText(
        item.photo.filmLabel || "35MM",
        x + cellW - 2,
        y - 8
      );

      // Crisp film frame
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 6);
      ctx.clip();
      drawCoverImage(ctx, item.img, x, y, cellW, cellH);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 6);
      ctx.stroke();
      ctx.restore();
    });
  }

  // ------------------------------------------------------------------
  // TEMPLATE 3: EDITORIAL MAGAZINE COVER (Hero + crisp sub-grid)
  // ------------------------------------------------------------------
  if (template === "editorial" && count > 0) {
    const areaX = 96;
    const areaW = W - 192;
    const heroY = 345;
    const heroH = count === 1 ? 1240 : 790;

    // Hero cover photo
    const hero = validItems[0];
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 16;
    ctx.beginPath();
    ctx.roundRect(areaX, heroY, areaW, heroH, 20);
    ctx.clip();
    drawCoverImage(ctx, hero.img, areaX, heroY, areaW, heroH);

    // Subtle bottom gradient caption on hero
    const grad = ctx.createLinearGradient(0, heroY + heroH - 180, 0, heroY + heroH);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.78)");
    ctx.fillStyle = grad;
    ctx.fillRect(areaX, heroY + heroH - 180, areaW, 180);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = 'italic 600 34px Georgia, serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${hero.photo.guestName}'in objektifinden`, areaX + 28, heroY + heroH - 26);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "right";
    ctx.fillText(hero.photo.filmLabel || "35MM", areaX + areaW - 28, heroY + heroH - 30);
    ctx.restore();

    // Supporting photos below hero (1 to 5 remaining photos)
    const rest = validItems.slice(1);
    if (rest.length > 0) {
      const subY = heroY + heroH + 26;
      const subAreaH = 1625 - subY;
      const gap = 18;
      const subCols = rest.length <= 3 ? rest.length : rest.length === 4 ? 2 : 3;
      const subRows = Math.ceil(rest.length / subCols);
      const cellW = (areaW - gap * (subCols - 1)) / subCols;
      const cellH = (subAreaH - gap * (subRows - 1)) / subRows;

      rest.forEach((item, i) => {
        const col = i % subCols;
        const row = Math.floor(i / subCols);
        const x = areaX + col * (cellW + gap);
        const y = subY + row * (cellH + gap);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 14);
        ctx.clip();
        drawCoverImage(ctx, item.img, x, y, cellW, cellH);
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 14);
        ctx.stroke();
        ctx.restore();
      });
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Story görseli oluşturulamadı."));
      },
      "image/png"
    );
  });
}
