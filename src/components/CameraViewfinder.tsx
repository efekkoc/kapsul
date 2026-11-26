"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BellRing,
  CameraOff,
  Check,
  Clock,
  Lock,
  QrCode,
  RefreshCw,
  RotateCcw,
  Share2,
  SwitchCamera,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { CapsuleRecord, GuestIdentity } from "@/lib/types";
import { formatCountdownTurkish, formatTurkishDateTime } from "@/lib/time";
import {
  FILM_STOCKS,
  processVideoFrameToFilm,
  type FilmStockId,
  type ProcessedFilmPhoto,
} from "@/lib/film-processor";
import { playDisposableShutterSound } from "@/lib/camera-sound";
import { QrCodeCard } from "@/components/QrCodeCard";
import { useToast } from "@/components/Toast";

interface CameraViewfinderProps {
  capsule: CapsuleRecord;
  guest: GuestIdentity;
  shotsUsed: number;
  remainingMs: number;
  onShotRecorded: (newShotsUsed: number) => void;
  onRevealReached: () => void;
}

interface PendingShotPreview {
  processed: ProcessedFilmPhoto;
  previewUrl: string;
  filmStock: FilmStockId;
  filmLabel: string;
}

export function CameraViewfinder({
  capsule,
  guest,
  shotsUsed,
  remainingMs,
  onShotRecorded,
  onRevealReached,
}: CameraViewfinderProps) {
  const { showToast } = useToast();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessingFrame, setIsProcessingFrame] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [pendingShot, setPendingShot] = useState<PendingShotPreview | null>(
    null
  );
  const [flashKey, setFlashKey] = useState<number>(0);
  const [filmStock, setFilmStock] = useState<FilmStockId>("kodak_gold");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [dockedShot, setDockedShot] = useState<{
    id: number;
    shotNumber: number;
    thumbUrl: string;
  } | null>(null);
  const dockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track optimistic shot count so user can shoot continuously with 0ms wait
  const optimisticShotsRef = useRef(shotsUsed);
  useEffect(() => {
    if (shotsUsed > optimisticShotsRef.current) {
      optimisticShotsRef.current = shotsUsed;
    }
  }, [shotsUsed]);

  const activeFilmOption =
    FILM_STOCKS.find((f) => f.id === filmStock) ?? FILM_STOCKS[0];

  const shotsRemaining = Math.max(0, capsule.max_shots - shotsUsed);
  const isOutOfShots = shotsRemaining <= 0;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setCameraReady(false);
      setCameraError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Tarayıcın kamera erişimini desteklemiyor. Lütfen Safari veya Chrome üzerinden HTTPS ile aç."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Kamera izni reddedildi. Fotoğraf çekmek için tarayıcı ayarlarından kamera izni vermelisin."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setCameraError("Bu cihazda kullanılabilir bir kamera bulunamadı.");
        } else {
          setCameraError(
            "Kamera başlatılamadı. Başka bir uygulama kamerayı kullanıyor olabilir."
          );
        }
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (!isOutOfShots) {
      startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [facingMode, isOutOfShots, startCamera, stopCamera]);

  async function handleShareLink() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${capsule.title} — Kapsül`,
          text: `"${capsule.title}" kapsülüne katıl ve anı yakala!`,
          url,
        });
        return;
      } catch {
        // User cancelled native share
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Kapsül linki kopyalandı!", "success");
    } catch {
      showToast("Link kopyalanamadı.", "error");
    }
  }

  function handleToggleCamera() {
    if (isProcessingFrame || pendingShot || isOutOfShots) return;
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  }

  /**
   * Step 1: Capture frame locally (instant, ~120ms) and open approval sheet.
   * No shot quota is consumed if the user taps "Tekrar Çek"!
   */
  async function handleCapture() {
    if (
      isProcessingFrame ||
      pendingShot ||
      isOutOfShots ||
      !cameraReady ||
      !videoRef.current
    ) {
      return;
    }

    setIsProcessingFrame(true);
    setFlashKey((k) => k + 1);
    if (soundEnabled) {
      playDisposableShutterSound();
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // Ignore on unsupported browsers
      }
    }

    try {
      const processed = await processVideoFrameToFilm(videoRef.current, {
        mirror: facingMode === "user",
        filmStock,
      });

      const previewUrl = URL.createObjectURL(processed.blob);
      setPendingShot({
        processed,
        previewUrl,
        filmStock,
        filmLabel: activeFilmOption.label,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Fotoğraf işlenemedi.";
      showToast(message, "error");
    } finally {
      setIsProcessingFrame(false);
    }
  }

  function handleDiscardShot() {
    if (!pendingShot) return;
    URL.revokeObjectURL(pendingShot.previewUrl);
    setPendingShot(null);
  }

  /**
   * Step 2: Approve shot -> immediately close preview, fly Polaroid card to bottom-right
   * corner, decrement remaining shots with 0ms wait, and upload silently in background.
   */
  function handleApproveShot() {
    if (!pendingShot) return;

    const shotToUpload = pendingShot;
    setPendingShot(null);

    const nextOptimisticUsed = Math.min(
      capsule.max_shots,
      optimisticShotsRef.current + 1
    );
    optimisticShotsRef.current = nextOptimisticUsed;
    const nextRemaining = Math.max(0, capsule.max_shots - nextOptimisticUsed);

    // Immediately update UI & fly screenshot-style Polaroid thumbnail to bottom-right
    onShotRecorded(nextOptimisticUsed);

    if (dockTimerRef.current) {
      clearTimeout(dockTimerRef.current);
    }
    const dockId = Date.now();
    setDockedShot({
      id: dockId,
      shotNumber: nextOptimisticUsed,
      thumbUrl: shotToUpload.previewUrl,
    });
    dockTimerRef.current = setTimeout(() => {
      setDockedShot((current) => {
        if (current?.id === dockId) {
          URL.revokeObjectURL(current.thumbUrl);
          return null;
        }
        return current;
      });
    }, 2400);

    if (nextRemaining === 0) {
      showToast(
        "Son pozunu zarfa gönderdin! Film yıkanana kadar bekle.",
        "success",
        3400
      );
    } else {
      showToast(
        `Zarfa eklendi! Kalan hak: ${nextRemaining}/${capsule.max_shots}`,
        "success",
        2200
      );
    }

    // Background upload (never blocks the next shot!)
    setPendingUploads((n) => n + 1);
    (async () => {
      try {
        const urlRes = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: capsule.slug,
            guestId: guest.guestId,
            contentType: shotToUpload.processed.contentType,
            fileSize: shotToUpload.processed.blob.size,
            filmStock: shotToUpload.filmStock,
          }),
        });

        const urlPayload = await urlRes.json();
        if (!urlRes.ok) {
          if (urlRes.status === 403 && urlPayload.error?.includes("yıkandı")) {
            onRevealReached();
            return;
          }
          throw new Error(urlPayload.error || "Yükleme izni alınamadı.");
        }

        const storageRes = await fetch(urlPayload.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": shotToUpload.processed.contentType,
          },
          body: shotToUpload.processed.blob,
        });

        if (!storageRes.ok) {
          throw new Error("Fotoğraf depolamaya yüklenemedi.");
        }

        const saveRes = await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: capsule.slug,
            guestId: guest.guestId,
            guestName: guest.guestName,
            r2Key: urlPayload.r2Key,
          }),
        });

        const savePayload = await saveRes.json();
        if (!saveRes.ok) {
          if (saveRes.status === 403 && savePayload.error?.includes("yıkandı")) {
            onRevealReached();
            return;
          }
          throw new Error(savePayload.error || "Poz kaydedilemedi.");
        }

        if (typeof savePayload.shotsUsed === "number") {
          optimisticShotsRef.current = Math.max(
            optimisticShotsRef.current,
            savePayload.shotsUsed
          );
          onShotRecorded(optimisticShotsRef.current);
        }
      } catch (err) {
        // Revert optimistic shot count on failure so user doesn't lose a shot
        optimisticShotsRef.current = Math.max(0, optimisticShotsRef.current - 1);
        onShotRecorded(optimisticShotsRef.current);
        const message =
          err instanceof Error
            ? err.message
            : "Yükleme başarısız oldu, poz hakkın iade edildi.";
        showToast(message, "error", 3600);
      } finally {
        setPendingUploads((n) => Math.max(0, n - 1));
      }
    })();
  }

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#060607] select-none">
      {/* Full-screen live camera preview */}
      <div className="relative flex-1 overflow-hidden bg-black">
        {!isOutOfShots && (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            style={{ filter: activeFilmOption.previewCssFilter }}
            className={`h-full w-full object-cover transition-[opacity,filter] duration-300 ${
              cameraReady ? "opacity-100" : "opacity-0"
            } ${facingMode === "user" ? "-scale-x-100" : ""}`}
          />
        )}

        {/* Minimal Leica-style viewfinder corner brackets */}
        {!isOutOfShots && cameraReady && !pendingShot && (
          <div className="pointer-events-none absolute inset-6 sm:inset-10">
            <div className="absolute left-0 top-0 h-5 w-5 border-l border-t border-white/45" />
            <div className="absolute right-0 top-0 h-5 w-5 border-r border-t border-white/45" />
            <div className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/45" />
            <div className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/45" />
            <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2">
              <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/30" />
              <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/30" />
            </div>
          </div>
        )}

        {/* White shutter flash overlay */}
        {flashKey > 0 && (
          <div
            key={flashKey}
            className="animate-shutter-flash pointer-events-none absolute inset-0 z-30 bg-white"
          />
        )}

        {/* iOS screenshot-style docked Polaroid card flying into bottom-right corner */}
        {dockedShot && (
          <div
            key={dockedShot.id}
            className="animate-screenshot-dock pointer-events-none absolute bottom-5 right-4 z-30 w-[92px] rounded-[6px] bg-[#F7F5F0] p-1.5 pb-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] ring-1 ring-black/15"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-zinc-900">
              <img
                src={dockedShot.thumbUrl}
                alt="Zarfa eklenen poz"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between px-0.5">
              <span className="font-mono text-[9px] font-bold tracking-tight text-zinc-900">
                POZ #{String(dockedShot.shotNumber).padStart(2, "0")}
              </span>
              <Check className="h-2.5 w-2.5 text-zinc-900" />
            </div>
          </div>
        )}

        {/* Post-capture Approval Overlay (Tekrar Çek / Zarfa Gönder) */}
        {pendingShot && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/82 px-5 backdrop-blur-xl">
            <div className="w-full max-w-xs rounded-[8px] bg-[#F6F4EF] p-3 pb-5 text-zinc-900 shadow-[0_28px_90px_rgba(0,0,0,0.85)]">
              <div className="relative overflow-hidden rounded-[2px] bg-zinc-900">
                <img
                  src={pendingShot.previewUrl}
                  alt="Çekilen fotoğraf önizlemesi"
                  className="max-h-[52dvh] w-full object-contain"
                />
              </div>
              <div className="mt-3 flex items-center justify-between px-0.5">
                <span className="font-serif text-base italic text-zinc-900">
                  {guest.guestName}
                </span>
                <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                  {pendingShot.filmLabel}
                </span>
              </div>
            </div>

            <div className="mt-5 flex w-full max-w-xs items-center gap-3">
              <button
                type="button"
                onClick={handleDiscardShot}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition active:scale-95 hover:bg-white/[0.15]"
              >
                <RotateCcw className="h-4 w-4" />
                Tekrar Çek
              </button>
              <button
                type="button"
                onClick={handleApproveShot}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.2)] transition active:scale-95 hover:bg-zinc-200"
              >
                <Check className="h-4 w-4" />
                Zarfa Gönder
              </button>
            </div>
            <p className="mt-2.5 text-[11px] text-zinc-400">
              Tekrar çekersen poz hakkın eksilmez
            </p>
          </div>
        )}

        {/* Loading camera state */}
        {!isOutOfShots && !cameraReady && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#060607] px-6 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-white" />
            <p className="text-sm text-zinc-400">Vizör hazırlanıyor...</p>
          </div>
        )}

        {/* Camera permission / error state */}
        {!isOutOfShots && cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060607] px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/12 bg-white/[0.05]">
              <CameraOff className="h-6 w-6 text-zinc-200" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Kameraya Erişilemedi
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
              {cameraError}
            </p>
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition active:scale-95 hover:bg-zinc-200"
            >
              <RefreshCw className="h-4 w-4" />
              Tekrar Dene
            </button>
          </div>
        )}

        {/* Out of shots locked state */}
        {isOutOfShots && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060607] px-6 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl">
              <Lock className="h-7 w-7 text-white" />
            </div>
            <span className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 font-mono text-[11px] tracking-widest text-zinc-300">
              POZ HAKKIN DOLDU
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
              Filmin Kilitlendi
            </h2>
            <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-zinc-400">
              Tüm {capsule.max_shots} pozunu çektin! Fotoğraflar{" "}
              <span className="font-medium text-zinc-100">
                {formatTurkishDateTime(capsule.reveal_at)}
              </span>{" "}
              tarihinde hep birlikte yıkanacak.
            </p>
            <div className="mt-6 rounded-2xl border border-white/12 bg-white/[0.05] px-6 py-3.5 backdrop-blur-xl">
              <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                Yıkanmaya Kalan Süre
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white">
                {formatCountdownTurkish(remainingMs)}
              </div>
            </div>

            <a
              href={`/api/capsules/${encodeURIComponent(capsule.slug)}/reminder`}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.18)] transition active:scale-95 hover:bg-zinc-200"
            >
              <BellRing className="h-4 w-4" />
              Yıkanma Saatini Hatırlat
            </a>
            <p className="mt-2 text-[11px] text-zinc-500">
              Takvimine alarm ekler; film yıkanınca bildirim gelir
            </p>
          </div>
        )}

        {/* Top HUD overlay */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pb-8 pt-4"
          style={{
            paddingTop: "calc(env(safe-area-inset-top, 0px) + 14px)",
          }}
        >
          <div className="mx-auto flex max-w-md items-start justify-between gap-3">
            <div className="pointer-events-auto min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-white drop-shadow">
                {capsule.title}
              </h1>
              <div className="mt-1 flex items-center gap-1.5">
                <a
                  href={`/api/capsules/${encodeURIComponent(capsule.slug)}/reminder`}
                  title="Yıkanma saatini takvime hatırlatıcı olarak ekle"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 backdrop-blur-xl transition active:scale-95 hover:border-white/35"
                >
                  <Clock className="h-3 w-3 text-zinc-300" />
                  <span className="font-mono text-[11px] font-medium text-zinc-100">
                    Yıkanmaya: {formatCountdownTurkish(remainingMs)}
                  </span>
                  <BellRing className="h-3 w-3 text-zinc-400" />
                </a>

                {pendingUploads > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/55 px-2 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-xl">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                    Kaydediliyor
                  </span>
                )}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <div className="rounded-full border border-white/20 bg-black/55 px-3 py-1.5 font-mono text-xs font-semibold text-white backdrop-blur-xl">
                Poz: {shotsRemaining}/{capsule.max_shots}
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? "Sesi kapat" : "Sesi aç"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-xl transition active:scale-90 hover:border-white/35 hover:text-white"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                aria-label="QR kod ile davet et"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-xl transition active:scale-90 hover:border-white/35 hover:text-white"
              >
                <QrCode className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                aria-label="Kapsülü paylaş"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-xl transition active:scale-90 hover:border-white/35 hover:text-white"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* Bottom tactile analog camera controls */}
      <footer
        className="relative z-20 border-t border-white/10 bg-[#060607] px-6 pt-3.5"
        style={{
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)",
        }}
      >
        {/* 35mm Film Stock Selector Pill */}
        {!isOutOfShots && (
          <div className="mx-auto mb-4 flex max-w-xs items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
            {FILM_STOCKS.map((stock) => {
              const selected = stock.id === filmStock;
              return (
                <button
                  key={stock.id}
                  type="button"
                  onClick={() => setFilmStock(stock.id)}
                  className={`flex-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider transition ${
                    selected
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {stock.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="flex w-24 flex-col items-start">
            <span className="max-w-full truncate text-xs font-medium text-zinc-200">
              {guest.guestName}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              {activeFilmOption.shortLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCapture}
            disabled={
              isOutOfShots || isProcessingFrame || Boolean(pendingShot) || !cameraReady
            }
            aria-label={isOutOfShots ? "Poz hakkın doldu" : "Fotoğraf çek"}
            className={`group relative flex h-[78px] w-[78px] items-center justify-center rounded-full border-[3px] transition duration-150 ${
              isOutOfShots
                ? "cursor-not-allowed border-zinc-800 bg-zinc-950"
                : "border-white/90 bg-transparent active:scale-90 hover:border-white disabled:opacity-50"
            }`}
          >
            {isOutOfShots ? (
              <Lock className="h-6 w-6 text-zinc-600" />
            ) : isProcessingFrame ? (
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/25 border-t-white" />
            ) : (
              <span className="h-[62px] w-[62px] rounded-full bg-white shadow-[0_0_24px_rgba(255,255,255,0.2)] transition group-hover:scale-[0.97] group-active:scale-90" />
            )}
          </button>

          <div className="flex w-24 justify-end">
            <button
              type="button"
              onClick={handleToggleCamera}
              disabled={isOutOfShots || isProcessingFrame || Boolean(pendingShot)}
              aria-label="Kamerayı çevir"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
          </div>
        </div>
      </footer>

      {/* Quick Party QR Code Modal */}
      {showQrModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xs rounded-[28px] border border-white/15 bg-zinc-950/90 p-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Kapat"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="text-base font-semibold text-white">
              {capsule.title}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Masadaki arkadaşların kamerayla okutup hemen katılsın
            </p>

            <div className="mt-5">
              <QrCodeCard
                url={typeof window !== "undefined" ? window.location.href : ""}
                size={188}
                label={`${capsule.max_shots} POZ · UYGULAMASIZ KATILIM`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
