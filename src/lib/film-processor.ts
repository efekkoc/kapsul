export type FilmStockId =
  | "natural"
  | "kodak_gold"
  | "portra_400"
  | "ilford_bw"
  | "cinestill_800t"
  | "warm_leak";

export interface FilmGradeConfig {
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  brightness: number;
  grain: number;
}

export interface FilmStockOption {
  id: FilmStockId;
  shortLabel: string;
  label: string;
  iso: string;
  tagline: string;
  grade: FilmGradeConfig;
  previewCssFilter: string;
  /** GPU-composited live optical overlay (light leak, halation, pastel lift, etc.) */
  previewOverlayBg: string;
  previewOverlayBlend: "screen" | "soft-light" | "overlay" | "multiply";
  previewVignette: string;
  previewGrainOpacity: number;
}

function buildCssFilter(g: FilmGradeConfig): string {
  const parts: string[] = [];
  if (g.grayscale > 0) parts.push(`grayscale(${g.grayscale})`);
  if (g.contrast !== 1) parts.push(`contrast(${g.contrast})`);
  if (g.saturate !== 1) parts.push(`saturate(${g.saturate})`);
  if (g.sepia > 0) parts.push(`sepia(${g.sepia})`);
  if (g.brightness !== 1) parts.push(`brightness(${g.brightness})`);
  return parts.length > 0 ? parts.join(" ") : "none";
}

const NATURAL_GRADE: FilmGradeConfig = {
  contrast: 1,
  saturate: 1,
  sepia: 0,
  grayscale: 0,
  brightness: 1,
  grain: 0,
};

const GOLD_GRADE: FilmGradeConfig = {
  contrast: 1.1,
  saturate: 1.18,
  sepia: 0.24,
  grayscale: 0,
  brightness: 1.02,
  grain: 9,
};

const PORTRA_GRADE: FilmGradeConfig = {
  contrast: 0.9,
  saturate: 0.84,
  sepia: 0.12,
  grayscale: 0,
  brightness: 1.06,
  grain: 6,
};

const BW_GRADE: FilmGradeConfig = {
  contrast: 1.38,
  saturate: 1,
  sepia: 0,
  grayscale: 1,
  brightness: 1,
  grain: 15,
};

const CINE_GRADE: FilmGradeConfig = {
  contrast: 1.16,
  saturate: 1.12,
  sepia: 0,
  grayscale: 0,
  brightness: 0.98,
  grain: 12,
};

const LEAK_GRADE: FilmGradeConfig = {
  contrast: 1.12,
  saturate: 1.22,
  sepia: 0.26,
  grayscale: 0,
  brightness: 1,
  grain: 10,
};

