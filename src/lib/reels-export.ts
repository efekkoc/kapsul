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

function pickReelMimeType(): { mime: string; ext: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Tarayıcın video oluşturmayı desteklemiyor.");
  }
  const candidates: { mime: string; ext: "mp4" | "webm" }[] = [
    { mime: "video/mp4;codecs=avc1", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9", ext: "webm" },
    { mime: "video/webm;codecs=vp8", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return { mime: "video/webm", ext: "webm" };
}

function drawKenBurnsCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  W: number,
  H: number,
  zoom: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = W / H;
  let sw = img.width;
  let sh = img.height;
  let sx = 0;
  let sy = 0;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  // Apply gentle zoom-in
  const zw = sw / zoom;
  const zh = sh / zoom;
  const zx = sx + (sw - zw) / 2;
  const zy = sy + (sh - zh) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, zx, zy, zw, zh, 0, 0, W, H);
}

/**
 * Generates a vertical 720×1280 (9:16) 35mm cinematic recap Reels video
 * directly in the browser using Canvas + MediaRecorder (~1.3s per photo +
 * film flash transitions + title intro/outro).
 */
export async function generateRecapReelsVideo(params: {
  capsule: CapsuleRecord;
  photos: RevealedPhoto[];
  onProgress?: (percent: number) => void;
}): Promise<{ blob: Blob; ext: "mp4" | "webm"; mimeType: string }> {
  const { capsule, photos, onProgress } = params;
  const imagePhotos = photos.filter((p) => p.mediaType !== "video").slice(0, 8);
  if (imagePhotos.length === 0) {
    throw new Error("Reels videosu için en az 1 fotoğraf gerekli.");
  }

  const { mime, ext } = pickReelMimeType();
  const W = 720;
  const H = 1280;

  // Preload images
  const loaded = (
    await Promise.all(
      imagePhotos.map(async (photo) => {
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
    )
  ).filter(
    (item): item is { photo: RevealedPhoto; img: HTMLImageElement } =>
      item !== null
  );

  if (loaded.length === 0) {
    throw new Error("Fotoğraflar yüklenemedi.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Video motoru başlatılamadı.");
  }

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported(mime) ? mime : undefined,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const outType = ext === "mp4" ? "video/mp4" : "video/webm";
      resolve(new Blob(chunks, { type: outType }));
    };
    recorder.onerror = () => reject(new Error("Video kaydı başarısız oldu."));
  });

  const introMs = 1300;
  const perPhotoMs = 1250;
  const outroMs = 1300;
  const totalMs = introMs + loaded.length * perPhotoMs + outroMs;

  recorder.start(200);
  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      onProgress?.(pct);

      if (elapsed >= totalMs) {
        recorder.stop();
        resolve();
        return;
      }

      // 1. Intro Title Card
      if (elapsed < introMs) {
        const t = elapsed / introMs;
        ctx.fillStyle = "#060607";
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 2.4);
        ctx.fillStyle = "#A1A1AA";
        ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
        ctx.textAlign = "center";
        ctx.fillText("35MM FİLM YIKANDI", W / 2, H / 2 - 58);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = '700 54px -apple-system, BlinkMacSystemFont, sans-serif';
        const titleText =
          capsule.title.length > 18
            ? `${capsule.title.slice(0, 17)}…`
            : capsule.title;
        ctx.fillText(titleText, W / 2, H / 2 + 8);

        ctx.fillStyle = "#71717A";
        ctx.font = '400 20px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(formatTurkishDateTime(capsule.reveal_at), W / 2, H / 2 + 56);
        ctx.restore();
      } else if (elapsed < introMs + loaded.length * perPhotoMs) {
        // 2. Photo Sequence with Ken Burns + Film Flash Cut
        const seqElapsed = elapsed - introMs;
        const idx = Math.min(
          loaded.length - 1,
          Math.floor(seqElapsed / perPhotoMs)
        );
        const localT = (seqElapsed - idx * perPhotoMs) / perPhotoMs;
        const item = loaded[idx];

        const zoom = 1.02 + localT * 0.08;
        drawKenBurnsCover(ctx, item.img, W, H, zoom);

        // Dark editorial bottom vignette + caption
        const grad = ctx.createLinearGradient(0, H - 300, 0, H);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0,0.82)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, H - 300, W, 300);

        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = '600 16px "SF Mono", ui-monospace, monospace';
        ctx.textAlign = "left";
        ctx.fillText(
          `EXP #${String(idx + 1).padStart(2, "0")} · ${item.photo.filmLabel || "35MM"}`,
          42,
          H - 118
        );

        ctx.fillStyle = "#FFFFFF";
        ctx.font = 'italic 600 32px Georgia, serif';
        ctx.fillText(
          item.photo.caption
            ? `"${item.photo.caption}"`
            : `${item.photo.guestName}'in objektifinden`,
          42,
          H - 72
        );

        // Brief 35mm white shutter flash on frame cut
        if (localT < 0.14) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - localT / 0.14) * 0.65})`;
          ctx.fillRect(0, 0, W, H);
        }
      } else {
        // 3. Outro Signature Card
        ctx.fillStyle = "#060607";
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = '700 42px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("Kapsül", W / 2, H / 2 - 12);

        ctx.fillStyle = "#A1A1AA";
        ctx.font = '600 18px "SF Mono", ui-monospace, monospace';
        ctx.fillText(
          `${capsule.title.toUpperCase()}  ·  35MM DİJİTAL`,
          W / 2,
          H / 2 + 34
        );
      }

      requestAnimationFrame(renderFrame);
    };

    requestAnimationFrame(renderFrame);
  });

  const blob = await recordingDone;
  return {
    blob,
    ext,
    mimeType: ext === "mp4" ? "video/mp4" : "video/webm",
  };
}
