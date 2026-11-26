export type FilmStockId =
  | "kodak_gold"
  | "ilford_bw"
  | "cinestill_800t"
  | "fisheye"
  | "warm_leak";

export interface FilmStockOption {
  id: FilmStockId;
  shortLabel: string;
  label: string;
  previewCssFilter: string;
}

export const FILM_STOCKS: FilmStockOption[] = [
  {
    id: "kodak_gold",
    shortLabel: "GOLD",
    label: "Kodak Gold 200",
    previewCssFilter: "contrast(1.04) saturate(1.08) sepia(0.14)",
  },
  {
    id: "ilford_bw",
    shortLabel: "B&W",
    label: "Ilford HP5",
    previewCssFilter: "grayscale(1) contrast(1.22) brightness(1.02)",
  },
  {
    id: "cinestill_800t",
    shortLabel: "800T",
    label: "CineStill 800T",
    previewCssFilter: "contrast(1.08) saturate(1.12) hue-rotate(-8deg)",
  },
  {
    id: "fisheye",
    shortLabel: "BALIK",
    label: "Balık Gözü 16mm",
    previewCssFilter: "contrast(1.1) saturate(1.14)",
  },
  {
    id: "warm_leak",
    shortLabel: "SIZINTI",
    label: "35mm Işık Sızıntısı",
    previewCssFilter: "contrast(1.05) saturate(1.15) sepia(0.2)",
  },
];

export interface ProcessedFilmPhoto {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
}

const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 450 * 1024;
const TARGET_MIN_QUALITY = 0.55;

function clampByte(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value | 0;
}

function formatRetroDateStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Applies real radial barrel distortion (16mm skate/party fisheye lens)
 * with soft dark circular optical border.
 */
function applyFisheyeBarrelDistortion(
  srcData: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(srcData.length);
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.min(cx, cy);
  const strength = 0.52;

  for (let y = 0; y < height; y++) {
    const dy = (y - cy) / maxR;
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) / maxR;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      const outIdx = (y * width + x) * 4;

      // Soft circular lens hood darkening near outer corners
      const factor = 1 / (1 + strength * r2);
      const sx = cx + dx * maxR * factor;
      const sy = cy + dy * maxR * factor;

      const ix = Math.round(sx);
      const iy = Math.round(sy);

      if (ix >= 0 && ix < width && iy >= 0 && iy < height) {
        const srcIdx = (iy * width + ix) * 4;
        // Circular optical hood falloff beyond radius ~0.92
        const edgeFade =
          r > 0.92 ? Math.max(0.08, 1 - (r - 0.92) * 2.2) : 1;
        dst[outIdx] = (srcData[srcIdx] * edgeFade) | 0;
        dst[outIdx + 1] = (srcData[srcIdx + 1] * edgeFade) | 0;
        dst[outIdx + 2] = (srcData[srcIdx + 2] * edgeFade) | 0;
        dst[outIdx + 3] = 255;
      } else {
        dst[outIdx] = 6;
        dst[outIdx + 1] = 6;
        dst[outIdx + 2] = 7;
        dst[outIdx + 3] = 255;
      }
    }
  }
  return dst;
}

/**
 * Captures the current video frame onto an off-screen HTML5 Canvas, applies
 * zoom crop, selected 35mm analog film stock (Gold, B&W, 800T, Fisheye, Warm Leak),
 * subtle vignette, organic grain, and a retro glowing orange monospace date stamp.
 */
