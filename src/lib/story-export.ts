import type { CapsuleRecord, RevealedPhoto } from "./types";
import { formatTurkishDateTime } from "./time";

export type StoryTemplateId = "polaroid" | "filmstrip" | "editorial";

export const STORY_TEMPLATES: {
  id: StoryTemplateId;
  label: string;
  desc: string;
}[] = [
  { id: "polaroid", label: "Polaroid", desc: "Krem anı defteri" },
  { id: "filmstrip", label: "Film Şeridi", desc: "Siyah 35mm negatif" },
  { id: "editorial", label: "Dergi", desc: "Tam ekran kapak" },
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

function drawPolaroidCard(
  ctx: CanvasRenderingContext2D,
  item: { photo: RevealedPhoto; img: HTMLImageElement },
  slot: { cx: number; cy: number; w: number; h: number; rot: number },
  idx: number
) {
  ctx.save();
  ctx.translate(slot.cx, slot.cy);
  ctx.rotate(slot.rot);

  // Soft realistic paper shadow on cream scrapbook paper
  ctx.shadowColor = "rgba(24, 20, 14, 0.22)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;

  const x = -slot.w / 2;
  const y = -slot.h / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(x, y, slot.w, slot.h, 8);
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(24, 20, 14, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pad = Math.round(slot.w * 0.052);
  const photoW = slot.w - pad * 2;
  const photoH = Math.round(slot.h * 0.74);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, photoW, photoH, 3);
  ctx.clip();
  drawCoverImage(ctx, item.img, x + pad, y + pad, photoW, photoH);
  ctx.restore();

  // Translucent beige masking tape on top center
  ctx.save();
  ctx.fillStyle = "rgba(214, 202, 182, 0.65)";
  ctx.fillRect(-48, y - 14, 96, 26);
  ctx.restore();

  const captionCenterY = y + pad + photoH + (slot.h - photoH - pad) * 0.44;
  ctx.fillStyle = "#18181B";
  ctx.font = `italic 600 ${Math.round(slot.w * 0.064)}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(item.photo.guestName, x + pad + 2, captionCenterY);

  ctx.fillStyle = "#78716C";
  ctx.font = `600 ${Math.round(slot.w * 0.034)}px "SF Mono", ui-monospace, monospace`;
  ctx.fillText(
    item.photo.filmLabel || "35MM FİLM",
    x + pad + 2,
    captionCenterY + Math.round(slot.w * 0.056)
  );

  ctx.fillStyle = "#A8A29E";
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
 * Renders a crisp 1440×2560 (2K QHD 9:16) lossless PNG Story card with
 * 3 completely distinct visual identities:
 * - `polaroid`: Warm cream/ivory physical scrapbook with taped white Polaroids
 * - `filmstrip`: Pitch-black darkroom 35mm negative contact sheet with amber frame codes
 * - `editorial`: Full-bleed magazine cover poster with giant serif masthead & bottom film strip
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
  const RENDER_SCALE = 4 / 3; // 1440x2560 2K QHD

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
  const displayTitle =
    capsule.title.length > 20
      ? `${capsule.title.slice(0, 19)}…`
      : capsule.title;

  // ==================================================================
  // TEMPLATE 1: WARM CREAM SCRAPBOOK POLAROID (LIGHT THEME)
  // ==================================================================
  if (template === "polaroid") {
    // Warm ivory paper background
    const paperGrad = ctx.createLinearGradient(0, 0, W, H);
    paperGrad.addColorStop(0, "#F3EFE6");
    paperGrad.addColorStop(0.5, "#ECE7DC");
    paperGrad.addColorStop(1, "#E5DFD2");
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle dot-grid notebook texture
    ctx.fillStyle = "rgba(40, 35, 28, 0.08)";
    for (let y = 60; y < H - 40; y += 44) {
      for (let x = 54; x < W - 40; x += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm dark ink editorial header
    ctx.save();
    ctx.fillStyle = "#78716C";
    ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.fillText("KAPSÜL ANI DEFTERİ  ·  35MM", W / 2, 118);

    ctx.fillStyle = "#18181B";
    ctx.font = 'italic 700 78px Georgia, serif';
    ctx.fillText(displayTitle, W / 2, 204);

    ctx.fillStyle = "#57534E";
    ctx.font = '400 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(
      `${formatTurkishDateTime(capsule.reveal_at)}  —  ${capsule.created_by}`,
      W / 2,
      258
    );

    // Thin ink divider line
    ctx.strokeStyle = "rgba(24, 24, 27, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 294);
    ctx.lineTo(W - 220, 294);
    ctx.stroke();
    ctx.restore();

    const slotsByCount: Record<
      number,
      { cx: number; cy: number; w: number; h: number; rot: number }[]
    > = {
      1: [{ cx: W / 2, cy: 990, w: 780, h: 960, rot: -0.025 }],
      2: [
        { cx: W / 2 - 46, cy: 675, w: 610, h: 560, rot: -0.036 },
        { cx: W / 2 + 46, cy: 1295, w: 610, h: 560, rot: 0.032 },
      ],
      3: [
        { cx: 320, cy: 675, w: 430, h: 515, rot: -0.04 },
        { cx: 760, cy: 705, w: 430, h: 515, rot: 0.035 },
        { cx: W / 2, cy: 1300, w: 500, h: 540, rot: -0.018 },
      ],
      4: [
        { cx: 315, cy: 680, w: 430, h: 525, rot: -0.035 },
        { cx: 765, cy: 705, w: 430, h: 525, rot: 0.03 },
        { cx: 320, cy: 1295, w: 430, h: 525, rot: 0.025 },
        { cx: 760, cy: 1315, w: 430, h: 525, rot: -0.032 },
      ],
      5: [
        { cx: 320, cy: 565, w: 396, h: 410, rot: -0.032 },
        { cx: 760, cy: 585, w: 396, h: 410, rot: 0.028 },
        { cx: 324, cy: 1010, w: 396, h: 410, rot: 0.024 },
        { cx: 756, cy: 1030, w: 396, h: 410, rot: -0.028 },
        { cx: W / 2, cy: 1455, w: 440, h: 410, rot: -0.015 },
      ],
      6: [
        { cx: 320, cy: 565, w: 396, h: 405, rot: -0.028 },
        { cx: 760, cy: 580, w: 396, h: 405, rot: 0.026 },
        { cx: 324, cy: 1005, w: 396, h: 405, rot: 0.022 },
        { cx: 756, cy: 1020, w: 396, h: 405, rot: -0.026 },
        { cx: 320, cy: 1445, w: 396, h: 405, rot: -0.022 },
        { cx: 760, cy: 1460, w: 396, h: 405, rot: 0.024 },
      ],
    };

    const slots = slotsByCount[count] ?? slotsByCount[6];
    validItems.forEach((item, idx) => {
      if (slots[idx]) drawPolaroidCard(ctx, item, slots[idx], idx);
    });

    // Stamp footer on cream paper
    ctx.save();
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.roundRect(220, 1715, W - 440, 74, 37);
    ctx.fill();
    ctx.fillStyle = "#F5F5F4";
    ctx.font = '600 22px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `${totalPhotos} POZ  ·  ${participantCount} KATILIMCI`,
      W / 2,
      1752
    );
    ctx.fillStyle = "#78716C";
    ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
    ctx.fillText("KAPSÜL", W / 2, 1835);
    ctx.restore();
  }

  // ==================================================================
  // TEMPLATE 2: DARKROOM 35MM NEGATIVE FILM STRIP (PURE BLACK + AMBER)
  // ==================================================================
  if (template === "filmstrip") {
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, W, H);

    // Authentic 35mm sprocket rails on both sides
    ctx.save();
    ctx.fillStyle = "#141416";
    ctx.fillRect(0, 0, 76, H);
    ctx.fillRect(W - 76, 0, 76, H);

    ctx.fillStyle = "#050505";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5;
    for (let y = 34; y < H - 30; y += 68) {
      ctx.beginPath();
      ctx.roundRect(18, y, 40, 32, 7);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(W - 58, y, 40, 32, 7);
      ctx.fill();
      ctx.stroke();
    }

    // Vertical film stock edge markings
    ctx.fillStyle = "rgba(245, 158, 11, 0.72)";
    ctx.font = '700 16px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.fillText("KAPSUL 400TX  ·  SAFETY FILM  ·  35MM", 104, 92);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 58px "SF Mono", ui-monospace, monospace';
    ctx.fillText(displayTitle.toUpperCase(), 104, 166);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = '500 20px "SF Mono", ui-monospace, monospace';
    ctx.fillText(
      `DATE: ${formatTurkishDateTime(capsule.reveal_at).toUpperCase()}  //  ${totalPhotos} EXP`,
      104,
      206
    );

    // Amber hairline rule
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(104, 232);
    ctx.lineTo(W - 104, 232);
    ctx.stroke();
    ctx.restore();

    // Contact sheet frames
    const areaX = 104;
    const areaY = 276;
    const areaW = W - 208;
    const areaH = 1480;

    const cols = count <= 2 ? 1 : 2;
    const rows = Math.ceil(count / cols);
    const gapX = 24;
    const gapY = 52;
    const cellW = (areaW - gapX * (cols - 1)) / cols;
    const cellH = (areaH - gapY * (rows - 1)) / rows;

    validItems.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = areaX + col * (cellW + gapX);
      const y = areaY + row * (cellH + gapY);

      ctx.save();
      ctx.fillStyle = "#F59E0B";
      ctx.font = '700 18px "SF Mono", ui-monospace, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(`▶ ${24 + idx}A`, x, y - 10);

      ctx.fillStyle = "#D4D4D8";
      ctx.textAlign = "right";
      ctx.fillText(item.photo.guestName.toUpperCase(), x + cellW, y - 10);

      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 4);
      ctx.clip();
      drawCoverImage(ctx, item.img, x, y, cellW, cellH);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 4);
      ctx.stroke();
      ctx.restore();
    });

    // Bottom darkroom lab code
    ctx.save();
    ctx.fillStyle = "rgba(245, 158, 11, 0.85)";
    ctx.font = '700 20px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.fillText(`LAB PROCESSED · ${participantCount} GUESTS`, 104, 1842);
    ctx.textAlign = "right";
    ctx.fillStyle = "#71717A";
    ctx.fillText("KAPSÜL 35MM", W - 104, 1842);
    ctx.restore();
  }

  // ==================================================================
  // TEMPLATE 3: FULL-BLEED EDITORIAL MAGAZINE COVER (VOGUE POSTER)
  // ==================================================================
  if (template === "editorial" && count > 0) {
    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, W, H);

    const hero = validItems[0];
    const heroH = count === 1 ? H : 1260;

    // Edge-to-edge full-bleed cover photography
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, heroH);
    ctx.clip();
    drawCoverImage(ctx, hero.img, 0, 0, W, heroH);

    // Top masthead gradient for crisp magazine title legibility
    const topGrad = ctx.createLinearGradient(0, 0, 0, 380);
    topGrad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    topGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 380);

    // Bottom dramatic editorial fade into dark footer
    const bottomGrad = ctx.createLinearGradient(0, heroH - 420, 0, heroH);
    bottomGrad.addColorStop(0, "rgba(9, 9, 11, 0)");
    bottomGrad.addColorStop(0.7, "rgba(9, 9, 11, 0.65)");
    bottomGrad.addColorStop(1, "rgba(9, 9, 11, 1)");
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, heroH - 420, W, 420);
    ctx.restore();

    // Magazine Masthead ("KAPSÜL" giant serif + Issue metadata)
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.fillText("SAYI 01  ·  ÖZEL BASKI", 56, 86);
    ctx.textAlign = "right";
    ctx.fillText(
      formatTurkishDateTime(capsule.reveal_at).toUpperCase(),
      W - 56,
      86
    );

    // Giant Vogue-style centered serif masthead
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 112px Georgia, serif';
    ctx.textAlign = "center";
    ctx.letterSpacing = "10px";
    ctx.fillText("KAPSÜL", W / 2, 210);
    ctx.letterSpacing = "0px";

    // Event headline overlaid dramatically at bottom of cover photo
    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = 'italic 700 76px Georgia, serif';
    ctx.fillText(displayTitle, 56, heroH - 92);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = '500 22px "SF Mono", ui-monospace, monospace';
    ctx.fillText(
      `KAPAK: ${hero.photo.guestName.toUpperCase()}  ·  ${totalPhotos} KARE  ·  ${participantCount} KATILIMCI`,
      56,
      heroH - 44
    );
    ctx.restore();

    // Supporting photos strip below cover (clean tight editorial gallery)
    const rest = validItems.slice(1);
    if (rest.length > 0) {
      const stripX = 56;
      const stripY = heroH + 22;
      const stripW = W - 112;
      const stripH = 520;
      const gap = 16;

      const cols = rest.length <= 3 ? rest.length : rest.length === 4 ? 2 : 3;
      const rows = Math.ceil(rest.length / cols);
      const cellW = (stripW - gap * (cols - 1)) / cols;
      const cellH = (stripH - gap * (rows - 1)) / rows;

      rest.forEach((item, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = stripX + col * (cellW + gap);
        const y = stripY + row * (cellH + gap);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 10);
        ctx.clip();
        drawCoverImage(ctx, item.img, x, y, cellW, cellH);
        ctx.restore();
      });
    }

    // Minimal magazine barcode-style footer
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(56, 1824);
    ctx.lineTo(W - 56, 1824);
    ctx.stroke();

    ctx.fillStyle = "#A1A1AA";
    ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.fillText(`HOST: ${capsule.created_by.toUpperCase()}`, 56, 1866);
    ctx.textAlign = "right";
    ctx.fillText("35MM DIGITAL ARCHIVE", W - 56, 1866);
    ctx.restore();
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Story görseli oluşturulamadı."));
    }, "image/png");
  });
}