export const FILM_STOCKS: FilmStockOption[] = [
  {
    id: "natural",
    shortLabel: "DOĞAL",
    label: "Doğal (Efektsiz)",
    iso: "RAW",
    tagline: "Filtresiz, doğal & net kamera görüntüsü",
    grade: NATURAL_GRADE,
    previewCssFilter: buildCssFilter(NATURAL_GRADE),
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
    grade: GOLD_GRADE,
    previewCssFilter: buildCssFilter(GOLD_GRADE),
    previewOverlayBg: "transparent",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 52%, rgba(28,14,4,0.45) 100%)",
    previewGrainOpacity: 0.08,
  },
  {
    id: "portra_400",
    shortLabel: "PORTRA",
    label: "Kodak Portra 400",
    iso: "ISO 400",
    tagline: "Pastel mat siyahlar & yumuşak cilt tonu",
    grade: PORTRA_GRADE,
    previewCssFilter: buildCssFilter(PORTRA_GRADE),
    previewOverlayBg: "transparent",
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
    grade: BW_GRADE,
    previewCssFilter: buildCssFilter(BW_GRADE),
    previewOverlayBg: "transparent",
    previewOverlayBlend: "soft-light",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 44%, rgba(0,0,0,0.62) 100%)",
    previewGrainOpacity: 0.14,
  },
  {
    id: "cinestill_800t",
    shortLabel: "800T",
    label: "CineStill 800T",
    iso: "ISO 800",
    tagline: "Gece tungsten cyan & kırmızı halation",
    grade: CINE_GRADE,
    previewCssFilter: buildCssFilter(CINE_GRADE),
    previewOverlayBg:
      "linear-gradient(160deg, rgba(0,175,220,0.22) 0%, rgba(12,48,86,0.18) 65%, rgba(255,62,36,0.16) 100%)",
    previewOverlayBlend: "screen",
    previewVignette:
      "radial-gradient(ellipse at center, transparent 44%, rgba(2,12,24,0.6) 100%)",
    previewGrainOpacity: 0.11,
  },
  {
    id: "warm_leak",
    shortLabel: "SIZINTI",
    label: "35mm Işık Sızıntısı",
    iso: "ISO 200",
    tagline: "Gerçek film kapağı yanığı & turuncu sızıntı",
    grade: LEAK_GRADE,
    previewCssFilter: buildCssFilter(LEAK_GRADE),
    previewOverlayBg:
      "linear-gradient(122deg, rgba(255,82,22,0.48) 0%, rgba(255,148,48,0.22) 30%, transparent 56%, rgba(255,46,56,0.3) 100%)",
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

  // 2. Apply selected 35mm film stock color grade using exact W3C Filter Effects math
  // matching `previewCssFilter` 1:1 (skip for "natural" raw mode)
  const stockOption =
    FILM_STOCKS.find((s) => s.id === filmStock) ?? FILM_STOCKS[0];
  if (filmStock !== "natural") {
    const { contrast, saturate, sepia, grayscale, brightness, grain: grainAmt } =
      stockOption.grade;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    let seed = (Date.now() & 0xffffffff) >>> 0;
    const nextNoise = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    const invSepia = 1 - sepia;
    const s00 = 0.393 + 0.607 * invSepia;
    const s01 = 0.769 - 0.769 * invSepia;
    const s02 = 0.189 - 0.189 * invSepia;
    const s10 = 0.349 - 0.349 * invSepia;
    const s11 = 0.686 + 0.314 * invSepia;
    const s12 = 0.168 - 0.168 * invSepia;
    const s20 = 0.272 - 0.272 * invSepia;
    const s21 = 0.534 - 0.534 * invSepia;
    const s22 = 0.131 + 0.869 * invSepia;

    const sat00 = 0.213 + 0.787 * saturate;
    const sat01 = 0.715 - 0.715 * saturate;
    const sat02 = 0.072 - 0.072 * saturate;
    const sat10 = 0.213 - 0.213 * saturate;
    const sat11 = 0.715 + 0.285 * saturate;
    const sat12 = 0.072 - 0.072 * saturate;
    const sat20 = 0.213 - 0.213 * saturate;
    const sat21 = 0.715 - 0.715 * saturate;
    const sat22 = 0.072 + 0.928 * saturate;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // 1) grayscale
      if (grayscale > 0) {
        const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = r + (gray - r) * grayscale;
        g = g + (gray - g) * grayscale;
        b = b + (gray - b) * grayscale;
      }

      // 2) contrast
      if (contrast !== 1) {
        r = (r - 127.5) * contrast + 127.5;
        g = (g - 127.5) * contrast + 127.5;
        b = (b - 127.5) * contrast + 127.5;
      }

      // 3) saturate
      if (saturate !== 1) {
        const nr = sat00 * r + sat01 * g + sat02 * b;
        const ng = sat10 * r + sat11 * g + sat12 * b;
        const nb = sat20 * r + sat21 * g + sat22 * b;
        r = nr;
        g = ng;
        b = nb;
      }

      // 4) sepia
      if (sepia > 0) {
        const nr = s00 * r + s01 * g + s02 * b;
        const ng = s10 * r + s11 * g + s12 * b;
        const nb = s20 * r + s21 * g + s22 * b;
        r = nr;
        g = ng;
        b = nb;
      }

      // 5) brightness
      if (brightness !== 1) {
        r *= brightness;
        g *= brightness;
        b *= brightness;
      }

      // 6) organic 35mm film grain
      const noise = nextNoise() * grainAmt;
      data[i] = clampByte(r + noise);
      data[i + 1] = clampByte(g + noise * 0.95);
      data[i + 2] = clampByte(b + noise * 0.9);
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // 3. Matching optical overlays for `cinestill_800t` and `warm_leak`
  if (filmStock === "cinestill_800t") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const cineGrad = ctx.createLinearGradient(0, 0, width * 0.36, height);
    cineGrad.addColorStop(0, "rgba(0, 175, 220, 0.22)");
    cineGrad.addColorStop(0.65, "rgba(12, 48, 86, 0.18)");
    cineGrad.addColorStop(1, "rgba(255, 62, 36, 0.16)");
    ctx.fillStyle = cineGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (filmStock === "warm_leak") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const leakGrad = ctx.createLinearGradient(0, 0, width * 0.85, height);
    leakGrad.addColorStop(0, "rgba(255, 82, 22, 0.48)");
    leakGrad.addColorStop(0.3, "rgba(255, 148, 48, 0.22)");
    leakGrad.addColorStop(0.56, "rgba(255, 148, 48, 0)");
    leakGrad.addColorStop(1, "rgba(255, 46, 56, 0.3)");
    ctx.fillStyle = leakGrad;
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
