export type FilmStockId =
  | "natural"
  | "kodak_gold"
  | "portra_400"
  | "ilford_bw"
  | "cinestill_800t"
  | "warm_leak";

export interface FilmStockOption {
  id: FilmStockId;
  shortLabel: string;
  label: string;
  iso: string;
  tagline: string;
  previewCssFilter: string;
  /** GPU-composited live optical overlay (light leak, halation, pastel lift, etc.) */
  previewOverlayBg: string;
  previewOverlayBlend: "screen" | "soft-light" | "overlay" | "multiply";
  previewVignette: string;
  previewGrainOpacity: number;
}

export const FILM_STOCKS: FilmStockOption[] = [
  {
    id: "natural",
    shortLabel: "DOĞAL",
    label: "Doğal (Efektsiz)",
    iso: "RAW",
    tagline: "Filtresiz, doğal & net kamera görüntüsü",
    previewCssFilter: "none",
    previewOverlayBg: "transparent",
    previewOverlayBlend: "screen",
    previewVignette: "none",
    previewGrainOpacity: 0,
  },
  {
    id: "kodak_gold",
    shortLabel: "GOLD",
    label: "Kodak Gold 200",
    iso: "ISO 200",
    tagline: "Altın sıcak tonlar & nostaljik 35mm",
    previewCssFilter: "contrast(1.12) saturate(1.28) sepia(0.28) brightness(1.03)",
    previewOverlayBg:
      "radial-gradient(circle at 22% 18%, rgba(255,190,72,0.22) 0%, rgba(255,152,48,0.06) 45%, transparent 75%)",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 48%, rgba(28,14,4,0.52) 100%)",
    previewGrainOpacity: 0.08,
  },
  {
    id: "portra_400",
    shortLabel: "PORTRA",
    label: "Kodak Portra 400",
    iso: "ISO 400",
    tagline: "Pastel mat siyahlar & yumuşak cilt tonu",
    previewCssFilter: "contrast(0.88) brightness(1.1) saturate(0.82) sepia(0.16)",
    previewOverlayBg:
      "linear-gradient(180deg, rgba(255,234,214,0.18) 0%, rgba(242,226,216,0.12) 55%, rgba(220,210,200,0.16) 100%)",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 58%, rgba(20,16,12,0.28) 100%)",
    previewGrainOpacity: 0.055,
  },
  {
    id: "ilford_bw",
    shortLabel: "B&W",
    label: "Ilford HP5 Plus",
    iso: "ISO 400",
    tagline: "Yüksek kontrast gümüş siyah-beyaz",
    previewCssFilter: "grayscale(1) contrast(1.42) brightness(0.98)",
    previewOverlayBg:
      "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 0%, transparent 65%)",
    previewOverlayBlend: "soft-light",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,0.68) 100%)",
    previewGrainOpacity: 0.14,
  },
  {
    id: "cinestill_800t",
    shortLabel: "800T",
    label: "CineStill 800T",
    iso: "ISO 800",
    tagline: "Gece tungsten cyan & kırmızı halation",
    previewCssFilter:
      "contrast(1.22) saturate(1.34) hue-rotate(-16deg) brightness(0.96)",
    previewOverlayBg:
      "radial-gradient(circle at 84% 18%, rgba(255,58,36,0.32) 0%, transparent 48%), linear-gradient(160deg, rgba(0,196,220,0.22) 0%, rgba(10,36,68,0.18) 65%, rgba(255,60,40,0.14) 100%)",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 44%, rgba(2,12,24,0.64) 100%)",
    previewGrainOpacity: 0.11,
  },
  {
    id: "warm_leak",
    shortLabel: "SIZINTI",
    label: "35mm Işık Sızıntısı",
    iso: "ISO 200",
    tagline: "Gerçek film kapağı yanığı & turuncu sızıntı",
    previewCssFilter: "contrast(1.16) saturate(1.26) sepia(0.32)",
    previewOverlayBg:
      "linear-gradient(122deg, rgba(255,78,18,0.52) 0%, rgba(255,148,46,0.24) 28%, transparent 54%, rgba(255,46,56,0.32) 100%)",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 46%, rgba(24,8,4,0.56) 100%)",
    previewGrainOpacity: 0.1,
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

export type CameraAspectRatio = "4:3" | "1:1" | "9:16";

