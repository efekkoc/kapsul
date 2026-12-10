"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CameraOff,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  FlipHorizontal2,
  Grid3x3,
  Layers,
  Lock,
  QrCode,
  RefreshCw,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  SwitchCamera,
  Timer,
  Trash2,
  Tv,
  Users,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import type {
  CapsuleRecord,
  GuestIdentity,
  HostParticipantStat,
} from "@/lib/types";
import { formatCountdownTurkish, formatTurkishDateTime } from "@/lib/time";
import {
  captureRawExposureFrame,
  FILM_STOCKS,
  processVideoFrameToFilm,
  type CameraAspectRatio,
  type CapturedExposureFrame,
  type FilmStockId,
} from "@/lib/film-processor";
import { playDisposableShutterSound } from "@/lib/camera-sound";
import { QrCodeCard } from "@/components/QrCodeCard";
import { useToast } from "@/components/Toast";
import { downloadPrintableTableCard } from "@/lib/table-card-export";
import {
  enqueueOfflineShot,
  listOfflineShotsForSlug,
  removeOfflineShot,
} from "@/lib/offline-queue";
import {
  LanguageSwitchButton,
  useLanguage,
} from "@/components/LanguageProvider";
import { forgetCapsule } from "@/lib/guest";

interface CameraViewfinderProps {
  capsule: CapsuleRecord;
  guest: GuestIdentity;
  hostToken?: string | null;
  shotsUsed: number;
  totalPhotos?: number;
  participantCount?: number;
  participants?: HostParticipantStat[];
  remainingMs: number;
  onShotRecorded: (newShotsUsed: number) => void;
  onCapsuleUpdated?: (updatedCapsule: CapsuleRecord, serverNow: string) => void;
  onCapsuleDeleted?: () => void;
  onRevealReached: () => void;
}

interface PendingShotPreview {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg" | "video/mp4" | "video/webm";
  mediaType: "image" | "video";
  previewUrl: string;
  filmStock: string;
  filmLabel: string;
}

const ZOOM_PRESETS = [1, 2, 3] as const;
const MAX_ZOOM = 4;
const MAX_VIDEO_SECONDS = 8;

function pickSupportedVideoMime(): "video/mp4" | "video/webm" | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime.startsWith("video/mp4") ? "video/mp4" : "video/webm";
    }
  }
  return "video/webm";
}