export async function processVideoFrameToFilm(
  video: HTMLVideoElement,
  options?: { mirror?: boolean; filmStock?: FilmStockId; zoom?: number }
): Promise<ProcessedFilmPhoto> {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Kamera görüntüsü henüz hazır değil.");
  }

  const filmStock: FilmStockId = options?.filmStock ?? "kodak_gold";
  const zoom = Math.max(1, Math.min(3, options?.zoom ?? 1));

  // Center crop for digital zoom
  const cropW = sourceWidth / zoom;
  const cropH = sourceHeight / zoom;
  const cropX = (sourceWidth - cropW) / 2;
  const cropY = (sourceHeight - cropH) / 2;

  const maxDim = filmStock === "fisheye" ? 1200 : MAX_DIMENSION;
  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const width = Math.max(1, Math.round(cropW * scale));
  const height = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Görsel işleme motoru başlatılamadı.");
  }

  // 1. Draw zoomed camera frame
  ctx.save();
  if (options?.mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, width, height);
  ctx.restore();

  // 2. Apply selected 35mm film stock color grade + organic grain
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Apply real fisheye barrel warp before color grading
  if (filmStock === "fisheye") {
    const warped = applyFisheyeBarrelDistortion(data, width, height);
    data.set(warped);
  }

  let seed = (Date.now() & 0xffffffff) >>> 0;
  const nextNoise = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const normLum = lum / 255;

    if (filmStock === "ilford_bw") {
      let mono = 0.34 * r + 0.56 * g + 0.1 * b;
      if (normLum < 0.22) {
        mono += (0.22 - normLum) * 22;
      }
      mono = (mono - 124) * 1.24 + 128;
      const grain = nextNoise() * 14.5;
      const val = clampByte(mono + grain);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      continue;
    }

    if (filmStock === "cinestill_800t") {
      r = r * 0.96 + 4;
      g = g * 1.02 + 5;
      b = b * 1.14 + 10;

      if (normLum < 0.3) {
        const coolLift = (0.3 - normLum) * 28;
        r += coolLift * 0.45;
        g += coolLift * 0.9;
        b += coolLift * 1.25;
      } else if (normLum > 0.72) {
        const halation = (normLum - 0.72) * 58;
        r += halation * 1.35;
        g += halation * 0.45;
        b -= halation * 0.2;
      }

      const contrast = 1.1;
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;

      const grain = nextNoise() * 11.5;
      data[i] = clampByte(r + grain);
      data[i + 1] = clampByte(g + grain * 0.95);
      data[i + 2] = clampByte(b + grain * 1.05);
      continue;
    }

    // Kodak Gold / Fisheye / Warm Leak warm 35mm base
    r = r * 1.08 + 10;
    g = g * 1.03 + 5;
    b = b * 0.9 + 6;

    if (normLum < 0.25) {
      const lift = (0.25 - normLum) * 26;
      r += lift * 1.05;
      g += lift * 0.95;
      b += lift * 0.85;
    } else if (normLum > 0.65) {
      const warmPush = (normLum - 0.65) * 22;
      r += warmPush * 1.1;
      g += warmPush * 0.65;
      b -= warmPush * 0.35;
    }

    const contrast = filmStock === "fisheye" ? 1.1 : 1.06;
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

    const grain = nextNoise() * (filmStock === "fisheye" ? 11.5 : 9.5);
    data[i] = clampByte(r + grain);
    data[i + 1] = clampByte(g + grain * 0.92);
    data[i + 2] = clampByte(b + grain * 0.85);
  }

  ctx.putImageData(imageData, 0, 0);

  // 3. Warm analog light leak overlay for `warm_leak`
  if (filmStock === "warm_leak") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const leakLeft = ctx.createLinearGradient(0, 0, width * 0.42, height * 0.35);
    leakLeft.addColorStop(0, "rgba(255, 88, 28, 0.48)");
    leakLeft.addColorStop(0.45, "rgba(255, 148, 52, 0.22)");
    leakLeft.addColorStop(1, "rgba(255, 148, 52, 0)");
    ctx.fillStyle = leakLeft;
    ctx.fillRect(0, 0, width, height);

    const leakRight = ctx.createRadialGradient(
      width * 0.95,
      height * 0.8,
      10,
      width * 0.95,
      height * 0.8,
      width * 0.45
    );
    leakRight.addColorStop(0, "rgba(255, 58, 38, 0.38)");
    leakRight.addColorStop(1, "rgba(255, 58, 38, 0)");
    ctx.fillStyle = leakRight;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 4. Subtle radial vignette
  const centerX = width / 2;
  const centerY = height / 2;
  const innerRadius = Math.min(width, height) * (filmStock === "fisheye" ? 0.34 : 0.38);
  const outerRadius = Math.hypot(centerX, centerY) * 1.05;

  const vignette = ctx.createRadialGradient(
    centerX,
    centerY,
    innerRadius,
    centerX,
    centerY,
    outerRadius
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(
    0.68,
    filmStock === "cinestill_800t"
      ? "rgba(4, 12, 22, 0.18)"
      : "rgba(18, 10, 4, 0.14)"
  );
  vignette.addColorStop(1, filmStock === "fisheye" ? "rgba(0,0,0,0.78)" : "rgba(6, 6, 8, 0.58)");

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // 5. Retro glowing orange monospace date stamp (DD.MM.YYYY)
  const stampText = formatRetroDateStamp(new Date());
  const minSide = Math.min(width, height);
  const fontSize = Math.max(18, Math.round(minSide * 0.038));
  const marginX = Math.round(width * 0.045);
  const marginY = Math.round(height * 0.042);

  ctx.save();
  ctx.font = `700 ${fontSize}px "SF Mono", ui-monospace, "Courier New", monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";

  ctx.shadowColor = "rgba(255, 85, 0, 0.85)";
  ctx.shadowBlur = Math.round(fontSize * 0.42);
  ctx.fillStyle = "rgba(255, 118, 20, 0.94)";
  ctx.fillText(stampText, width - marginX, height - marginY);

  ctx.shadowBlur = Math.round(fontSize * 0.12);
  ctx.fillStyle = "#FF8B2E";
  ctx.fillText(stampText, width - marginX, height - marginY);
  ctx.restore();

  // 6. Client-side compression to WebP (with JPEG fallback) targeting ~300–450 KB
  let mimeType: "image/webp" | "image/jpeg" = "image/webp";
  let quality = 0.86;
  let blob = await canvasToBlob(canvas, mimeType, quality);

  if (!blob || blob.type !== "image/webp") {
    mimeType = "image/jpeg";
    blob = await canvasToBlob(canvas, mimeType, quality);
  }

  if (!blob) {
    throw new Error("Fotoğraf sıkıştırılamadı.");
  }

  while (blob.size > TARGET_MAX_BYTES && quality > TARGET_MIN_QUALITY) {
    quality = Math.max(TARGET_MIN_QUALITY, Number((quality - 0.08).toFixed(2)));
    const nextBlob = await canvasToBlob(canvas, mimeType, quality);
    if (!nextBlob) break;
    blob = nextBlob;
  }

  return {
    blob,
    contentType: mimeType,
    width,
    height,
  };
}