export interface CapturedExposureFrame {
  canvas: HTMLCanvasElement;
  previewUrl: string;
}

function applyExposureToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  exposureEv: number
) {
  if (Math.abs(exposureEv) < 0.05) return;
  const evFactor = Math.pow(2, exposureEv * 0.45);
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = clampByte(d[i] * evFactor);
    d[i + 1] = clampByte(d[i + 1] * evFactor);
    d[i + 2] = clampByte(d[i + 2] * evFactor);
  }
  ctx.putImageData(imgData, 0, 0);
}

function grabVideoFrameCanvas(
  video: HTMLVideoElement,
  options?: {
    mirror?: boolean;
    zoom?: number;
    exposureEv?: number;
    aspectRatio?: CameraAspectRatio;
  }
): HTMLCanvasElement {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Kamera görüntüsü henüz hazır değil.");
  }

  const ratioMode = options?.aspectRatio ?? "4:3";
  const targetRatio =
    ratioMode === "1:1"
      ? 1
      : ratioMode === "9:16"
        ? 9 / 16
        : sourceHeight > sourceWidth
          ? 3 / 4
          : 4 / 3;

  const srcRatio = sourceWidth / sourceHeight;
  let baseW = sourceWidth;
  let baseH = sourceHeight;
  if (srcRatio > targetRatio) {
    baseW = sourceHeight * targetRatio;
  } else {
    baseH = sourceWidth / targetRatio;
  }

  const zoom = Math.max(1, Math.min(4, options?.zoom ?? 1));
  const cropW = baseW / zoom;
  const cropH = baseH / zoom;
  const cropX = (sourceWidth - cropW) / 2;
  const cropY = (sourceHeight - cropH) / 2;

  const scale = Math.min(1, MAX_DIMENSION / Math.max(cropW, cropH));
  const width = Math.max(1, Math.round(cropW * scale));
  const height = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Görsel işleme motoru başlatılamadı.");
  }

  ctx.save();
  if (options?.mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, width, height);
  ctx.restore();

  const exposureEv = options?.exposureEv ?? 0;
  applyExposureToCanvas(ctx, width, height, exposureEv);

  return canvas;
}

/**
 * Captures the first half of a 35mm Double Exposure shot so it can be displayed
 * as a translucent viewfinder ghost while composing the second exposure.
 */
export async function captureRawExposureFrame(
  video: HTMLVideoElement,
  options?: {
    mirror?: boolean;
    zoom?: number;
    exposureEv?: number;
    aspectRatio?: CameraAspectRatio;
  }
): Promise<CapturedExposureFrame> {
  const canvas = grabVideoFrameCanvas(video, options);
  const blob = await canvasToBlob(canvas, "image/jpeg", 0.78);
  if (!blob) {
    throw new Error("İlk poz yakalanamadı.");
  }
  return {
    canvas,
    previewUrl: URL.createObjectURL(blob),
  };
}

/**
 * Captures the current video frame onto an off-screen HTML5 Canvas, optionally
 * blends a Double Exposure base frame, applies zoom crop, EV exposure, selected
 * 35mm analog film stock (Gold, Portra 400, Ilford B&W, CineStill 800T, Warm Leak),
 * subtle vignette, organic grain, and a retro glowing orange date stamp (DD.MM.YYYY).
 */