export function CameraViewfinder({
  capsule,
  guest,
  hostToken,
  shotsUsed,
  totalPhotos = 0,
  participantCount = 0,
  participants = [],
  remainingMs,
  onShotRecorded,
  onCapsuleUpdated,
  onCapsuleDeleted,
  onRevealReached,
}: CameraViewfinderProps) {
  const { showToast } = useToast();
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const dialDragStartXRef = useRef<number | null>(null);
  const dialDragStartZoomRef = useRef<number>(1);
  const hwZoomSupportedRef = useRef<boolean>(false);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [isMirrored, setIsMirrored] = useState<boolean>(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState<boolean>(false);
  const [captureMode, setCaptureMode] = useState<"photo" | "video">("photo");
  const [zoom, setZoom] = useState<number>(1);
  const [isDraggingZoom, setIsDraggingZoom] = useState<boolean>(false);
  const [hwZoomActive, setHwZoomActive] = useState<boolean>(false);
  const [showZoomWheel, setShowZoomWheel] = useState<boolean>(false);
  const zoomWheelCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessingFrame, setIsProcessingFrame] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [offlineQueuedCount, setOfflineQueuedCount] = useState(0);
  const flushingQueueRef = useRef(false);
  const [pendingShot, setPendingShotPreview] = useState<PendingShotPreview | null>(
    null
  );
  const [flashKey, setFlashKey] = useState<number>(0);
  const [flashEnabled, setFlashEnabled] = useState<boolean>(false);
  const [selfieFlashActive, setSelfieFlashActive] = useState<boolean>(false);
  const [showHostModal, setShowHostModal] = useState<boolean>(false);
  const [hostActionLoading, setHostActionLoading] = useState<boolean>(false);
  const [confirmDeleteCapsule, setConfirmDeleteCapsule] = useState<boolean>(false);
  const [shakeCount, setShakeCount] = useState<number>(0);
  const [timerSeconds, setTimerSeconds] = useState<0 | 3 | 10>(0);
  const [timerCountdown, setTimerCountdown] = useState<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<CameraAspectRatio>("4:3");
  const [showDateStamp, setShowDateStamp] = useState<boolean>(true);
  const [exposureEv, setExposureEv] = useState<number>(0);
  const [showExposureSlider, setShowExposureSlider] = useState<boolean>(false);
  const exposureHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [doubleExposureMode, setDoubleExposureMode] = useState<boolean>(false);
  const [doubleExposureFirstShot, setDoubleExposureFirstShot] =
    useState<CapturedExposureFrame | null>(null);
  const [focusPoint, setFocusPoint] = useState<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [filmBannerKey, setFilmBannerKey] = useState<number>(0);
  const [showFilmBanner, setShowFilmBanner] = useState<boolean>(false);
  const filmBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [filmStock, setFilmStock] = useState<FilmStockId>("kodak_gold");
  const [pendingCaption, setPendingCaption] = useState<string>("");
  const [activePromptIndex, setActivePromptIndex] = useState<number>(0);
  const capsulePrompts = capsule.prompts ?? [];
  const activePrompt =
    capsulePrompts.length > 0 && activePromptIndex >= 0
      ? capsulePrompts[activePromptIndex % capsulePrompts.length]
      : null;
  const isDarkFrame = capsule.frame_theme === "dark";
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [notifyEmail, setNotifyEmail] = useState<string>("");
  const [notifySaving, setNotifySaving] = useState<boolean>(false);
  const [notifySaved, setNotifySaved] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [islandExpanded, setIslandExpanded] = useState<boolean>(false);
  const [isMobileBrowser, setIsMobileBrowser] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo(0, 0);
    const update = () => {
      const standalone =
        window.matchMedia?.("(display-mode: standalone)")?.matches ||
        Boolean((navigator as { standalone?: boolean }).standalone);
      setIsMobileBrowser(window.innerWidth < 640 && !standalone);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const [dockedShot, setDockedShot] = useState<{
    id: number;
    shotNumber: number;
    thumbUrl: string;
    mediaType: "image" | "video";
  } | null>(null);
  const dockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (exposureHideTimerRef.current) {
      clearTimeout(exposureHideTimerRef.current);
      exposureHideTimerRef.current = null;
    }
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user", withAudio: boolean) => {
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
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1920 },
              height: { ideal: 1440 },
              frameRate: { ideal: 60, min: 30 },
            },
            audio: withAudio,
          });
        } catch {
          // If microphone permission denied or 60fps unsupported, fall back cleanly
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1920 },
              height: { ideal: 1440 },
              frameRate: { ideal: 30 },
            },
            audio: false,
          });
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }

        const isMobileOrTablet =
          typeof window !== "undefined" &&
          (window.matchMedia("(pointer: coarse)").matches ||
            /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
        const videoTrack = stream.getVideoTracks()[0];
        const trackFacing = videoTrack?.getSettings?.()?.facingMode;
        setIsMirrored(
          mode === "user" || (!isMobileOrTablet && trackFacing !== "environment")
        );

        if (navigator.mediaDevices.enumerateDevices) {
          navigator.mediaDevices
            .enumerateDevices()
            .then((devices) => {
              const videoInputs = devices.filter((d) => d.kind === "videoinput");
              setHasMultipleCameras(isMobileOrTablet && videoInputs.length > 1);
            })
            .catch(() => {});
        }
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Kamera izni reddedildi. Çekim yapmak için tarayıcı ayarlarından kamera izni vermelisin."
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
      startCamera(facingMode, captureMode === "video");
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [facingMode, captureMode, isOutOfShots, startCamera, stopCamera]);

  // Apply hardware zoom ONLY if supported; never double-apply CSS/Canvas digital zoom on top
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) {
      hwZoomSupportedRef.current = false;
      setHwZoomActive(false);
      return;
    }
    try {
      const caps = track.getCapabilities?.() as
        | { zoom?: { min: number; max: number } }
        | undefined;
      if (caps?.zoom && caps.zoom.max > caps.zoom.min) {
        const clamped = Math.min(caps.zoom.max, Math.max(caps.zoom.min, zoom));
        track
          .applyConstraints({
            advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
          })
          .then(() => {
            hwZoomSupportedRef.current = true;
            setHwZoomActive(true);
          })
          .catch(() => {
            hwZoomSupportedRef.current = false;
            setHwZoomActive(false);
          });
      } else {
        hwZoomSupportedRef.current = false;
        setHwZoomActive(false);
      }
    } catch {
      hwZoomSupportedRef.current = false;
      setHwZoomActive(false);
    }
  }, [zoom, cameraReady]);

  function clampZoom(val: number): number {
    return Math.max(1, Math.min(MAX_ZOOM, Number(val.toFixed(1))));
  }

  function handlePinchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
    }
  }

  function handlePinchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartDistRef.current;
      setZoom(clampZoom(pinchStartZoomRef.current * ratio));
    }
  }

  function handlePinchEnd() {
    pinchStartDistRef.current = null;
  }

  // Apply rear LED torch when flash is toggled on rear camera
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || facingMode !== "environment") return;
    try {
      const caps = track.getCapabilities?.() as { torch?: boolean } | undefined;
      if (caps?.torch) {
        track
          .applyConstraints({
            advanced: [{ torch: flashEnabled } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      }
    } catch {
      // Torch not supported on this device
    }
  }, [flashEnabled, facingMode, cameraReady]);

  async function handleHostAction(action: "reveal_now" | "extend_2h") {
    if (!hostToken || hostActionLoading) return;
    setHostActionLoading(true);
    try {
      const res = await fetch(
        `/api/capsules/${encodeURIComponent(capsule.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hostToken, action }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "İşlem gerçekleştirilemedi.", "error");
        return;
      }
      setShowHostModal(false);
      if (data.capsule && data.serverNow) {
        onCapsuleUpdated?.(data.capsule as CapsuleRecord, data.serverNow);
      }
      if (action === "reveal_now") {
        showToast("Film şimdi yıkanıyor!", "success");
        onRevealReached();
      } else {
        showToast("Yıkanma süresi +2 saat uzatıldı!", "success");
      }
    } catch {
      showToast("Bağlantı hatası.", "error");
    } finally {
      setHostActionLoading(false);
    }
  }

  async function handleHostDeleteCapsule() {
    if (!hostToken || hostActionLoading) return;
    setHostActionLoading(true);
    try {
      const res = await fetch(
        `/api/capsules/${encodeURIComponent(capsule.slug)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hostToken }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Kapsül silinemedi.", "error");
        return;
      }
      forgetCapsule(capsule.slug);
      setShowHostModal(false);
      setConfirmDeleteCapsule(false);
      showToast("Kapsül ve tüm fotoğraflar kalıcı olarak silindi.", "success");
      onCapsuleDeleted?.();
    } catch {
      showToast("Bağlantı hatası.", "error");
    } finally {
      setHostActionLoading(false);
    }
  }

  function cancelSelfTimer() {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setTimerCountdown(null);
  }

  function handleSelectFilmStock(stockId: FilmStockId) {
    setFilmStock(stockId);
    setFilmBannerKey((k) => k + 1);
    setShowFilmBanner(true);
    if (filmBannerTimerRef.current) {
      clearTimeout(filmBannerTimerRef.current);
    }
    filmBannerTimerRef.current = setTimeout(() => {
      setShowFilmBanner(false);
    }, 1500);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  function scheduleExposureHide() {
    if (exposureHideTimerRef.current) {
      clearTimeout(exposureHideTimerRef.current);
    }
    exposureHideTimerRef.current = setTimeout(() => {
      setShowExposureSlider(false);
    }, 3400);
  }

  function clearDoubleExposureBase() {
    setDoubleExposureFirstShot((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  }

  function handleViewfinderTap(e: React.MouseEvent<HTMLDivElement>) {
    if (isOutOfShots || !cameraReady || pendingShot || showHostModal || showQrModal) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && (target.closest("button") || target.closest("input"))) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setFocusPoint({ id: Date.now(), x, y });
    setShowExposureSlider(true);
    scheduleExposureHide();

    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = setTimeout(() => {
      setFocusPoint(null);
    }, 950);

    // Attempt hardware tap-to-focus if supported by device camera track
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (track) {
      try {
        const nx = Math.max(0, Math.min(1, x / rect.width));
        const ny = Math.max(0, Math.min(1, y / rect.height));
        track
          .applyConstraints({
            advanced: [
              {
                pointsOfInterest: [{ x: nx, y: ny }],
                focusMode: "continuous",
              } as MediaTrackConstraintSet,
            ],
          })
          .catch(() => {});
      } catch {
        // Not supported on this browser/camera
      }
    }
  }

  function scheduleZoomWheelClose() {
    if (zoomWheelCloseTimerRef.current) {
      clearTimeout(zoomWheelCloseTimerRef.current);
    }
    zoomWheelCloseTimerRef.current = setTimeout(() => {
      setShowZoomWheel(false);
    }, 2600);
  }

  function handleOpenZoomWheel() {
    setShowZoomWheel(true);
    scheduleZoomWheelClose();
  }

  function handleZoomDialPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dialDragStartXRef.current = e.clientX;
    dialDragStartZoomRef.current = zoom;
    setIsDraggingZoom(true);
    setShowZoomWheel(true);
    if (zoomWheelCloseTimerRef.current) {
      clearTimeout(zoomWheelCloseTimerRef.current);
    }
  }

  function handleZoomDialPointerMove(e: React.PointerEvent) {
    if (dialDragStartXRef.current === null) return;
    // Exact 1:1 tracking with the 80px-per-1.0x tick ruler (8px per 0.1x tick)
    const deltaX = dialDragStartXRef.current - e.clientX;
    const next = clampZoom(dialDragStartZoomRef.current + deltaX / 80);
    setZoom(next);
  }

  function handleZoomDialPointerUp(e: React.PointerEvent) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dialDragStartXRef.current = null;
    setIsDraggingZoom(false);
    scheduleZoomWheelClose();
  }

  async function handleDownloadReminder() {
    if (pendingUploads > 0) {
      showToast("Son poz kaydediliyor, 1 saniye bekle...", "info", 1800);
      return;
    }
    try {
      const res = await fetch(
        `/api/capsules/${encodeURIComponent(capsule.slug)}/reminder`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("Hatırlatıcı indirilemedi.");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `kapsul-${capsule.slug}.ics`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    } catch {
      showToast("Hatırlatıcı oluşturulamadı.", "error");
    }
  }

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
    if (isProcessingFrame || isRecording || pendingShot || isOutOfShots) return;
    setZoom(1);
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  }

  function stopVideoRecording() {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordSeconds(0);
  }

  function startVideoRecording() {
    const stream = streamRef.current;
    if (!stream || isRecording || pendingShot || isOutOfShots) return;

    const mimeType = pickSupportedVideoMime();
    if (!mimeType) {
      showToast("Tarayıcın video kaydını desteklemiyor.", "error");
      return;
    }

    try {
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
        videoBitsPerSecond: 2_200_000,
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime: "video/mp4" | "video/webm" =
          recorder.mimeType?.startsWith("video/mp4")
            ? "video/mp4"
            : "video/webm";
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        recordedChunksRef.current = [];
        if (blob.size < 1000) {
          showToast("Video çok kısa oldu, tekrar dene.", "error");
          return;
        }
        const previewUrl = URL.createObjectURL(blob);
        const capturedShot: PendingShotPreview = {
          blob,
          contentType: finalMime,
          mediaType: "video",
          previewUrl,
          filmStock: "super8_video",
          filmLabel: "SUPER 8 · VİDEO",
        };
        if (capsule.blind_mode) {
          commitShotRef.current(capturedShot, activePrompt ?? undefined);
        } else {
          setPendingCaption(activePrompt ?? "");
          setPendingShotPreview(capturedShot);
        }
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordSeconds(0);

      let elapsed = 0;
      recordTimerRef.current = setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (elapsed >= MAX_VIDEO_SECONDS) {
          stopVideoRecording();
        }
      }, 1000);
    } catch {
      showToast("Video kaydı başlatılamadı.", "error");
    }
  }

  async function executePhotoCapture() {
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

    // Front-camera night selfie flash: illuminate screen briefly before grabbing frame
    if (flashEnabled && facingMode === "user") {
      setSelfieFlashActive(true);
      await new Promise((r) => setTimeout(r, 240));
    }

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
      // Double Exposure Step 1: capture translucent base shot instead of committing yet
      if (doubleExposureMode && !doubleExposureFirstShot) {
        const firstFrame = await captureRawExposureFrame(videoRef.current, {
          mirror: isMirrored,
          zoom: hwZoomSupportedRef.current ? 1 : zoom,
          exposureEv,
          aspectRatio,
        });
        setDoubleExposureFirstShot(firstFrame);
        showToast("1/2 poz yakalandı! Üstüne 2. pozu çek.", "info", 2400);
        return;
      }

      const processed = await processVideoFrameToFilm(videoRef.current, {
        mirror: isMirrored,
        filmStock,
        // If native hardware zoom is active on the camera track, don't double-crop digitally
        zoom: hwZoomSupportedRef.current ? 1 : zoom,
        exposureEv,
        aspectRatio,
        showDateStamp,
        firstExposureCanvas: doubleExposureFirstShot?.canvas ?? null,
      });

      const wasDouble = Boolean(doubleExposureFirstShot);
      clearDoubleExposureBase();

      const previewUrl = URL.createObjectURL(processed.blob);
      const capturedShot: PendingShotPreview = {
        blob: processed.blob,
        contentType: processed.contentType,
        mediaType: "image",
        previewUrl,
        filmStock,
        filmLabel: wasDouble
          ? `${activeFilmOption.label} · 2X`
          : activeFilmOption.label,
      };
      if (capsule.blind_mode) {
        commitShot(capturedShot, activePrompt ?? undefined);
      } else {
        setPendingCaption(activePrompt ?? "");
        setPendingShotPreview(capturedShot);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Fotoğraf işlenemedi.";
      showToast(message, "error");
    } finally {
      setSelfieFlashActive(false);
      setIsProcessingFrame(false);
    }
  }

  async function handleShutterPress() {
    if (captureMode === "video") {
      if (isRecording) {
        stopVideoRecording();
      } else {
        startVideoRecording();
      }
      return;
    }

    // If countdown is already running, tapping shutter cancels it
    if (timerCountdown !== null) {
      cancelSelfTimer();
      showToast("Zamanlayıcı iptal edildi.", "info", 1400);
      return;
    }

    if (
      isProcessingFrame ||
      pendingShot ||
      isOutOfShots ||
      !cameraReady ||
      !videoRef.current
    ) {
      return;
    }

    if (timerSeconds > 0) {
      let left: number = timerSeconds;
      setTimerCountdown(left);
      timerIntervalRef.current = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          cancelSelfTimer();
          void executePhotoCapture();
        } else {
          setTimerCountdown(left);
        }
      }, 1000);
      return;
    }

    await executePhotoCapture();
  }

  const shutterPressRef = useRef<() => void>(() => {});
  shutterPressRef.current = () => {
    void handleShutterPress();
  };

  useEffect(() => {
    function handleHardwareShutterKey(e: KeyboardEvent) {
      if (showHostModal || showQrModal || pendingShot || isOutOfShots) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const isShutterKey =
        e.key === "AudioVolumeUp" ||
        e.key === "AudioVolumeDown" ||
        e.code === "Space" ||
        e.key === " ";
      if (isShutterKey && !e.repeat) {
        e.preventDefault();
        shutterPressRef.current();
      }
    }

    window.addEventListener("keydown", handleHardwareShutterKey);
    return () => {
      window.removeEventListener("keydown", handleHardwareShutterKey);
    };
  }, [showHostModal, showQrModal, pendingShot, isOutOfShots]);

  function handleDiscardShot() {
    if (!pendingShot) return;
    URL.revokeObjectURL(pendingShot.previewUrl);
    setPendingShotPreview(null);
  }

  const uploadShotPayload = useCallback(
    async (payload: {
      blob: Blob;
      contentType: "image/webp" | "image/jpeg" | "video/mp4" | "video/webm";
      filmStock: string;
      guestId: string;
      guestName: string;
      caption?: string;
    }) => {
      const urlRes = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: capsule.slug,
          guestId: payload.guestId,
          contentType: payload.contentType,
          fileSize: payload.blob.size,
          filmStock: payload.filmStock,
        }),
      });

      const urlPayload = await urlRes.json();
      if (!urlRes.ok) {
        if (urlRes.status === 403 && urlPayload.error?.includes("yıkandı")) {
          onRevealReached();
          return { revealed: true as const };
        }
        throw new Error(urlPayload.error || "Yükleme izni alınamadı.");
      }

      const storageRes = await fetch(urlPayload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": payload.contentType },
        body: payload.blob,
      });

      if (!storageRes.ok) {
        throw new Error("Medya depolamaya yüklenemedi.");
      }

      const saveRes = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: capsule.slug,
          guestId: payload.guestId,
          guestName: payload.guestName,
          r2Key: urlPayload.r2Key,
          ...(payload.caption?.trim()
            ? { caption: payload.caption.trim().slice(0, 80) }
            : {}),
        }),
      });

      const savePayload = await saveRes.json();
      if (!saveRes.ok) {
        if (saveRes.status === 403 && savePayload.error?.includes("yıkandı")) {
          onRevealReached();
          return { revealed: true as const };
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

      return { revealed: false as const };
    },
    [capsule.slug, onRevealReached, onShotRecorded]
  );

  const flushOfflineQueue = useCallback(async () => {
    if (flushingQueueRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const queued = await listOfflineShotsForSlug(capsule.slug);
    setOfflineQueuedCount(queued.length);
    if (queued.length === 0) return;

    flushingQueueRef.current = true;
    let uploaded = 0;
    try {
      for (const item of queued) {
        try {
          const result = await uploadShotPayload({
            blob: item.blob,
            contentType: item.contentType,
            filmStock: item.filmStock,
            guestId: item.guestId,
            guestName: item.guestName,
          });
          await removeOfflineShot(item.id);
          uploaded += 1;
          if (result.revealed) break;
        } catch (err) {
          // Stop flushing if still offline / network error; keep remaining items safe in IndexedDB
          if (err instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine)) {
            break;
          }
          // Server rejected permanently (e.g. shot limit) -> drop this item
          await removeOfflineShot(item.id);
        }
      }
      const remaining = await listOfflineShotsForSlug(capsule.slug);
      setOfflineQueuedCount(remaining.length);
      if (uploaded > 0) {
        showToast(
          isEn
            ? `${uploaded} offline shot(s) synced!`
            : `İnternet geldi: bekleyen ${uploaded} poz zarfa yüklendi!`,
          "success",
          2800
        );
      }
    } finally {
      flushingQueueRef.current = false;
    }
  }, [capsule.slug, isEn, showToast, uploadShotPayload]);

  useEffect(() => {
    void flushOfflineQueue();
    const onOnline = () => {
      void flushOfflineQueue();
    };
    window.addEventListener("online", onOnline);
    const interval = setInterval(() => {
      void flushOfflineQueue();
    }, 20000);
    return () => {
      window.removeEventListener("online", onOnline);
      clearInterval(interval);
    };
  }, [flushOfflineQueue]);

  const commitShotRef = useRef<
    (shotToUpload: PendingShotPreview, captionText?: string) => void
  >(() => {});

  function commitShot(shotToUpload: PendingShotPreview, captionText?: string) {
    const cleanCaption = captionText?.trim().slice(0, 80) || undefined;

    const nextOptimisticUsed = Math.min(
      capsule.max_shots,
      optimisticShotsRef.current + 1
    );
    optimisticShotsRef.current = nextOptimisticUsed;
    const nextRemaining = Math.max(0, capsule.max_shots - nextOptimisticUsed);

    onShotRecorded(nextOptimisticUsed);

    if (!capsule.blind_mode) {
      if (dockTimerRef.current) {
        clearTimeout(dockTimerRef.current);
      }
      const dockId = Date.now();
      setDockedShot({
        id: dockId,
        shotNumber: nextOptimisticUsed,
        thumbUrl: shotToUpload.previewUrl,
        mediaType: shotToUpload.mediaType,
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
    } else {
      URL.revokeObjectURL(shotToUpload.previewUrl);
    }

    if (nextRemaining === 0) {
      showToast(
        isEn
          ? "Final shot saved! Wait for the reveal."
          : "Son pozunu zarfa gönderdin! Film yıkanana kadar bekle.",
        "success",
        3400
      );
    } else {
      showToast(
        capsule.blind_mode
          ? isEn
            ? `Shot locked in envelope! (${nextRemaining}/${capsule.max_shots} left)`
            : `Kare zarfa kilitlendi! (${nextRemaining}/${capsule.max_shots} hak kaldı)`
          : isEn
            ? `Added to roll! Left: ${nextRemaining}/${capsule.max_shots}`
            : `Zarfa eklendi! Kalan hak: ${nextRemaining}/${capsule.max_shots}`,
        "success",
        2200
      );
    }

    setPendingUploads((n) => n + 1);
    (async () => {
      try {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          throw new TypeError("OFFLINE");
        }
        await uploadShotPayload({
          blob: shotToUpload.blob,
          contentType: shotToUpload.contentType,
          filmStock: shotToUpload.filmStock,
          guestId: guest.guestId,
          guestName: guest.guestName,
          caption: cleanCaption,
        });
      } catch (err) {
        const isNetworkError =
          err instanceof TypeError ||
          (typeof navigator !== "undefined" && !navigator.onLine);
        if (isNetworkError) {
          try {
            await enqueueOfflineShot({
              slug: capsule.slug,
              guestId: guest.guestId,
              guestName: guest.guestName,
              filmStock: shotToUpload.filmStock,
              contentType: shotToUpload.contentType,
              blob: shotToUpload.blob,
            });
            const queued = await listOfflineShotsForSlug(capsule.slug);
            setOfflineQueuedCount(queued.length);
            showToast(
              isEn
                ? "Offline — shot saved safely on device and will auto-upload."
                : "İnternet yok — poz cihazda güvenle sıraya alındı, bağlantı gelince otomatik yüklenecek.",
              "info",
              3600
            );
            return;
          } catch {
            // Fall through to refund if IndexedDB fails
          }
        }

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

  commitShotRef.current = commitShot;

  function handleApproveShot() {
    if (!pendingShot) return;
    const shotToUpload = pendingShot;
    const captionToSave = pendingCaption;
    setPendingShotPreview(null);
    setPendingCaption("");
    commitShot(shotToUpload, captionToSave);
  }

  return (
    <div className="relative flex h-dvh w-full max-w-[100vw] touch-manipulation flex-col overflow-hidden bg-[#060607] select-none">
      {/* Full-screen live camera preview with pinch-to-zoom & tap-to-focus */}
      <div
        className="relative flex-1 overflow-hidden bg-black"
        style={{ touchAction: "none" }}
        onClick={handleViewfinderTap}
        onTouchStart={handlePinchStart}
        onTouchMove={handlePinchMove}
        onTouchEnd={handlePinchEnd}
      >
        {!isOutOfShots && (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            style={{
              filter: `${
                captureMode === "photo"
                  ? activeFilmOption.previewCssFilter
                  : "contrast(1.12) saturate(1.18) sepia(0.18)"
              }${
                Math.abs(exposureEv) >= 0.05
                  ? ` brightness(${Math.pow(2, exposureEv * 0.45).toFixed(2)})`
                  : ""
              }`,
              transform: `translate3d(0, 0, 0) ${isMirrored ? "scaleX(-1) " : ""}scale(${hwZoomActive ? 1 : zoom})`,
              willChange: "transform, filter",
            }}
            className={`h-full w-full object-contain ${
              isDraggingZoom
                ? "transition-[opacity,filter] duration-150"
                : "transition-[opacity,filter,transform] duration-150 ease-out"
            } ${cameraReady ? "opacity-100" : "opacity-0"}`}
          />
        )}

        {/* Double Exposure translucent ghost overlay from 1st frame */}
        {!isOutOfShots &&
          cameraReady &&
          captureMode === "photo" &&
          doubleExposureFirstShot && (
            <>
              <img
                src={doubleExposureFirstShot.previewUrl}
                alt="Çift pozlama 1. kare hayalet önizleme"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain opacity-50 mix-blend-screen"
              />
              <div className="absolute left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-black/75 px-3.5 py-1.5 backdrop-blur-xl">
                <Layers className="h-3.5 w-3.5 text-white" />
                <span className="font-mono text-[11px] font-semibold text-white">
                  1/2 POZ HAZIR · 2. POZU ÇEK
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearDoubleExposureBase();
                    showToast("1. poz iptal edildi.", "info", 1400);
                  }}
                  aria-label="İlk pozu iptal et"
                  className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-zinc-200 hover:bg-white/25 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </>
          )}

        {/* Live Optical Film Stock Overlay (Halation, Pastel Lift, Golden Haze, Light Leak) */}
        {!isOutOfShots && cameraReady && captureMode === "photo" && (
          <>
            <div
              aria-hidden="true"
              style={{
                background: activeFilmOption.previewOverlayBg,
                mixBlendMode: activeFilmOption.previewOverlayBlend,
              }}
              className="pointer-events-none absolute inset-0 z-10 transition-all duration-200"
            />
            <div
              aria-hidden="true"
              style={{ background: activeFilmOption.previewVignette }}
              className="pointer-events-none absolute inset-0 z-10 transition-all duration-200"
            />
            <div
              aria-hidden="true"
              style={{ opacity: activeFilmOption.previewGrainOpacity }}
              className="bg-film-grain pointer-events-none absolute inset-0 z-10"
            />
          </>
        )}

        {/* Optional 3x3 Rule-of-Thirds Composition Grid */}
        {!isOutOfShots && cameraReady && !pendingShot && showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3"
          >
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/15" />
            ))}
          </div>
        )}

        {/* Tap-to-Focus Leica Reticle */}
        {focusPoint && (
          <div
            key={focusPoint.id}
            aria-hidden="true"
            style={{ left: focusPoint.x - 28, top: focusPoint.y - 28 }}
            className="pointer-events-none absolute z-20 h-14 w-14 animate-ping rounded-xl border border-white/85 [animation-duration:850ms] [animation-iteration-count:1]"
          >
            <div className="absolute inset-0 rounded-xl border border-white/90 shadow-[0_0_16px_rgba(255,255,255,0.45)]" />
          </div>
        )}

        {/* iPhone-style Sun EV Exposure Slider (-2.0 to +2.0) */}
        {!isOutOfShots && cameraReady && !pendingShot && showExposureSlider && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={() => {
              if (exposureHideTimerRef.current) {
                clearTimeout(exposureHideTimerRef.current);
              }
            }}
            onPointerUp={scheduleExposureHide}
            className="absolute right-3.5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-white/20 bg-black/70 px-2 py-3 backdrop-blur-2xl sm:right-6"
          >
            <Sun className="h-3.5 w-3.5 text-white" />
            <input
              type="range"
              min={-2}
              max={2}
              step={0.25}
              value={exposureEv}
              onChange={(e) => {
                setExposureEv(Number(e.target.value));
                scheduleExposureHide();
              }}
              aria-label="Pozlama parlaklığı (EV)"
              className="h-28 w-1.5 cursor-pointer appearance-none rounded-full bg-white/25 accent-white [writing-mode:vertical-lr] [direction:rtl]"
            />
            <button
              type="button"
              onClick={() => {
                setExposureEv(0);
                scheduleExposureHide();
              }}
              title="Pozlamayı sıfırla"
              className="font-mono text-[9px] font-semibold text-zinc-200 hover:text-white"
            >
              {exposureEv > 0 ? `+${exposureEv.toFixed(1)}` : exposureEv.toFixed(1)}
            </button>
          </div>
        )}

        {/* Live Film Stock Switch HUD Pill */}
        {showFilmBanner && captureMode === "photo" && !pendingShot && (
          <div
            key={filmBannerKey}
            className="pointer-events-none absolute left-1/2 top-28 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/20 bg-black/70 px-4 py-1.5 text-center backdrop-blur-xl"
          >
            <div className="flex items-center justify-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-white">
              <span>{activeFilmOption.label}</span>
              <span className="text-zinc-400">·</span>
              <span className="text-zinc-300">{activeFilmOption.iso}</span>
            </div>
            <div className="mt-0.5 text-[10px] text-zinc-400">
              {activeFilmOption.tagline}
            </div>
          </div>
        )}

        {/* Live Retro 35mm Orange Date Stamp Preview */}
        {!isOutOfShots &&
          cameraReady &&
          !pendingShot &&
          captureMode === "photo" &&
          showDateStamp && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-16 right-6 z-10 font-mono text-[11px] font-bold tracking-widest text-[#FF8B2E]/90 drop-shadow-[0_0_8px_rgba(255,95,0,0.85)] sm:right-10"
            >
              {new Date().toLocaleDateString("tr-TR")}
            </div>
          )}

        {/* Aspect Ratio Framing Guide (1:1 or 9:16) */}
        {!isOutOfShots &&
          cameraReady &&
          !pendingShot &&
          captureMode === "photo" &&
          aspectRatio !== "4:3" && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div
                className={`border border-white/45 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)] transition-all duration-200 ${
                  aspectRatio === "1:1"
                    ? "aspect-square w-[min(82vw,52dvh)] rounded-sm"
                    : "aspect-[9/16] h-[78%] rounded-sm"
                }`}
              />
            </div>
          )}

        {/* Recording indicator pill */}
        {isRecording && (
          <div className="pointer-events-none absolute left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-rose-500/40 bg-black/70 px-3.5 py-1.5 font-mono text-xs font-semibold text-white backdrop-blur-xl">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
            REC 00:{String(recordSeconds).padStart(2, "0")} / 00:0
            {MAX_VIDEO_SECONDS}
          </div>
        )}

        {/* Giant 3s / 10s Self-Timer Countdown Overlay */}
        {timerCountdown !== null && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/25">
            <span
              key={timerCountdown}
              className="font-mono text-[120px] font-bold leading-none text-white drop-shadow-[0_10px_40px_rgba(0,0,0,0.85)]"
            >
              {timerCountdown}
            </span>
            <span className="mt-2 rounded-full border border-white/20 bg-black/55 px-3 py-1 font-mono text-[11px] tracking-widest text-zinc-200 backdrop-blur-xl">
              İPTAL İÇİN DEKLANŞÖRE BAS
            </span>
          </div>
        )}

        {/* Minimal Leica-style viewfinder corner brackets */}
        {!isOutOfShots && cameraReady && !pendingShot && (
          <div className="pointer-events-none absolute inset-6 sm:inset-10">
            <div className="absolute left-0 top-0 h-5 w-5 border-l border-t border-white/45" />
            <div className="absolute right-0 top-0 h-5 w-5 border-r border-t border-white/45" />
            <div className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/45" />
            <div className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/45" />
          </div>
        )}

        {/* Apple Camera-style Expandable Arc Zoom Wheel */}
        {!isOutOfShots && cameraReady && !pendingShot && (
          <div className="absolute inset-x-0 bottom-3 z-20 flex flex-col items-center">
            {showZoomWheel ? (
              <div
                onPointerDown={handleZoomDialPointerDown}
                onPointerMove={handleZoomDialPointerMove}
                onPointerUp={handleZoomDialPointerUp}
                onPointerCancel={handleZoomDialPointerUp}
                style={{ touchAction: "none" }}
                className="relative flex h-[96px] w-[290px] cursor-ew-resize flex-col items-center justify-end overflow-hidden rounded-t-[150px] border border-b-0 border-white/15 bg-black/65 pb-2.5 backdrop-blur-2xl"
              >
                {/* Fixed top center indicator needle */}
                <div className="pointer-events-none absolute top-2 left-1/2 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />

                {/* Sliding fine tick ruler (exact 8px pitch = 80px per 1.0x) */}
                <div
                  className={`pointer-events-none mb-2 flex items-end gap-[7px] ${
                    isDraggingZoom ? "" : "transition-transform duration-150 ease-out"
                  }`}
                  style={{
                    transform: `translateX(${(2.5 - zoom) * 80}px)`,
                  }}
                >
                  {Array.from({ length: 31 }).map((_, idx) => {
                    const isMajor = idx % 10 === 0;
                    const isMid = idx % 5 === 0 && !isMajor;
                    return (
                      <span
                        key={idx}
                        className={`w-px rounded-full ${
                          isMajor
                            ? "h-4 bg-white/90"
                            : isMid
                              ? "h-3 bg-white/55"
                              : "h-2 bg-white/25"
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Live Zoom + 35mm Focal Length Readout */}
                <div className="pointer-events-none flex items-baseline gap-2">
                  <span className="font-mono text-sm font-bold text-white">
                    {zoom.toFixed(1)}x
                  </span>
                  <span className="font-mono text-[10px] tracking-widest text-zinc-400">
                    {Math.round(zoom * 24)}MM
                  </span>
                </div>
              </div>
            ) : (
              <div
                onPointerDown={handleZoomDialPointerDown}
                onPointerMove={handleZoomDialPointerMove}
                onPointerUp={handleZoomDialPointerUp}
                style={{ touchAction: "none" }}
                className="flex items-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-xl"
              >
                {ZOOM_PRESETS.map((step) => {
                  const isSelected = Math.abs(zoom - step) < 0.25;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isSelected) {
                          handleOpenZoomWheel();
                        } else {
                          setZoom(step);
                          handleOpenZoomWheel();
                        }
                      }}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                        isSelected
                          ? "bg-white text-zinc-950"
                          : "text-zinc-300 hover:text-white"
                      }`}
                    >
                      {isSelected
                        ? `${zoom.toFixed(1).replace(/\.0$/, "")}x`
                        : `${step}x`}
                    </button>
                  );
                })}
                {ZOOM_PRESETS.every((s) => Math.abs(zoom - s) >= 0.25) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenZoomWheel();
                    }}
                    className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-950"
                  >
                    {zoom.toFixed(1)}x
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Front-camera warm screen selfie flash */}
        {selfieFlashActive && (
          <div className="pointer-events-none fixed inset-0 z-50 bg-[#FFF9EB]" />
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
            className="animate-screenshot-dock pointer-events-none absolute bottom-16 right-4 z-30 w-[90px] rounded-[6px] bg-[#F7F5F0] p-1.5 pb-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] ring-1 ring-black/15"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-zinc-900">
              {dockedShot.mediaType === "video" ? (
                <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-white">
                  <Video className="h-5 w-5" />
                </div>
              ) : (
                <img
                  src={dockedShot.thumbUrl}
                  alt="Zarfa eklenen poz"
                  className="h-full w-full object-cover"
                />
              )}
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
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/85 px-5 backdrop-blur-xl">
            <div
              className={`w-full max-w-xs rounded-[8px] p-3 pb-4 shadow-[0_28px_90px_rgba(0,0,0,0.85)] ${
                isDarkFrame
                  ? "border border-white/15 bg-zinc-900 text-zinc-100"
                  : "bg-[#F6F4EF] text-zinc-900"
              }`}
            >
              <div className="relative overflow-hidden rounded-[2px] bg-zinc-950">
                {pendingShot.mediaType === "video" ? (
                  <video
                    src={pendingShot.previewUrl}
                    autoPlay
                    loop
                    playsInline
                    controls
                    className="max-h-[48dvh] w-full object-contain"
                  />
                ) : (
                  <img
                    src={pendingShot.previewUrl}
                    alt="Çekilen fotoğraf önizlemesi"
                    className="max-h-[48dvh] w-full object-contain"
                  />
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between px-0.5">
                <span
                  className={`font-serif text-base italic ${
                    isDarkFrame ? "text-zinc-100" : "text-zinc-900"
                  }`}
                >
                  {guest.guestName}
                </span>
                <span
                  className={`font-mono text-[10px] tracking-widest uppercase ${
                    isDarkFrame ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  {pendingShot.filmLabel}
                </span>
              </div>
              <input
                type="text"
                maxLength={80}
                value={pendingCaption}
                onChange={(e) => setPendingCaption(e.target.value)}
                placeholder={
                  isEn
                    ? "Write a short note (optional)..."
                    : "Kısa bir not yaz (isteğe bağlı)..."
                }
                className={`mt-2 w-full rounded-md border px-2.5 py-1.5 text-xs focus:outline-none ${
                  isDarkFrame
                    ? "border-white/15 bg-black/50 text-white placeholder:text-zinc-500 focus:border-white/35"
                    : "border-zinc-300/80 bg-white/80 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500"
                }`}
              />
            </div>

            <div className="mt-5 flex w-full max-w-xs items-center gap-3">
              <button
                type="button"
                onClick={handleDiscardShot}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition active:scale-95 hover:bg-white/[0.15]"
              >
                <RotateCcw className="h-4 w-4" />
                {isEn ? "Retake" : "Tekrar Çek"}
              </button>
              <button
                type="button"
                onClick={handleApproveShot}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.2)] transition active:scale-95 hover:bg-zinc-200"
              >
                <Check className="h-4 w-4" />
                {isEn ? "Save to Roll" : "Zarfa Gönder"}
              </button>
            </div>
            <p className="mt-2.5 text-[11px] text-zinc-400">
              {isEn
                ? "Retaking won't use a shot"
                : "Tekrar çekersen poz hakkın eksilmez"}
            </p>
          </div>
        )}

        {/* Loading camera state */}
        {!isOutOfShots && !cameraReady && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#060607] px-6 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-white" />
            <p className="text-sm text-zinc-400">
              {isEn ? "Preparing viewfinder..." : "Vizör hazırlanıyor..."}
            </p>
          </div>
        )}

        {/* Camera permission / error state */}
        {!isOutOfShots && cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060607] px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/12 bg-white/[0.05]">
              <CameraOff className="h-6 w-6 text-zinc-200" />
            </div>
            <h2 className="text-base font-semibold text-white">
              {isEn ? "Camera Unavailable" : "Kameraya Erişilemedi"}
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
              {cameraError}
            </p>
            <button
              type="button"
              onClick={() => startCamera(facingMode, captureMode === "video")}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition active:scale-95 hover:bg-zinc-200"
            >
              <RefreshCw className="h-4 w-4" />
              {isEn ? "Try Again" : "Tekrar Dene"}
            </button>
          </div>
        )}

        {/* Out of shots locked state */}
        {isOutOfShots && (
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#060607] px-6 py-16 text-center">
            <div
              key={shakeCount}
              className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl transition-transform active:scale-90"
            >
              {shakeCount > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full bg-[conic-gradient(from_45deg,rgba(255,148,52,0.35),rgba(56,189,248,0.28),rgba(244,63,94,0.28),rgba(255,255,255,0.25))] opacity-80 blur-xl"
                />
              )}
              <Lock className="relative z-10 h-7 w-7 text-white" />
            </div>
            <span className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 font-mono text-[11px] tracking-widest text-zinc-300">
              {isEn ? "ROLL LOCKED" : "POZ HAKKIN DOLDU"}
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
              {isEn ? "Film Locked" : "Filmin Kilitlendi"}
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
              {isEn ? (
                <>
                  You&apos;ve shot all {capsule.max_shots} frames! Photos develop
                  together on{" "}
                  <span className="font-medium text-zinc-100">
                    {formatTurkishDateTime(capsule.reveal_at)}
                  </span>
                  .
                </>
              ) : (
                <>
                  Tüm {capsule.max_shots} pozunu çektin! Anılar{" "}
                  <span className="font-medium text-zinc-100">
                    {formatTurkishDateTime(capsule.reveal_at)}
                  </span>{" "}
                  tarihinde hep birlikte yıkanacak.
                </>
              )}
            </p>

            {/* Live Roll Counter + Shake Envelope Teaser */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <div className="rounded-2xl border border-white/12 bg-white/[0.05] px-5 py-3 backdrop-blur-xl">
                <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                  {isEn ? "Develops In" : "Yıkanmaya Kalan Süre"}
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white">
                  {formatCountdownTurkish(remainingMs)}
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.05] px-5 py-3 backdrop-blur-xl">
                <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                  {isEn ? "Group Roll" : "Grup Makarası"}
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white">
                  {Math.max(1, participantCount)}{" "}
                  {isEn ? "guests" : "kişi"} · {Math.max(shotsUsed, totalPhotos)}{" "}
                  {isEn ? "shots" : "poz"}
                </div>
              </div>
            </div>

            {/* Optional Email Notification */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (notifySaving) return;
                const clean = notifyEmail.trim().toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
                  showToast(
                    isEn
                      ? "Enter a valid email address."
                      : "Geçerli bir e-posta adresi gir.",
                    "error"
                  );
                  return;
                }
                setNotifySaving(true);
                try {
                  const res = await fetch(
                    `/api/capsules/${encodeURIComponent(capsule.slug)}/notify`,
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: clean }),
                    }
                  );
                  if (!res.ok) throw new Error();
                  setNotifySaved(true);
                  showToast(
                    isEn
                      ? "We'll email you when the film develops!"
                      : "Film yıkandığında e-posta ile haber vereceğiz!",
                    "success"
                  );
                } catch {
                  showToast(
                    isEn ? "Could not save email." : "E-posta kaydedilemedi.",
                    "error"
                  );
                } finally {
                  setNotifySaving(false);
                }
              }}
              className="mt-5 w-full max-w-xs rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-left backdrop-blur-xl"
            >
              <div className="mb-1.5 text-[11px] font-medium text-zinc-300">
                {isEn
                  ? "Email me when the roll develops"
                  : "Film yıkandığında e-posta ile haber ver"}
              </div>
              {notifySaved ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  {isEn ? `Saved: ${notifyEmail}` : `Kaydedildi: ${notifyEmail}`}
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder={isEn ? "you@example.com" : "ornek@mail.com"}
                    className="flex-1 rounded-xl border border-white/12 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={notifySaving}
                    className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {notifySaving ? "..." : isEn ? "Notify" : "Haber Ver"}
                  </button>
                </div>
              )}
            </form>

            <button
              type="button"
              onClick={() => {
                setShakeCount((c) => c + 1);
                if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                  try {
                    navigator.vibrate([25, 40, 25]);
                  } catch {
                    // Ignore
                  }
                }
                showToast(
                  isEn
                    ? `${Math.max(shotsUsed, totalPhotos)} frames safely sealed inside the darkroom envelope!`
                    : `Zarfın içinde şu an ${Math.max(shotsUsed, totalPhotos)} gizli 35mm kare banyo sırasını bekliyor!`,
                  "info",
                  2600
                );
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs font-medium text-zinc-200 transition active:scale-95 hover:border-white/30 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isEn ? "Shake Darkroom Envelope" : "Kapsül Zarfını Salla"}
            </button>

            <button
              type="button"
              onClick={handleDownloadReminder}
              disabled={pendingUploads > 0}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.18)] transition active:scale-95 hover:bg-zinc-200 disabled:opacity-60"
            >
              <BellRing className="h-4 w-4" />
              {pendingUploads > 0
                ? isEn
                  ? "Saving Final Shot..."
                  : "Son Poz Kaydediliyor..."
                : isEn
                  ? "Remind Me at Reveal"
                  : "Yıkanma Saatini Hatırlat"}
            </button>
          </div>
        )}

        {/* Top HUD overlay — Dynamic Island Live Capsule Widget */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 via-black/35 to-transparent px-3 pb-6 pt-3"
          style={{
            paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)",
          }}
        >
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2">
            {/* Dynamic Island Pill */}
            <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-black/85 px-3 py-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  totalPhotos > 0
                    ? "animate-pulse bg-emerald-400"
                    : "bg-white/70"
                }`}
              />
              <h1 className="max-w-[108px] truncate text-xs font-semibold tracking-tight text-white">
                {capsule.title}
              </h1>
              <span className="text-zinc-600">·</span>
              <span className="shrink-0 font-mono text-[11px] font-semibold text-white">
                {shotsRemaining}/{capsule.max_shots}
              </span>
              <span className="text-zinc-600">·</span>
              <button
                type="button"
                onClick={handleDownloadReminder}
                title="Yıkanma saatini takvime hatırlatıcı olarak ekle"
                className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium text-zinc-200 transition active:scale-95 hover:text-white"
              >
                <Clock className="h-3 w-3 text-zinc-400" />
                <span>{formatCountdownTurkish(remainingMs)}</span>
              </button>
              <button
                type="button"
                onClick={() => setIslandExpanded((v) => !v)}
                aria-label={isEn ? "Camera tools" : "Kamera araçları"}
                className="ml-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 transition active:scale-90 hover:bg-white/20 hover:text-white"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    islandExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {/* Expandable Dynamic Island Controls Drawer */}
            {islandExpanded && (
              <div className="pointer-events-auto flex w-full max-w-sm flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-black/85 p-2 shadow-2xl backdrop-blur-2xl">
                <LanguageSwitchButton className="h-8 py-0 bg-white/[0.06]" />
                {!isOutOfShots && Math.abs(exposureEv) >= 0.05 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowExposureSlider((s) => !s);
                      scheduleExposureHide();
                    }}
                    aria-label="Pozlama ayarı"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2 font-mono text-[10px] font-semibold text-white transition active:scale-90"
                  >
                    <Sun className="h-3 w-3" />
                    {exposureEv > 0
                      ? `+${exposureEv.toFixed(1)}`
                      : exposureEv.toFixed(1)}
                  </button>
                )}
                {!isOutOfShots && (
                  <button
                    type="button"
                    onClick={() => setShowGrid((g) => !g)}
                    aria-label="Izgara çizgileri"
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${
                      showGrid
                        ? "border-white bg-white text-zinc-950"
                        : "border-white/15 bg-white/[0.06] text-zinc-300 hover:border-white/35 hover:text-white"
                    }`}
                  >
                    <Grid3x3 className="h-3.5 w-3.5" />
                  </button>
                )}
                {!isOutOfShots && captureMode === "photo" && (
                  <button
                    type="button"
                    onClick={() => {
                      cancelSelfTimer();
                      setTimerSeconds((prev) => {
                        const next: 0 | 3 | 10 =
                          prev === 0 ? 3 : prev === 3 ? 10 : 0;
                        showToast(
                          next === 0
                            ? "Zamanlayıcı kapalı"
                            : `Zamanlayıcı: ${next} saniye`,
                          "info",
                          1400
                        );
                        return next;
                      });
                    }}
                    aria-label="Zamanlayıcı"
                    className={`flex h-8 items-center justify-center gap-1 rounded-full border px-2 font-mono text-[10px] font-semibold transition active:scale-90 ${
                      timerSeconds > 0
                        ? "border-white bg-white text-zinc-950"
                        : "w-8 border-white/15 bg-white/[0.06] px-0 text-zinc-300 hover:border-white/35 hover:text-white"
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {timerSeconds > 0 && <span>{timerSeconds}s</span>}
                  </button>
                )}
                {!isOutOfShots && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMirrored((m) => {
                        const next = !m;
                        showToast(
                          next
                            ? isEn
                              ? "Mirror mode on"
                              : "Ayna modu açık"
                            : isEn
                              ? "Mirror mode off"
                              : "Ayna modu kapalı",
                          "info",
                          1400
                        );
                        return next;
                      });
                    }}
                    aria-label={
                      isEn
                        ? "Flip camera horizontally"
                        : "Kamerayı yatay çevir (ayna)"
                    }
                    title={isEn ? "Mirror" : "Ayna"}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${
                      isMirrored
                        ? "border-white bg-white text-zinc-950"
                        : "border-white/15 bg-white/[0.06] text-zinc-300 hover:border-white/35 hover:text-white"
                    }`}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  aria-label={soundEnabled ? "Sesi kapat" : "Sesi aç"}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:border-white/35 hover:text-white"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                  )}
                </button>
              </div>
            )}

            {/* Quick-access icons + live status badges (wraps cleanly on 390px) */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
              {!isOutOfShots && (
                <button
                  type="button"
                  onClick={() => {
                    setFlashEnabled((f) => {
                      const next = !f;
                      showToast(
                        next
                          ? facingMode === "user"
                            ? "Ön ekran flaşı açık"
                            : "Gece flaşı açık"
                          : "Flaş kapalı",
                        "info",
                        1500
                      );
                      return next;
                    });
                  }}
                  aria-label={flashEnabled ? "Flaşı kapat" : "Flaşı aç"}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-xl transition active:scale-90 ${
                    flashEnabled
                      ? "border-white bg-white text-zinc-950"
                      : "border-white/15 bg-black/55 text-zinc-300 hover:border-white/35 hover:text-white"
                  }`}
                >
                  {flashEnabled ? (
                    <Zap className="h-3 w-3 fill-zinc-950" />
                  ) : (
                    <ZapOff className="h-3 w-3" />
                  )}
                </button>
              )}
              {hostToken && (
                <button
                  type="button"
                  onClick={() => setShowHostModal(true)}
                  aria-label="Ev sahibi kontrolleri"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur-xl transition active:scale-90 hover:bg-white/25"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                aria-label="QR kod ile davet et"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-xl transition active:scale-90 hover:border-white/35 hover:text-white"
              >
                <QrCode className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                aria-label="Kapsülü paylaş"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-xl transition active:scale-90 hover:border-white/35 hover:text-white"
              >
                <Share2 className="h-3 w-3" />
              </button>

              {totalPhotos > 0 && (
                <span className="inline-flex h-7 items-center gap-1 rounded-full border border-white/12 bg-black/55 px-2.5 font-mono text-[10px] text-zinc-200 backdrop-blur-xl">
                  <Users className="h-2.5 w-2.5 text-zinc-400" />
                  {Math.max(1, participantCount)} {isEn ? "guests" : "kişi"} ·{" "}
                  {totalPhotos} {isEn ? "shots" : "poz"}
                </span>
              )}

              {offlineQueuedCount > 0 && (
                <span className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-400/35 bg-black/60 px-2.5 font-mono text-[10px] text-amber-200 backdrop-blur-xl">
                  <WifiOff className="h-3 w-3" />
                  {isEn
                    ? `${offlineQueuedCount} queued`
                    : `${offlineQueuedCount} poz sırada`}
                </span>
              )}

              {pendingUploads > 0 && (
                <span className="inline-flex h-7 items-center gap-1 rounded-full border border-white/12 bg-black/55 px-2 font-mono text-[10px] text-zinc-300 backdrop-blur-xl">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  {isEn ? "Saving" : "Kaydediliyor"}
                </span>
              )}

              {capsule.blind_mode && (
                <span className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-400/35 bg-black/60 px-2.5 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur-xl">
                  {isEn ? "BLIND" : "KÖR MOD"}
                </span>
              )}

              {capsulePrompts.length > 0 && !isOutOfShots && (
                <button
                  type="button"
                  onClick={() =>
                    setActivePromptIndex((prev) =>
                      prev + 1 >= capsulePrompts.length ? -1 : prev + 1
                    )
                  }
                  className="inline-flex h-7 max-w-[180px] items-center gap-1 truncate rounded-full border border-white/20 bg-black/65 px-2.5 text-[10px] font-medium text-zinc-100 backdrop-blur-xl transition hover:border-white/40"
                  title={
                    isEn
                      ? "Tap to switch photo challenge"
                      : "Görevi değiştirmek için dokun"
                  }
                >
                  <Sparkles className="h-3 w-3 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {activePrompt
                      ? activePrompt
                      : isEn
                        ? "Challenge"
                        : "Görev seç"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </header>
      </div>

      {/* Bottom tactile analog camera controls */}
      <footer
        className="relative z-20 w-full max-w-full overflow-x-hidden border-t border-white/10 bg-[#060607] px-4 pt-2.5"
        style={{
          paddingBottom: isMobileBrowser
            ? "max(94px, calc(env(safe-area-inset-bottom, 0px) + 60px))"
            : "calc(env(safe-area-inset-bottom, 0px) + 18px)",
        }}
      >
        {/* Mode Switcher (FOTO / VİDEO) + 5 Analog Filters */}
        {!isOutOfShots && (
          <div className="mx-auto mb-2.5 max-w-md space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  clearDoubleExposureBase();
                  setDoubleExposureMode(false);
                  setCaptureMode("photo");
                }}
                className={`font-mono text-[11px] font-semibold tracking-[0.18em] transition ${
                  captureMode === "photo" && !doubleExposureMode
                    ? "text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {isEn ? "PHOTO" : "FOTO"}
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  setCaptureMode("photo");
                  setDoubleExposureMode((prev) => {
                    if (prev) {
                      clearDoubleExposureBase();
                      return false;
                    }
                    showToast(
                      isEn
                        ? "Double Exposure: blend 2 shots into one 35mm frame!"
                        : "Çift Pozlama: 2 kareyi tek fotoğrafta üst üste birleştir!",
                      "info",
                      2400
                    );
                    return true;
                  });
                }}
                className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold tracking-[0.16em] transition ${
                  captureMode === "photo" && doubleExposureMode
                    ? "text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Layers className="h-3 w-3" />
                {isEn ? "2X EXPOSE" : "ÇİFT POZ"}
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  clearDoubleExposureBase();
                  setDoubleExposureMode(false);
                  setCaptureMode("video");
                }}
                className={`font-mono text-[11px] font-semibold tracking-[0.18em] transition ${
                  captureMode === "video"
                    ? "text-rose-400"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {isEn ? "VIDEO (8S)" : "VİDEO (8SN)"}
              </button>

              {captureMode === "photo" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAspectRatio((prev) => {
                        const next: CameraAspectRatio =
                          prev === "4:3" ? "1:1" : prev === "1:1" ? "9:16" : "4:3";
                        showToast(
                          isEn ? `Frame: ${next}` : `Kadraj: ${next}`,
                          "info",
                          1200
                        );
                        return next;
                      });
                    }}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-200 transition hover:border-white/30 hover:text-white"
                  >
                    {aspectRatio}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDateStamp((d) => {
                        const next = !d;
                        showToast(
                          next
                            ? isEn
                              ? "Date watermark ON"
                              : "Tarih filigranı açık"
                            : isEn
                              ? "Watermark-free mode ON"
                              : "Filigransız mod aktif",
                          "info",
                          1300
                        );
                        return next;
                      });
                    }}
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                      !showDateStamp
                        ? "border-white bg-white text-zinc-950"
                        : "border-[#FF8B2E]/50 bg-[#FF8B2E]/15 text-[#FF8B2E]"
                    }`}
                  >
                    {showDateStamp
                      ? isEn
                        ? "DATE"
                        : "FİLİGRAN"
                      : isEn
                        ? "NO MARK"
                        : "FİLİGRANSIZ"}
                  </button>
                </>
              )}
            </div>

            {captureMode === "photo" && (
              <div className="flex items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
                {FILM_STOCKS.map((stock) => {
                  const selected = stock.id === filmStock;
                  return (
                    <button
                      key={stock.id}
                      type="button"
                      onClick={() => handleSelectFilmStock(stock.id)}
                      className={`flex-1 rounded-full px-1 py-1 font-mono text-[9.5px] font-semibold tracking-wide transition sm:text-[10px] ${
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
          </div>
        )}

        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="flex w-24 flex-col items-start">
            <span className="max-w-full truncate text-xs font-medium text-zinc-200">
              {guest.guestName}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              {captureMode === "video" ? "SUPER 8" : activeFilmOption.shortLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleShutterPress}
            disabled={
              isOutOfShots ||
              isProcessingFrame ||
              Boolean(pendingShot) ||
              !cameraReady
            }
            aria-label={
              isOutOfShots
                ? "Poz hakkın doldu"
                : captureMode === "video"
                  ? isRecording
                    ? "Kaydı durdur"
                    : "Video kaydet"
                  : "Fotoğraf çek"
            }
            className={`group relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] transition duration-150 ${
              isOutOfShots
                ? "cursor-not-allowed border-zinc-800 bg-zinc-950"
                : captureMode === "video"
                  ? "border-rose-400/90 bg-transparent active:scale-90 disabled:opacity-50"
                  : "border-white/90 bg-transparent active:scale-90 hover:border-white disabled:opacity-50"
            }`}
          >
            {isOutOfShots ? (
              <Lock className="h-6 w-6 text-zinc-600" />
            ) : isProcessingFrame ? (
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/25 border-t-white" />
            ) : captureMode === "video" ? (
              isRecording ? (
                <Square className="h-6 w-6 fill-rose-500 text-rose-500" />
              ) : (
                <span className="h-[58px] w-[58px] rounded-full bg-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.35)] transition group-active:scale-90" />
              )
            ) : (
              <span className="h-[60px] w-[60px] rounded-full bg-white shadow-[0_0_24px_rgba(255,255,255,0.2)] transition group-hover:scale-[0.97] group-active:scale-90" />
            )}
          </button>

          <div className="flex w-24 justify-end">
            {hasMultipleCameras && (
              <button
                type="button"
                onClick={handleToggleCamera}
                disabled={
                  isOutOfShots ||
                  isProcessingFrame ||
                  isRecording ||
                  Boolean(pendingShot)
                }
                aria-label="Kamerayı çevir"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SwitchCamera className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Host-Only Early Reveal / Extend +2h Modal */}
      {showHostModal && hostToken && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !hostActionLoading && setShowHostModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xs rounded-[28px] border border-white/15 bg-zinc-950/95 p-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowHostModal(false)}
              aria-label="Kapat"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.08]">
              <SlidersHorizontal className="h-5 w-5 text-white" />
            </div>
            <h2 className="text-base font-semibold text-white">
              {isEn ? "Host Controls" : "Ev Sahibi Kontrolü"}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {isEn
                ? "Only you can manage reveal time & roll status."
                : "Sadece sen bu kapsülün yıkanma saatini değiştirebilirsin."}
            </p>

            {/* Live Host Participant Breakdown */}
            {participants.length > 0 && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-black/45 p-3 text-left">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                  <span>{isEn ? "Participants" : "Kim Kaç Poz Çekti?"}</span>
                  <span>
                    {participants.length} {isEn ? "guests" : "kişi"}
                  </span>
                </div>
                <div className="max-h-28 space-y-1.5 overflow-y-auto pr-1">
                  {participants.map((p, i) => (
                    <div
                      key={`${p.guestName}-${i}`}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="truncate text-zinc-200">
                        {p.guestName}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-white">
                        {p.count}/{capsule.max_shots}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={hostActionLoading}
                onClick={() => handleHostAction("reveal_now")}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 transition active:scale-95 hover:bg-zinc-200 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {isEn ? "Develop Film Now" : "Filmi Şimdi Yıka"}
              </button>

              <button
                type="button"
                disabled={hostActionLoading}
                onClick={() => handleHostAction("extend_2h")}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white transition active:scale-95 hover:bg-white/[0.12] disabled:opacity-60"
              >
                <Clock className="h-4 w-4" />
                {isEn ? "Extend +2 Hours" : "Süreyi +2 Saat Uzat"}
              </button>

              <button
                type="button"
                onClick={async () => {
                  const hostUrl = `${window.location.origin}/c/${capsule.slug}?host=${encodeURIComponent(
                    hostToken
                  )}`;
                  try {
                    await navigator.clipboard.writeText(hostUrl);
                    showToast(
                      isEn
                        ? "Secret host link copied! Share only with co-hosts."
                        : "Gizli yönetici linki kopyalandı! Sadece kendin veya diğer organizatörle paylaş.",
                      "success",
                      3200
                    );
                  } catch {
                    showToast("Link kopyalanamadı.", "error");
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-black/45 px-4 py-2.5 text-xs font-medium text-zinc-200 transition active:scale-95 hover:border-white/25 hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                {isEn
                  ? "Copy Co-Host Transfer Link"
                  : "Yönetici Linkini Kopyala (Başka Cihaz)"}
              </button>

              <div className="my-1 border-t border-white/10" />

              {!confirmDeleteCapsule ? (
                <button
                  type="button"
                  disabled={hostActionLoading}
                  onClick={() => setConfirmDeleteCapsule(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300 transition active:scale-95 hover:bg-rose-500/20 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isEn ? "Delete Capsule Permanently" : "Kapsülü Kalıcı Sil"}
                </button>
              ) : (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-center">
                  <p className="text-[11px] leading-relaxed text-rose-200">
                    {isEn
                      ? "All photos and this capsule will be permanently deleted. Are you sure?"
                      : "Tüm fotoğraflar ve kapsül kalıcı olarak silinir. Emin misin?"}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={hostActionLoading}
                      onClick={() => setConfirmDeleteCapsule(false)}
                      className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10"
                    >
                      {isEn ? "Cancel" : "Vazgeç"}
                    </button>
                    <button
                      type="button"
                      disabled={hostActionLoading}
                      onClick={handleHostDeleteCapsule}
                      className="flex-1 rounded-xl bg-rose-500 py-2 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-60"
                    >
                      {isEn ? "Yes, Delete" : "Evet, Sil"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
              {isEn
                ? "Let friends at the table scan & join instantly"
                : "Masadaki arkadaşların kamerayla okutup hemen katılsın"}
            </p>

            <div className="mt-5">
              <QrCodeCard
                url={typeof window !== "undefined" ? window.location.href : ""}
                size={188}
                label={
                  isEn
                    ? `${capsule.max_shots} SHOTS · NO APP NEEDED`
                    : `${capsule.max_shots} POZ · UYGULAMASIZ KATILIM`
                }
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const result = await downloadPrintableTableCard({
                      url: window.location.href,
                      title: capsule.title,
                      hostName: capsule.created_by,
                      maxShots: capsule.max_shots,
                      revealAt: capsule.reveal_at,
                    });
                    if (result === "downloaded") {
                      showToast(
                        isEn
                          ? "Table Card (A5 QR Poster) downloaded!"
                          : "Masa kartı (A5 QR poster) indirildi!",
                        "success"
                      );
                    }
                  } catch {
                    showToast(
                      isEn
                        ? "Could not create table card."
                        : "Masa kartı oluşturulamadı.",
                      "error"
                    );
                  }
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-4 py-2.5 text-xs font-semibold text-white transition active:scale-95 hover:bg-white/[0.14]"
              >
                <Download className="h-3.5 w-3.5" />
                {isEn
                  ? "Download Table Card (QR Poster)"
                  : "Masa Kartı İndir (QR Poster)"}
              </button>

              <Link
                href={`/c/${capsule.slug}/tv`}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-black/45 px-4 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
              >
                <Tv className="h-3.5 w-3.5" />
                {isEn ? "Live Party TV Screen" : "Canlı Parti Ekranı (TV)"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