export async function processVideoFrameToFilm(
  video: HTMLVideoElement,
  options?: {
    mirror?: boolean;
    filmStock?: FilmStockId;
    zoom?: number;
    exposureEv?: number;
    aspectRatio?: CameraAspectRatio;
    showDateStamp?: boolean;
    firstExposureCanvas?: HTMLCanvasElement | null;
  }
): Promise<ProcessedFilmPhoto> {
  const filmStock: FilmStockId = options?.filmStock ?? "kodak_gold";
  const frameCanvas = grabVideoFrameCanvas(video, {
    mirror: options?.mirror,
    zoom: options?.zoom,
    exposureEv: options?.exposureEv,
    aspectRatio: options?.aspectRatio,
  });

  const width = frameCanvas.width;
  const height = frameCanvas.height;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Görsel işleme motoru başlatılamadı.");
  }

  // 1. Draw single shot OR authentic 35mm Double Exposure composite
  if (options?.firstExposureCanvas) {
    ctx.drawImage(options.firstExposureCanvas, 0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.drawImage(frameCanvas, 0, 0, width, height);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.34;
    ctx.drawImage(frameCanvas, 0, 0, width, height);
    ctx.restore();
  } else {
    ctx.drawImage(frameCanvas, 0, 0, width, height);
  }

  // 2. Apply selected 35mm film stock color grade + organic grain (skip for "natural" raw mode)
  if (filmStock !== "natural") {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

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
      if (normLum < 0.18) {
        mono *= 0.86;
      }
      mono = (mono - 122) * 1.38 + 128;
      const grain = nextNoise() * 17.5;
      const val = clampByte(mono + grain);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      continue;
    }

    if (filmStock === "portra_400") {
      // Kodak Portra 400: editorial lifted matte shadows, airy pastel skin tones, soft low contrast
      r = r * 1.05 + 16;
      g = g * 1.04 + 13;
      b = b * 0.99 + 14;

      const sat = 0.82;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;

      if (normLum < 0.35) {
        const lift = (0.35 - normLum) * 44;
        r += lift;
        g += lift * 0.97;
        b += lift * 0.93;
      } else if (normLum > 0.68) {
        const cream = (normLum - 0.68) * 24;
        r += cream;
        g += cream * 0.88;
        b += cream * 0.52;
      }

      const contrast = 0.9;
      r = (r - 128) * contrast + 136;
      g = (g - 128) * contrast + 134;
      b = (b - 128) * contrast + 132;

      const grain = nextNoise() * 6.5;
      data[i] = clampByte(r + grain);
      data[i + 1] = clampByte(g + grain * 0.95);
      data[i + 2] = clampByte(b + grain * 0.9);
      continue;
    }

    if (filmStock === "cinestill_800t") {
      // CineStill 800T: cool tungsten cyan-teal shadows & vivid red-orange highlight halation
      r = r * 0.9 + 2;
      g = g * 1.05 + 6;
      b = b * 1.24 + 16;

      if (normLum < 0.36) {
        const coolLift = (0.36 - normLum) * 42;
        r += coolLift * 0.25;
        g += coolLift * 1.05;
        b += coolLift * 1.45;
      } else if (normLum > 0.68) {
        const halation = (normLum - 0.68) * 86;
        r += halation * 1.5;
        g += halation * 0.38;
        b -= halation * 0.25;
      }

      const contrast = 1.18;
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;

      const grain = nextNoise() * 13.5;
      data[i] = clampByte(r + grain);
      data[i + 1] = clampByte(g + grain * 0.95);
      data[i + 2] = clampByte(b + grain * 1.08);
      continue;
    }

    // Kodak Gold 200 / Warm Leak rich golden 35mm base
    r = r * 1.14 + 14;
    g = g * 1.05 + 7;
    b = b * 0.82 + 4;

    if (normLum < 0.25) {
      const lift = (0.25 - normLum) * 28;
      r += lift * 1.1;
      g += lift * 0.95;
      b += lift * 0.78;
    } else if (normLum > 0.6) {
      const warmPush = (normLum - 0.6) * 32;
      r += warmPush * 1.2;
      g += warmPush * 0.72;
      b -= warmPush * 0.45;
    }

    const contrast = 1.1;
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

      const grain = nextNoise() * 10.5;
      data[i] = clampByte(r + grain);
      data[i + 1] = clampByte(g + grain * 0.92);
      data[i + 2] = clampByte(b + grain * 0.85);
    }

    ctx.putImageData(imageData, 0, 0);
  }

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

  // 4. Subtle radial vignette (skip for "natural" raw mode)
  if (filmStock !== "natural") {
    const centerX = width / 2;
    const centerY = height / 2;
    const innerRadius = Math.min(width, height) * 0.4;
    const outerRadius = Math.hypot(centerX, centerY) * 1.06;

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
        ? "rgba(4, 12, 22, 0.16)"
        : "rgba(18, 10, 4, 0.12)"
    );
    vignette.addColorStop(
      1,
      filmStock === "portra_400" ? "rgba(10, 8, 6, 0.36)" : "rgba(6, 6, 8, 0.54)"
    );

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  // 5. Retro glowing orange monospace date stamp (DD.MM.YYYY)
  if (options?.showDateStamp !== false) {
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
  }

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
