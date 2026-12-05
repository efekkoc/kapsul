"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import JSZip from "jszip";
import {
  Aperture,
  ArrowLeft,
  Award,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Clapperboard,
  Download,
  Film,
  FolderArchive,
  Instagram,
  Layers,
  LayoutGrid,
  Maximize2,
  Mic,
  Minimize2,
  Palette,
  PartyPopper,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Tv,
  Users,
  Volume2,
  X,
} from "lucide-react";
import type {
  CapsuleRecord,
  RevealedGalleryResponse,
  RevealedPhoto,
} from "@/lib/types";
import { formatTurkishDateTime, formatTurkishTime } from "@/lib/time";
import {
  generateStoryRecapBlob,
  STORY_TEMPLATES,
  type StoryTemplateId,
} from "@/lib/story-export";
import { generateRecapReelsVideo } from "@/lib/reels-export";
import { exportContactSheetPoster } from "@/lib/contact-sheet-export";
import { exportPhotoBoothStrip } from "@/lib/photo-booth-export";
import { getHostToken, getOrCreateGuestId, saveHostToken } from "@/lib/guest";
import { useToast } from "@/components/Toast";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";
import {
  LanguageSwitchButton,
  useLanguage,
} from "@/components/LanguageProvider";

interface RevealedGalleryProps {
  capsule: CapsuleRecord;
}

const POLAROID_TILTS = [
  "-rotate-2",
  "rotate-[1.8deg]",
  "-rotate-[1.2deg]",
  "rotate-[2.2deg]",
  "-rotate-[1.8deg]",
  "rotate-1",
];

const TAPE_TILTS = [
  "-rotate-3",
  "rotate-2",
  "-rotate-1",
  "rotate-3",
  "-rotate-2",
  "rotate-1",
];

function sanitizeFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "kapsul"
  );
}

function guessExtensionFromBlob(blob: Blob, url: string): string {
  if (blob.type.startsWith("video/mp4") || url.includes(".mp4")) return "mp4";
  if (blob.type.startsWith("video/webm") || url.includes(".webm")) return "webm";
  if (blob.type === "image/jpeg" || url.includes(".jpg")) return "jpg";
  if (blob.type === "image/webp") return "webp";
  return "webp";
}

function guessMimeFromExt(ext: string): string {
  if (ext === "mp4") return "video/mp4";
  if (ext === "webm") return "video/webm";
  if (ext === "jpg") return "image/jpeg";
  return "image/webp";
}

function pickSupportedAudioMime(): "audio/mp4" | "audio/webm" | "audio/ogg" | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates: Array<{
    test: string;
    base: "audio/mp4" | "audio/webm" | "audio/ogg";
  }> = [
    { test: "audio/mp4", base: "audio/mp4" },
    { test: "audio/webm;codecs=opus", base: "audio/webm" },
    { test: "audio/webm", base: "audio/webm" },
    { test: "audio/ogg;codecs=opus", base: "audio/ogg" },
  ];
  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.test)) {
      return item.base;
    }
  }
  return "audio/webm";
}

/**
 * Lightweight zero-dependency editorial silver/white confetti burst on a canvas overlay.
 */
function launchEditorialConfetti(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ["#FFFFFF", "#E4E4E7", "#A1A1AA", "#F5F5F4", "#D4D4D8"];
  const particles = Array.from({ length: 95 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    const angle = fromLeft
      ? -Math.PI / 3 + (Math.random() - 0.5) * 0.7
      : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.7;
    const speed = 7 + Math.random() * 11;
    return {
      x: fromLeft ? width * 0.15 : width * 0.85,
      y: height * 0.65,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      w: 5 + Math.random() * 6,
      h: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: colors[i % colors.length],
      alpha: 1,
    };
  });

  let frame = 0;
  const maxFrames = 140;

  const tick = () => {
    frame += 1;
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28; // gravity
      p.vx *= 0.99;
      p.rot += p.vRot;
      if (frame > 85) {
        p.alpha = Math.max(0, p.alpha - 0.022);
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (frame < maxFrames) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  requestAnimationFrame(tick);
}

export function RevealedGallery({ capsule }: RevealedGalleryProps) {
  const { showToast } = useToast();
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const reactionQueueRef = useRef<Map<string, Promise<void>>>(new Map());
  const reactionSeqRef = useRef<Map<string, number>>(new Map());

  const [gallery, setGallery] = useState<RevealedGalleryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [downloadingSingleId, setDownloadingSingleId] = useState<string | null>(
    null
  );
  const [isExportingStory, setIsExportingStory] = useState(false);
  const [isExportingReels, setIsExportingReels] = useState(false);
  const [reelsProgress, setReelsProgress] = useState<number>(0);
  const [isSavingAllToPhotos, setIsSavingAllToPhotos] = useState(false);
  const [showStoryPicker, setShowStoryPicker] = useState(false);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>([]);
  const [storyTemplate, setStoryTemplate] =
    useState<StoryTemplateId>("polaroid");
  const [storyPreview, setStoryPreview] = useState<{
    url: string;
    blob: Blob;
  } | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  const [selectedGuestFilter, setSelectedGuestFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"decks" | "grid">("decks");
  const [openedDeckGuestId, setOpenedDeckGuestId] = useState<string | null>(null);
  const [paperTheme, setPaperTheme] = useState<"cream" | "noir">(
    capsule.frame_theme === "dark" ? "noir" : "cream"
  );
  const [myGuestId, setMyGuestId] = useState<string>("");
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(
    null
  );
  const [isExportingContactSheet, setIsExportingContactSheet] = useState(false);
  const [isExportingBooth, setIsExportingBooth] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printPhotoIds, setPrintPhotoIds] = useState<string[]>([]);
  const [printName, setPrintName] = useState("");
  const [printContact, setPrintContact] = useState("");
  const [printAddress, setPrintAddress] = useState("");
  const [printSubmitting, setPrintSubmitting] = useState(false);
  const [printOrderedId, setPrintOrderedId] = useState<string | null>(null);
  const [isSharingSingleStory, setIsSharingSingleStory] = useState(false);
  const [recordingVoicePhotoId, setRecordingVoicePhotoId] = useState<string | null>(
    null
  );
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [uploadingVoicePhotoId, setUploadingVoicePhotoId] = useState<string | null>(
    null
  );
  const [playingVoicePhotoId, setPlayingVoicePhotoId] = useState<string | null>(
    null
  );
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const [showSlideshow, setShowSlideshow] = useState<boolean>(false);
  const [slideshowIndex, setSlideshowIndex] = useState<number>(0);
  const [slideshowPlaying, setSlideshowPlaying] = useState<boolean>(true);
  const [isSlideshowFullscreen, setIsSlideshowFullscreen] = useState<boolean>(false);
  const slideshowContainerRef = useRef<HTMLDivElement | null>(null);
  const [editingCaptionPhotoId, setEditingCaptionPhotoId] = useState<
    string | null
  >(null);
  const [captionDraft, setCaptionDraft] = useState<string>("");
  const [savingCaption, setSavingCaption] = useState(false);

  useEffect(() => {
    setMyGuestId(getOrCreateGuestId());
    let savedHost = getHostToken(capsule.slug);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlHost = params.get("host")?.trim();
      if (urlHost && urlHost.length >= 8) {
        saveHostToken(capsule.slug, urlHost);
        savedHost = urlHost;
        params.delete("host");
        const q = params.toString();
        window.history.replaceState(
          {},
          "",
          `${window.location.pathname}${q ? `?${q}` : ""}`
        );
      }
      try {
        const savedPaper = window.localStorage.getItem("kapsul_paper_theme");
        if (savedPaper === "noir" || savedPaper === "cream") {
          setPaperTheme(savedPaper);
        }
      } catch {
        // Ignore
      }
    }
    setHostToken(savedHost);
  }, [capsule.slug]);

  const loadGallery = useCallback(
    async (retryCount = 0) => {
      setLoading(true);
      setError(null);
      try {
        const gid = getOrCreateGuestId();
        const qs = gid ? `?guestId=${encodeURIComponent(gid)}` : "";
        const res = await fetch(
          `/api/capsules/${encodeURIComponent(capsule.slug)}/photos${qs}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 403 && retryCount < 3) {
            setTimeout(() => {
              loadGallery(retryCount + 1);
            }, 1100);
            return;
          }
          setError(data.error || "Fotoğraflar yüklenemedi.");
          setLoading(false);
          return;
        }
        setGallery(data as RevealedGalleryResponse);
        setLoading(false);
      } catch {
        setError("Galeriye bağlanırken bir hata oluştu.");
        setLoading(false);
      }
    },
    [capsule.slug]
  );

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const photos = useMemo(() => gallery?.photos ?? [], [gallery]);

  // Unique participants list for filter pills
  const guestFilters = useMemo(() => {
    const map = new Map<string, { guestId: string; name: string; count: number }>();
    for (const p of photos) {
      const existing = map.get(p.guestId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.guestId, { guestId: p.guestId, name: p.guestName, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    if (selectedGuestFilter === "ALL") return photos;
    return photos.filter((p) => p.guestId === selectedGuestFilter);
  }, [photos, selectedGuestFilter]);

  const guestDecks = useMemo(() => {
    const map = new Map<
      string,
      {
        guestId: string;
        name: string;
        photos: RevealedPhoto[];
        totalReactions: number;
      }
    >();
    for (const p of photos) {
      const rx = Object.values(p.reactions ?? {}).reduce(
        (sum, n) => sum + (typeof n === "number" ? n : 0),
        0
      );
      const existing = map.get(p.guestId);
      if (existing) {
        existing.photos.push(p);
        existing.totalReactions += rx;
      } else {
        map.set(p.guestId, {
          guestId: p.guestId,
          name: p.guestName,
          photos: [p],
          totalReactions: rx,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.photos.length - a.photos.length
    );
  }, [photos]);

  const displayedPhotos = useMemo(() => {
    if (viewMode === "decks") {
      if (!openedDeckGuestId) return [];
      return photos.filter((p) => p.guestId === openedDeckGuestId);
    }
    return filteredPhotos;
  }, [viewMode, openedDeckGuestId, photos, filteredPhotos]);

  const activeDeck = useMemo(
    () =>
      openedDeckGuestId
        ? guestDecks.find((d) => d.guestId === openedDeckGuestId) ?? null
        : null,
    [guestDecks, openedDeckGuestId]
  );

  const activePhoto: RevealedPhoto | null =
    activeIndex !== null && displayedPhotos[activeIndex]
      ? displayedPhotos[activeIndex]
      : null;

  // Compute fun lab report stats (Top Photographer MVP, first/last shot times)
  const labStats = useMemo(() => {
    if (photos.length === 0) {
      return {
        topPhotographer: null as { name: string; count: number } | null,
        firstShotTime: null as string | null,
        lastShotTime: null as string | null,
      };
    }

    const counts = new Map<string, { name: string; count: number }>();
    for (const p of photos) {
      const existing = counts.get(p.guestId);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(p.guestId, { name: p.guestName, count: 1 });
      }
    }

    let topPhotographer: { name: string; count: number } | null = null;
    for (const entry of counts.values()) {
      if (!topPhotographer || entry.count > topPhotographer.count) {
        topPhotographer = entry;
      }
    }

    let mostReacted: { photo: RevealedPhoto; total: number } | null = null;
    for (const p of photos) {
      const total = Object.values(p.reactions ?? {}).reduce(
        (sum, n) => sum + (typeof n === "number" ? n : 0),
        0
      );
      if (total > 0 && (!mostReacted || total > mostReacted.total)) {
        mostReacted = { photo: p, total };
      }
    }

    return {
      topPhotographer,
      mostReacted,
      firstShotTime: formatTurkishTime(photos[0].createdAt),
      lastShotTime: formatTurkishTime(photos[photos.length - 1].createdAt),
    };
  }, [photos]);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null || displayedPhotos.length === 0
            ? null
            : (prev + 1) % displayedPhotos.length
        );
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null || displayedPhotos.length === 0
            ? null
            : (prev - 1 + displayedPhotos.length) % displayedPhotos.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, displayedPhotos.length]);

  const slideshowPhotos = filteredPhotos.length > 0 ? filteredPhotos : photos;
  const activeSlide =
    showSlideshow && slideshowPhotos.length > 0
      ? slideshowPhotos[slideshowIndex % slideshowPhotos.length]
      : null;

  useEffect(() => {
    if (!showSlideshow || !slideshowPlaying || slideshowPhotos.length <= 1) {
      return;
    }
    const current = slideshowPhotos[slideshowIndex % slideshowPhotos.length];
    if (current?.mediaType === "video") {
      // Video elements call onEnded to advance; safety fallback timer at 9s
      const fallback = setTimeout(() => {
        setSlideshowIndex((i) => (i + 1) % slideshowPhotos.length);
      }, 9000);
      return () => clearTimeout(fallback);
    }
    const timer = setTimeout(() => {
      setSlideshowIndex((i) => (i + 1) % slideshowPhotos.length);
    }, 4200);
    return () => clearTimeout(timer);
  }, [showSlideshow, slideshowPlaying, slideshowIndex, slideshowPhotos]);

  useEffect(() => {
    if (!showSlideshow) return;
    const handleSlideKeys = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSlideshow();
      } else if (e.key === "ArrowRight") {
        setSlideshowIndex((i) => (i + 1) % slideshowPhotos.length);
      } else if (e.key === "ArrowLeft") {
        setSlideshowIndex(
          (i) => (i - 1 + slideshowPhotos.length) % slideshowPhotos.length
        );
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        setSlideshowPlaying((p) => !p);
      }
    };
    const handleFsChange = () => {
      setIsSlideshowFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener("keydown", handleSlideKeys);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => {
      window.removeEventListener("keydown", handleSlideKeys);
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, [showSlideshow, slideshowPhotos.length]);

  function openSlideshow() {
    if (slideshowPhotos.length === 0) return;
    setSlideshowIndex(0);
    setSlideshowPlaying(true);
    setShowSlideshow(true);
  }

  function closeSlideshow() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsSlideshowFullscreen(false);
    setShowSlideshow(false);
  }

  function toggleSlideshowFullscreen() {
    const el = slideshowContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function handleReact(photoId: string, emoji: string) {
    const gid = myGuestId || getOrCreateGuestId();
    if (!gid) return;

    // 1. Instant optimistic toggle (0ms feedback)
    setGallery((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        photos: prev.photos.map((p) => {
          if (p.id !== photoId) return p;
          const mine = new Set(p.myReactions ?? []);
          const nextReactions = { ...(p.reactions ?? {}) };
          if (mine.has(emoji)) {
            mine.delete(emoji);
            nextReactions[emoji] = Math.max(0, (nextReactions[emoji] ?? 1) - 1);
          } else {
            mine.add(emoji);
            nextReactions[emoji] = (nextReactions[emoji] ?? 0) + 1;
          }
          return {
            ...p,
            reactions: nextReactions,
            myReactions: Array.from(mine),
          };
        }),
      };
    });

    // 2. Serialize PATCH requests per photo so rapid taps (❤️ -> 🔥 -> 😂) never overwrite each other
    const nextSeq = (reactionSeqRef.current.get(photoId) ?? 0) + 1;
    reactionSeqRef.current.set(photoId, nextSeq);

    const prevChain = reactionQueueRef.current.get(photoId) ?? Promise.resolve();
    const nextChain = prevChain.then(async () => {
      try {
        const res = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestId: gid, reactionEmoji: emoji }),
        });
        if (res.ok && reactionSeqRef.current.get(photoId) === nextSeq) {
          const updated = await res.json();
          setGallery((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              photos: prev.photos.map((p) =>
                p.id === photoId
                  ? {
                      ...p,
                      reactions: updated.reactions,
                      myReactions: updated.myReactions,
                    }
                  : p
              ),
            };
          });
        }
      } catch {
        // Non-fatal
      }
    });
    reactionQueueRef.current.set(photoId, nextChain);
  }

  function stopVoiceRecordingCleanup() {
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      voiceStreamRef.current = null;
    }
    setRecordingVoicePhotoId(null);
    setVoiceSeconds(0);
  }

  async function handleToggleVoiceRecord(photoId: string) {
    if (recordingVoicePhotoId === photoId) {
      if (
        voiceRecorderRef.current &&
        voiceRecorderRef.current.state === "recording"
      ) {
        voiceRecorderRef.current.stop();
      }
      return;
    }

    if (recordingVoicePhotoId || uploadingVoicePhotoId) return;

    const mimeType = pickSupportedAudioMime();
    if (!mimeType || !navigator.mediaDevices?.getUserMedia) {
      showToast(
        isEn
          ? "Voice recording is not supported on this browser."
          : "Tarayıcın ses kaydını desteklemiyor.",
        "error"
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      voiceChunksRef.current = [];

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          voiceChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const finalMime = (recorder.mimeType?.split(";")[0] || mimeType) as
          | "audio/mp4"
          | "audio/webm"
          | "audio/ogg";
        const blob = new Blob(voiceChunksRef.current, { type: finalMime });
        voiceChunksRef.current = [];
        stopVoiceRecordingCleanup();

        if (blob.size < 400) return;

        setUploadingVoicePhotoId(photoId);
        try {
          const gid = getOrCreateGuestId();
          const urlRes = await fetch("/api/upload-url", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              purpose: "voice_note",
              slug: capsule.slug,
              guestId: gid,
              contentType: finalMime,
              fileSize: blob.size,
            }),
          });
          const urlPayload = await urlRes.json();
          if (!urlRes.ok) {
            throw new Error(urlPayload.error || "Ses yükleme izni alınamadı.");
          }

          const putRes = await fetch(urlPayload.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": finalMime },
            body: blob,
          });
          if (!putRes.ok) {
            throw new Error("Ses kaydı yüklenemedi.");
          }

          const patchRes = await fetch(
            `/api/photos/${encodeURIComponent(photoId)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                guestId: gid,
                audioR2Key: urlPayload.r2Key,
              }),
            }
          );
          if (!patchRes.ok) {
            throw new Error("Ses notu kaydedilemedi.");
          }

          const localAudioUrl = URL.createObjectURL(blob);
          setGallery((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              photos: prev.photos.map((p) =>
                p.id === photoId ? { ...p, audioUrl: localAudioUrl } : p
              ),
            };
          });
          showToast(
            isEn ? "Voice memory attached!" : "Sesli anı notu eklendi!",
            "success",
            2200
          );
        } catch (err) {
          showToast(
            err instanceof Error
              ? err.message
              : isEn
                ? "Voice upload failed."
                : "Ses notu yüklenemedi.",
            "error"
          );
        } finally {
          setUploadingVoicePhotoId(null);
        }
      };

      voiceRecorderRef.current = recorder;
      recorder.start(250);
      setRecordingVoicePhotoId(photoId);
      setVoiceSeconds(0);

      let elapsed = 0;
      voiceTimerRef.current = setInterval(() => {
        elapsed += 1;
        setVoiceSeconds(elapsed);
        if (elapsed >= 8) {
          if (
            voiceRecorderRef.current &&
            voiceRecorderRef.current.state === "recording"
          ) {
            voiceRecorderRef.current.stop();
          }
        }
      }, 1000);
    } catch {
      stopVoiceRecordingCleanup();
      showToast(
        isEn
          ? "Microphone permission denied."
          : "Mikrofon izni verilmedi.",
        "error"
      );
    }
  }

  function handleTogglePlayVoice(photo: RevealedPhoto) {
    if (!photo.audioUrl) return;
    if (playingVoicePhotoId === photo.id && voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
      setPlayingVoicePhotoId(null);
      return;
    }

    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
    }

    const audio = new Audio(photo.audioUrl);
    voiceAudioRef.current = audio;
    setPlayingVoicePhotoId(photo.id);
    audio.onended = () => setPlayingVoicePhotoId(null);
    audio.onerror = () => setPlayingVoicePhotoId(null);
    audio.play().catch(() => setPlayingVoicePhotoId(null));
  }

  async function handleSaveCaption(photoId: string) {
    if (savingCaption) return;
    setSavingCaption(true);
    try {
      const res = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: myGuestId,
          caption: captionDraft.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showToast(payload.error || "Not kaydedilemedi.", "error");
        return;
      }

      setGallery((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          photos: prev.photos.map((p) =>
            p.id === photoId ? { ...p, caption: payload.caption } : p
          ),
        };
      });
      setEditingCaptionPhotoId(null);
      showToast("Anı notu kaydedildi!", "success", 2000);
    } catch {
      showToast("Bağlantı hatası.", "error");
    } finally {
      setSavingCaption(false);
    }
  }

  function handleOpenEnvelope() {
    setEnvelopeOpened(true);
    setTimeout(() => {
      launchEditorialConfetti(confettiCanvasRef.current);
    }, 80);
  }

  async function handleHostDeletePhoto(photoId: string) {
    if (!hostToken || deletingPhotoId) return;
    setDeletingPhotoId(photoId);
    try {
      const res = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          data.error ||
            (isEn ? "Could not delete photo." : "Fotoğraf silinemedi."),
          "error"
        );
        return;
      }

      setGallery((prev) => {
        if (!prev) return prev;
        const nextPhotos = prev.photos.filter((p) => p.id !== photoId);
        const uniqueGuests = new Set(nextPhotos.map((p) => p.guestId));
        return {
          ...prev,
          photos: nextPhotos,
          totalPhotos: nextPhotos.length,
          participantCount: uniqueGuests.size,
        };
      });
      setConfirmDeletePhotoId(null);
      setActiveIndex(null);
      showToast(
        isEn ? "Photo removed from capsule." : "Fotoğraf kapsülden silindi.",
        "success",
        2200
      );
    } catch {
      showToast(isEn ? "Connection error." : "Bağlantı hatası.", "error");
    } finally {
      setDeletingPhotoId(null);
    }
  }

  async function handleShareSingleStory(photo: RevealedPhoto) {
    if (isSharingSingleStory || photo.mediaType === "video") return;
    setIsSharingSingleStory(true);
    try {
      const blob = await generateStoryRecapBlob({
        capsule,
        photos: [photo],
        totalPhotos: photos.length,
        participantCount: gallery?.participantCount ?? 1,
        template: "polaroid",
      });
      const fileName = `${sanitizeFilename(capsule.title)}-${sanitizeFilename(
        photo.guestName
      )}-story.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${capsule.title} — ${photo.guestName}`,
          });
          showToast(
            isEn ? "Story card ready!" : "Story kartı hazır!",
            "success"
          );
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
        }
      }
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      showToast(
        isEn ? "Single Polaroid Story downloaded!" : "9:16 Story kartı indirildi!",
        "success"
      );
    } catch {
      showToast(
        isEn ? "Could not create Story card." : "Story kartı oluşturulamadı.",
        "error"
      );
    } finally {
      setIsSharingSingleStory(false);
    }
  }

  async function handleExportContactSheet() {
    if (isExportingContactSheet) return;
    setIsExportingContactSheet(true);
    showToast(
      isEn
        ? "Developing 35mm contact sheet..."
        : "35mm karanlık oda kontak baskısı hazırlanıyor...",
      "info",
      2400
    );
    try {
      const res = await exportContactSheetPoster({
        capsule,
        photos,
        fileName: `${sanitizeFilename(capsule.title)}-contact-sheet.png`,
      });
      if (res === "downloaded") {
        showToast(
          isEn ? "35mm Contact Sheet downloaded!" : "35mm Kontak Baskı indirildi!",
          "success"
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not create contact sheet."
            : "Kontak baskı oluşturulamadı.";
      showToast(msg, "error");
    } finally {
      setIsExportingContactSheet(false);
    }
  }

  async function handleExportPhotoBooth() {
    if (isExportingBooth) return;
    setIsExportingBooth(true);
    showToast(
      isEn
        ? "Creating 4-strip Photo Booth card..."
        : "4'lü Photo Booth şeridi hazırlanıyor...",
      "info",
      2200
    );
    try {
      const res = await exportPhotoBoothStrip({
        capsule,
        photos,
        fileName: `${sanitizeFilename(capsule.title)}-photobooth.png`,
      });
      if (res === "downloaded") {
        showToast(
          isEn
            ? "Photo Booth Strip downloaded!"
            : "Photo Booth Şeridi indirildi!",
          "success"
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not create Photo Booth strip."
            : "Photo Booth şeridi oluşturulamadı.";
      showToast(msg, "error");
    } finally {
      setIsExportingBooth(false);
    }
  }

  async function handleDownloadSingle(photo: RevealedPhoto, index: number) {
    if (downloadingSingleId) return;
    setDownloadingSingleId(photo.id);
    try {
      const response = await fetch(photo.url);
      if (!response.ok) throw new Error("İndirme başarısız.");
      const blob = await response.blob();
      const ext = guessExtensionFromBlob(blob, photo.url);
      const mimeType = guessMimeFromExt(ext);
      const filename = `${sanitizeFilename(capsule.title)}-${String(
        index + 1
      ).padStart(2, "0")}-${sanitizeFilename(photo.guestName)}.${ext}`;

      // On iOS/Android, use native share sheet so users can tap "Save Image" directly to Photos
      const file = new File([blob], filename, { type: mimeType });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${capsule.title} — ${photo.guestName}`,
          });
          showToast("Fotoğraf kaydedildi!", "success");
          return;
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === "AbortError") {
            return;
          }
          // Fall through to direct download on non-abort errors
        }
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      showToast("Fotoğraf indirildi.", "success");
    } catch {
      showToast("Fotoğraf kaydedilemedi. Lütfen tekrar dene.", "error");
    } finally {
      setDownloadingSingleId(null);
    }
  }

  async function handleSaveAllToPhotos() {
    if (isSavingAllToPhotos || photos.length === 0) return;
    setIsSavingAllToPhotos(true);
    try {
      const files: File[] = [];
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const res = await fetch(photo.url);
        if (!res.ok) continue;
        const blob = await res.blob();
        const ext = guessExtensionFromBlob(blob, photo.url);
        const mimeType = guessMimeFromExt(ext);
        const filename = `${sanitizeFilename(capsule.title)}-${String(
          i + 1
        ).padStart(2, "0")}-${sanitizeFilename(photo.guestName)}.${ext}`;
        files.push(new File([blob], filename, { type: mimeType }));
      }

      if (
        files.length > 0 &&
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files })
      ) {
        try {
          await navigator.share({
            files,
            title: `${capsule.title} — Kapsül`,
          });
          showToast("Fotoğraflar paylaşım menüsünde hazır!", "success");
          return;
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === "AbortError") {
            return;
          }
        }
      }

      // Desktop / unsupported browser fallback: download ZIP
      await handleDownloadAllZip();
    } catch {
      showToast("Fotoğraflar hazırlanamadı.", "error");
    } finally {
      setIsSavingAllToPhotos(false);
    }
  }

  async function handleDownloadAllZip() {
    if (isZipping || photos.length === 0) return;
    setIsZipping(true);
    setZipProgress({ done: 0, total: photos.length });

    try {
      const zip = new JSZip();
      const folderName = sanitizeFilename(capsule.title);
      const folder = zip.folder(folderName) ?? zip;

      let completed = 0;
      const concurrency = 4;
      const queue = photos.map((photo, index) => ({ photo, index }));

      const worker = async () => {
        while (queue.length > 0) {
          const item = queue.shift();
          if (!item) break;
          const res = await fetch(item.photo.url);
          if (!res.ok) continue;
          const blob = await res.blob();
          const ext = guessExtensionFromBlob(blob, item.photo.url);
          const fileName = `${String(item.index + 1).padStart(
            2,
            "0"
          )}-${sanitizeFilename(item.photo.guestName)}.${ext}`;
          folder.file(fileName, blob);
          completed += 1;
          setZipProgress({ done: completed, total: photos.length });
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(concurrency, photos.length) }, () =>
          worker()
        )
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const objectUrl = URL.createObjectURL(zipBlob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `${folderName}-kapsul.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      showToast("Tüm fotoğraflar ZIP olarak indirildi!", "success");
    } catch {
      showToast("ZIP arşivi hazırlanırken bir hata oluştu.", "error");
    } finally {
      setIsZipping(false);
      setZipProgress(null);
    }
  }

  function clearStoryPreview() {
    setStoryPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }

  function openStoryPicker() {
    const imagePhotos = photos.filter((p) => p.mediaType !== "video");
    if (imagePhotos.length === 0) {
      showToast("Story kartı için en az bir fotoğraf gerekli.", "info");
      return;
    }
    clearStoryPreview();
    setSelectedStoryIds(imagePhotos.slice(0, 6).map((p) => p.id));
    setShowStoryPicker(true);
  }

  function toggleStoryPhoto(photoId: string) {
    setSelectedStoryIds((prev) => {
      if (prev.includes(photoId)) {
        return prev.filter((id) => id !== photoId);
      }
      if (prev.length >= 6) {
        showToast("En fazla 6 fotoğraf seçebilirsin.", "info", 1800);
        return prev;
      }
      return [...prev, photoId];
    });
  }

  async function buildStoryPreview(templateOverride?: StoryTemplateId) {
    if (isGeneratingPreview) return;
    const chosen = selectedStoryIds
      .map((id) => photos.find((p) => p.id === id))
      .filter((p): p is RevealedPhoto => Boolean(p && p.mediaType !== "video"));

    if (chosen.length === 0) {
      showToast("En az 1 fotoğraf seç.", "error");
      return;
    }

    const activeTpl = templateOverride ?? storyTemplate;
    setIsGeneratingPreview(true);
    try {
      const blob = await generateStoryRecapBlob({
        capsule,
        photos: chosen,
        totalPhotos: photos.length,
        participantCount: gallery?.participantCount ?? 1,
        template: activeTpl,
      });
      const url = URL.createObjectURL(blob);
      setStoryPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url, blob };
      });
    } catch {
      showToast("Önizleme oluşturulamadı.", "error");
    } finally {
      setIsGeneratingPreview(false);
    }
  }

  async function handleSaveStoryPreview() {
    if (!storyPreview || isExportingStory) return;
    setIsExportingStory(true);
    try {
      const fileName = `${sanitizeFilename(capsule.title)}-story.png`;
      const file = new File([storyPreview.blob], fileName, {
        type: "image/png",
      });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${capsule.title} — Kapsül`,
          });
          showToast("Story kartı hazır!", "success");
          clearStoryPreview();
          setShowStoryPicker(false);
          return;
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === "AbortError") {
            return;
          }
        }
      }

      const anchor = document.createElement("a");
      anchor.href = storyPreview.url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      showToast("2K Story kartı indirildi!", "success");
      clearStoryPreview();
      setShowStoryPicker(false);
    } catch {
      showToast("Story kartı kaydedilemedi.", "error");
    } finally {
      setIsExportingStory(false);
    }
  }

  async function handleExportReelsVideo() {
    if (isExportingReels) return;
    const imagePhotos = photos.filter((p) => p.mediaType !== "video");
    if (imagePhotos.length === 0) {
      showToast("Reels videosu için en az 1 fotoğraf gerekli.", "info");
      return;
    }

    setIsExportingReels(true);
    setReelsProgress(0);
    showToast("Gecenin 35mm Reels videosu hazırlanıyor...", "info", 3200);

    try {
      const { blob, ext, mimeType } = await generateRecapReelsVideo({
        capsule,
        photos: imagePhotos,
        onProgress: (pct) => setReelsProgress(pct),
      });

      const fileName = `${sanitizeFilename(capsule.title)}-reels.${ext}`;
      const file = new File([blob], fileName, { type: mimeType });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `${capsule.title} — Gecenin Reels'i`,
          });
          showToast("Reels videosu hazır!", "success");
          return;
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === "AbortError") {
            return;
          }
        }
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      showToast("Gecenin Reels videosu indirildi!", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Reels videosu oluşturulamadı.";
      showToast(msg, "error");
    } finally {
      setIsExportingReels(false);
      setReelsProgress(0);
    }
  }

  return (
    <div className="relative min-h-dvh text-zinc-50">
      <AmbientPingPongBg />

      {/* Confetti overlay canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 z-[70] h-full w-full"
      />

      {/* ============================================================
          INTRO RITUAL: 35MM FILM ENVELOPE UNBOXING OVERLAY
         ============================================================ */}
      {!envelopeOpened && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
          <div className="w-full max-w-md rounded-[32px] border border-white/[0.14] bg-zinc-950/75 p-7 text-center shadow-[0_32px_100px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-9">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] shadow-[0_0_40px_rgba(255,255,255,0.12)]">
              <Film className="h-7 w-7 text-white" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-zinc-200 uppercase">
              <Sparkles className="h-3 w-3" />
              {isEn ? "35MM FILM DEVELOPED" : "35MM BANYO TAMAMLANDI"}
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">
              {capsule.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              <span className="text-zinc-200">{capsule.created_by}</span>{" "}
              {isEn
                ? "locked this film roll. It's developed and the prints are in the envelope."
                : "tarafından kilitlenen film rulosu yıkandı ve baskılar zarfa yerleştirildi."}
            </p>

            {/* Quick envelope stamp stats */}
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-white/10 bg-black/45 px-4 py-3">
                <div className="font-mono text-xl font-semibold text-white">
                  {loading ? "—" : gallery?.totalPhotos ?? 0}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {isEn ? "Prints Ready" : "Baskı Hazır"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/45 px-4 py-3">
                <div className="font-mono text-xl font-semibold text-white">
                  {loading ? "—" : gallery?.participantCount ?? 0}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {isEn ? "Guests" : "Katılımcı"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenEnvelope}
              disabled={loading}
              className="mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-zinc-950 shadow-[0_12px_40px_rgba(255,255,255,0.22)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading
                ? isEn
                  ? "Developing Film..."
                  : "Film Banyodan Çıkarılıyor..."
                : isEn
                ? "Open Envelope & View Film"
                : "Zarfı Aç & Filmi Gör"}
            </button>

            <p className="mt-4 font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
              {formatTurkishDateTime(capsule.reveal_at)}
            </p>
          </div>
        </div>
      )}

      {/* ============================================================
          MAIN DEVELOPED ROLL EXPERIENCE (SCRAPBOOK + LAB REPORT)
         ============================================================ */}
      <div
        className={`relative z-10 transition-opacity duration-700 ${
          envelopeOpened ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Top Glass Navigation */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060607]/75 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
                <Aperture className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-white">
                Kapsül
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <LanguageSwitchButton />
              <button
                type="button"
                onClick={() => {
                  setPaperTheme((prev) => {
                    const next = prev === "cream" ? "noir" : "cream";
                    try {
                      window.localStorage.setItem("kapsul_paper_theme", next);
                    } catch {
                      // Ignore
                    }
                    return next;
                  });
                }}
                title={
                  isEn
                    ? "Switch Polaroid paper theme"
                    : "Polaroid kağıt temasını değiştir (Krem / Siyah)"
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 text-[11px] font-medium text-zinc-200 transition active:scale-90 hover:border-white/30 hover:text-white"
              >
                <Palette className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {paperTheme === "noir"
                    ? isEn
                      ? "Black"
                      : "Siyah"
                    : isEn
                      ? "Cream"
                      : "Krem"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  launchEditorialConfetti(confettiCanvasRef.current)
                }
                aria-label="Konfeti patlat"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-zinc-200 transition active:scale-90 hover:border-white/30 hover:text-white"
              >
                <PartyPopper className="h-4 w-4" />
              </button>

              {photos.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={openSlideshow}
                    title="Tam Ekran Slayt Gösterisi / TV Modu"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-2 text-xs font-semibold text-white backdrop-blur-xl transition active:scale-95 hover:border-white/35 hover:bg-white/[0.14]"
                  >
                    <Tv className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">
                      {isEn ? "Slideshow (TV)" : "Slayt (TV)"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openStoryPicker}
                    disabled={isExportingStory}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xl transition active:scale-95 hover:border-white/35 hover:bg-white/[0.14] disabled:opacity-60"
                  >
                    {isExportingStory ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    ) : (
                      <Instagram className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isEn ? "Story Card" : "Story Kartı"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAllToPhotos}
                    disabled={isSavingAllToPhotos || isZipping}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-zinc-950 shadow-[0_6px_24px_rgba(255,255,255,0.16)] transition active:scale-95 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingAllToPhotos || isZipping ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                        {zipProgress
                          ? `${isEn ? "Preparing" : "Hazırlanıyor"} (${zipProgress.done}/${zipProgress.total})`
                          : isEn
                          ? "Preparing..."
                          : "Hazırlanıyor..."}
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        {isEn ? "Save to Photos" : "Fotoğraflara Kaydet"}
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6">
          {/* Editorial Story Hero */}
          <section className="mb-12 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1 font-mono text-[11px] tracking-widest text-zinc-200 uppercase backdrop-blur-xl">
              <Sparkles className="h-3 w-3" />
              {isEn ? "Film Developed!" : "Film Yıkandı!"}
            </div>

            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              {capsule.title}
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
              <strong className="font-medium text-zinc-200">
                {capsule.created_by}
              </strong>{" "}
              {isEn
                ? "hosted this capsule. Every 35mm analog shot is here — tap any print to view it up close."
                : "ev sahipliğinde yakalanan tüm 35mm analog kareler burada. Herhangi bir baskıya dokunup yakından inceleyebilirsin."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-medium text-zinc-200 backdrop-blur-xl">
                <Camera className="h-3.5 w-3.5 text-zinc-400" />
                <span className="font-mono font-semibold text-white">
                  {gallery?.totalPhotos ?? 0}
                </span>
                <span className="text-zinc-400">{isEn ? "Shots" : "Poz"}</span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-medium text-zinc-200 backdrop-blur-xl">
                <Users className="h-3.5 w-3.5 text-zinc-400" />
                <span className="font-mono font-semibold text-white">
                  {gallery?.participantCount ?? 0}
                </span>
                <span className="text-zinc-400">
                  {isEn ? "Guests" : "Katılımcı"}
                </span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-medium text-zinc-200 backdrop-blur-xl">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                <span className="text-zinc-300">
                  {formatTurkishDateTime(capsule.reveal_at)}
                </span>
              </div>
            </div>
          </section>

          {/* Error state */}
          {!loading && error && (
            <div className="mx-auto max-w-md rounded-[28px] border border-white/12 bg-white/[0.05] p-8 text-center backdrop-blur-2xl">
              <p className="text-sm text-zinc-300">{error}</p>
              <button
                type="button"
                onClick={() => loadGallery(0)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Tekrar Dene
              </button>
            </div>
          )}

          {/* Empty roll state */}
          {!loading && !error && photos.length === 0 && (
            <div className="mx-auto max-w-md rounded-[28px] border border-white/12 bg-white/[0.05] p-10 text-center backdrop-blur-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-black/40">
                <Camera className="h-5 w-5 text-zinc-400" />
              </div>
              <h2 className="text-base font-semibold text-white">
                Bu makarada hiç fotoğraf yok
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Yıkanma saatine kadar kimse poz çekmediği için zarf boş çıktı.
              </p>
            </div>
          )}

          {/* ============================================================
              VIEW MODE SWITCHER (DESTELER / TÜM KARELER) + GUEST FILTERS
             ============================================================ */}
          {envelopeOpened && !loading && !error && photos.length > 0 && (
            <div className="mb-8 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.05] p-1 backdrop-blur-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("decks");
                      setOpenedDeckGuestId(null);
                      setActiveIndex(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      viewMode === "decks"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {isEn
                      ? `Decks (${guestDecks.length})`
                      : `Desteler (${guestDecks.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("grid");
                      setOpenedDeckGuestId(null);
                      setActiveIndex(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      viewMode === "grid"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    {isEn
                      ? `All Frames (${photos.length})`
                      : `Tüm Kareler (${photos.length})`}
                  </button>
                </div>

                {viewMode === "decks" && activeDeck && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenedDeckGuestId(null);
                      setActiveIndex(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.08] px-4 py-1.5 text-xs font-semibold text-white transition active:scale-95 hover:bg-white/[0.15]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {isEn ? "Back to All Decks" : "Tüm Destelere Dön"}
                  </button>
                )}
              </div>

              {viewMode === "grid" && guestFilters.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGuestFilter("ALL");
                      setActiveIndex(null);
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedGuestFilter === "ALL"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "border border-white/12 bg-white/[0.05] text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {isEn ? `All (${photos.length})` : `Tümü (${photos.length})`}
                  </button>
                  {guestFilters.map((g) => {
                    const active = selectedGuestFilter === g.guestId;
                    return (
                      <button
                        key={g.guestId}
                        type="button"
                        onClick={() => {
                          setSelectedGuestFilter(g.guestId);
                          setActiveIndex(null);
                        }}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "bg-white text-zinc-950 shadow-sm"
                            : "border border-white/12 bg-white/[0.05] text-zinc-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {g.name} ({g.count})
                      </button>
                    );
                  })}
                </div>
              )}

              {viewMode === "decks" && activeDeck && (
                <div className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 backdrop-blur-xl">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {activeDeck.name}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {activeDeck.photos.length}{" "}
                      {isEn ? "shots in this deck" : "poz bu destede"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenedDeckGuestId(null);
                      setActiveIndex(null);
                    }}
                    className="text-xs font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                  >
                    {isEn ? "Close Deck" : "Desteyi Kapat"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              3D POLAROID DECKS VIEW (STACKED PER GUEST)
             ============================================================ */}
          {envelopeOpened &&
            !loading &&
            !error &&
            viewMode === "decks" &&
            !openedDeckGuestId &&
            guestDecks.length > 0 && (
              <section className="grid grid-cols-1 gap-12 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                {guestDecks.map((deck, dIdx) => {
                  const cover = deck.photos[0];
                  const cardBg =
                    paperTheme === "noir"
                      ? "bg-[#141417] text-zinc-100 ring-1 ring-white/15"
                      : "bg-[#F6F4EF] text-zinc-900 ring-1 ring-black/15";
                  const backBg =
                    paperTheme === "noir"
                      ? "bg-[#1b1b20] ring-1 ring-white/12"
                      : "bg-[#EAE7E0] ring-1 ring-black/15";
                  return (
                    <button
                      key={deck.guestId}
                      type="button"
                      onClick={() => {
                        setOpenedDeckGuestId(deck.guestId);
                        setActiveIndex(null);
                      }}
                      style={{
                        animationDelay: `${Math.min(dIdx * 80, 480)}ms`,
                      }}
                      className="animate-polaroid-in group relative block w-full text-left focus:outline-none"
                    >
                      {/* Stacked backing Polaroid cards (3D fan-out on hover/tap) */}
                      {deck.photos.length > 2 && (
                        <div
                          aria-hidden="true"
                          className={`absolute inset-0 rounded-[6px] ${backBg} translate-x-2 translate-y-2 rotate-[5deg] shadow-xl transition-transform duration-300 ease-out group-hover:translate-x-4 group-hover:rotate-[8deg]`}
                        />
                      )}
                      {deck.photos.length > 1 && (
                        <div
                          aria-hidden="true"
                          className={`absolute inset-0 rounded-[6px] ${backBg} -translate-x-1.5 translate-y-1.5 -rotate-[4deg] shadow-xl transition-transform duration-300 ease-out group-hover:-translate-x-3.5 group-hover:-rotate-[7deg]`}
                        />
                      )}

                      {/* Top Cover Polaroid of the Deck */}
                      <div
                        className={`relative z-10 rounded-[6px] p-3 pb-4 shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-transform duration-300 ease-out group-hover:-translate-y-1.5 ${cardBg}`}
                      >
                        <div className="relative overflow-hidden rounded-[2px] bg-zinc-900">
                          {cover.mediaType === "video" ? (
                            <video
                              src={cover.url}
                              muted
                              playsInline
                              className="aspect-[4/3] w-full object-cover"
                            />
                          ) : (
                            <img
                              src={cover.url}
                              alt={`${deck.name} destesi`}
                              className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                            />
                          )}
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white backdrop-blur-md">
                            <Layers className="h-3 w-3" />
                            {deck.photos.length}{" "}
                            {isEn ? "SHOTS" : "POZ"}
                          </span>
                        </div>

                        <div className="mt-3.5 flex items-end justify-between gap-2 px-1">
                          <div className="min-w-0">
                            <div className="truncate font-serif text-xl italic leading-tight">
                              {deck.name}
                            </div>
                            <div
                              className={`mt-0.5 font-mono text-[10px] tracking-widest uppercase ${
                                paperTheme === "noir"
                                  ? "text-zinc-400"
                                  : "text-zinc-500"
                              }`}
                            >
                              {deck.totalReactions > 0
                                ? `${deck.totalReactions} ${isEn ? "reactions" : "tepki"} · `
                                : ""}
                              {isEn ? "Tap to open deck" : "Desteyi aç"} →
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold ${
                              paperTheme === "noir"
                                ? "bg-white text-zinc-950"
                                : "bg-zinc-900 text-white"
                            }`}
                          >
                            {deck.photos.length}×
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </section>
            )}

          {/* ============================================================
              POLAROID SCRAPBOOK TABLE (TILTED TAPED PRINTS — OPEN DECK OR ALL GRID)
             ============================================================ */}
          {envelopeOpened && !loading && !error && displayedPhotos.length > 0 && (
            <section className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-3">
              {displayedPhotos.map((photo, index) => {
                const tiltClass = POLAROID_TILTS[index % POLAROID_TILTS.length];
                const tapeClass = TAPE_TILTS[index % TAPE_TILTS.length];
                const frameNumber = String(index + 1).padStart(2, "0");
                const isMine = Boolean(myGuestId && photo.guestId === myGuestId);

                return (
                  <article
                    key={photo.id}
                    style={{ animationDelay: `${Math.min(index * 70, 560)}ms` }}
                    className={`animate-polaroid-in group relative ${tiltClass} transition-all duration-300 ease-out sm:hover:z-20 sm:hover:rotate-0 sm:hover:scale-[1.03]`}
                  >
                    {/* Translucent matte masking tape strip at the top */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-3 left-1/2 z-10 h-6 w-20 -translate-x-1/2 ${tapeClass} rounded-[2px] border border-white/20 bg-white/25 shadow-sm backdrop-blur-md`}
                    />

                    {/* Quick save to Photos button on each Polaroid */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadSingle(photo, index);
                      }}
                      disabled={downloadingSingleId === photo.id}
                      aria-label="Fotoğraflara kaydet"
                      className="absolute right-5 top-5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition active:scale-90 hover:bg-black/80 disabled:opacity-50"
                    >
                      {downloadingSingleId === photo.id ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {/* Physical Polaroid Paper Print */}
                    <div
                      className={`block w-full rounded-[6px] p-3 pb-4 text-left shadow-[0_24px_60px_rgba(0,0,0,0.72)] transition-colors duration-300 ${
                        paperTheme === "noir"
                          ? "bg-[#141417] text-zinc-100 ring-1 ring-white/15"
                          : "bg-[#F6F4EF] text-zinc-900 ring-1 ring-black/15"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        className="block w-full text-left focus:outline-none"
                      >
                        {/* Photo / Video frame */}
                        <div className="relative overflow-hidden rounded-[2px] bg-zinc-900">
                          {photo.mediaType === "video" ? (
                            <video
                              src={photo.url}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="aspect-[4/3] w-full object-cover"
                            />
                          ) : (
                            <img
                              src={photo.url}
                              alt={`${photo.guestName} tarafından çekilen fotoğraf`}
                              decoding="async"
                              className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                            />
                          )}
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-white backdrop-blur-md">
                            {photo.mediaType === "video"
                              ? `VİDEO #${frameNumber}`
                              : `EXP #${frameNumber}`}
                          </span>
                        </div>
                      </button>

                      {/* Wide Polaroid caption area */}
                      <div className="mt-3.5 flex items-end justify-between gap-2 px-1">
                        <div className="min-w-0">
                          <div
                            className={`truncate font-serif text-lg italic leading-tight ${
                              paperTheme === "noir"
                                ? "text-zinc-100"
                                : "text-zinc-900"
                            }`}
                          >
                            {photo.caption
                              ? `"${photo.caption}"`
                              : `${photo.guestName}'in objektifinden`}
                          </div>
                          <div
                            className={`mt-0.5 font-mono text-[10px] tracking-widest uppercase ${
                              paperTheme === "noir"
                                ? "text-zinc-400"
                                : "text-zinc-500"
                            }`}
                          >
                            {photo.guestName} · {photo.filmLabel || "35MM FİLM"}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <span
                            className={`font-mono text-xs font-semibold ${
                              paperTheme === "noir"
                                ? "text-zinc-300"
                                : "text-zinc-700"
                            }`}
                          >
                            {formatTurkishTime(photo.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Inline Caption Editor (only for photo's author) */}
                      {editingCaptionPhotoId === photo.id && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSaveCaption(photo.id);
                          }}
                          className="mt-2.5 flex items-center gap-1.5 px-0.5"
                        >
                          <input
                            type="text"
                            maxLength={80}
                            autoFocus
                            value={captionDraft}
                            onChange={(e) => setCaptionDraft(e.target.value)}
                            placeholder="Kısa bir anı notu yaz..."
                            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={savingCaption}
                            className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
                          >
                            Kaydet
                          </button>
                        </form>
                      )}

                      {/* Emoji Reactions + Optional Author Note Button */}
                      <div
                        className={`mt-3 flex items-center justify-between border-t px-0.5 pt-2.5 ${
                          paperTheme === "noir"
                            ? "border-white/10"
                            : "border-zinc-200/80"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {(["❤️", "🔥", "😂"] as const).map((emoji) => {
                            const count = photo.reactions?.[emoji] ?? 0;
                            const reactedByMe = Boolean(
                              photo.myReactions?.includes(emoji)
                            );
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => handleReact(photo.id, emoji)}
                                aria-pressed={reactedByMe}
                                className={`inline-flex min-h-[34px] min-w-[42px] touch-manipulation items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium select-none transition active:scale-90 ${
                                  paperTheme === "noir"
                                    ? reactedByMe
                                      ? "bg-white text-zinc-950 shadow-sm"
                                      : count > 0
                                        ? "bg-white/15 text-white hover:bg-white/20"
                                        : "bg-white/[0.06] text-zinc-300 hover:bg-white/15"
                                    : reactedByMe
                                      ? "bg-zinc-900 text-white shadow-sm"
                                      : count > 0
                                        ? "bg-zinc-900/10 text-zinc-900 hover:bg-zinc-900/15"
                                        : "bg-zinc-900/[0.04] text-zinc-600 hover:bg-zinc-900/10"
                                }`}
                              >
                                <span className="text-sm leading-none">
                                  {emoji}
                                </span>
                                {count > 0 && (
                                  <span className="font-mono text-[11px] font-semibold">
                                    {count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {isMine && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={uploadingVoicePhotoId === photo.id}
                              onClick={() => handleToggleVoiceRecord(photo.id)}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                                recordingVoicePhotoId === photo.id
                                  ? "bg-rose-500 text-white animate-pulse"
                                  : "text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-900"
                              }`}
                            >
                              {recordingVoicePhotoId === photo.id ? (
                                <>
                                  <Square className="h-2.5 w-2.5 fill-white" />
                                  {8 - voiceSeconds}sn
                                </>
                              ) : uploadingVoicePhotoId === photo.id ? (
                                <span>...</span>
                              ) : (
                                <>
                                  <Mic className="h-3 w-3" />
                                  {photo.audioUrl
                                    ? isEn
                                      ? "Re-rec"
                                      : "Ses"
                                    : isEn
                                      ? "Voice"
                                      : "Ses Ekle"}
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingCaptionPhotoId === photo.id) {
                                  setEditingCaptionPhotoId(null);
                                } else {
                                  setCaptionDraft(photo.caption ?? "");
                                  setEditingCaptionPhotoId(photo.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-zinc-500 transition hover:bg-zinc-900/5 hover:text-zinc-900"
                            >
                              <Pencil className="h-3 w-3" />
                              {photo.caption
                                ? isEn
                                  ? "Edit"
                                  : "Düzenle"
                                : isEn
                                  ? "Note"
                                  : "Not Ekle"}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Playable Voice Memory Pill if attached */}
                      {photo.audioUrl && (
                        <button
                          type="button"
                          onClick={() => handleTogglePlayVoice(photo)}
                          className={`mt-2.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                            paperTheme === "noir"
                              ? playingVoicePhotoId === photo.id
                                ? "bg-white text-zinc-950"
                                : "bg-white/10 text-zinc-100 hover:bg-white/15"
                              : playingVoicePhotoId === photo.id
                                ? "bg-zinc-900 text-white"
                                : "bg-zinc-900/[0.06] text-zinc-800 hover:bg-zinc-900/10"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            {playingVoicePhotoId === photo.id ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            {playingVoicePhotoId === photo.id
                              ? isEn
                                ? "Playing voice memory..."
                                : "Sesli anı çalıyor..."
                              : isEn
                                ? "Listen to voice memory"
                                : "Sesli anıyı dinle"}
                          </span>
                          <span className="font-mono text-[10px] opacity-70">
                            35MM AUDIO
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* ============================================================
              35MM DARKROOM LAB REPORT CLIPBOARD (INSPIRED BY REPORT CARD)
             ============================================================ */}
          {!loading && !error && photos.length > 0 && (
            <section className="mx-auto mt-20 max-w-2xl">
              <div className="relative rounded-[28px] border border-white/[0.14] bg-white/[0.05] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:p-8">
                {/* Clipboard top metallic notch */}
                <div
                  aria-hidden="true"
                  className="mx-auto -mt-10 mb-5 flex h-7 w-28 items-center justify-center rounded-full border border-white/20 bg-zinc-900 shadow-lg"
                >
                  <div className="h-1.5 w-12 rounded-full bg-white/30" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08]">
                      <Film className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-mono text-[11px] tracking-widest text-zinc-400 uppercase">
                        {isEn ? "KAPSÜL FILM LAB" : "KAPSÜL BANYO LABORATUVARI"}
                      </div>
                      <h2 className="text-lg font-semibold tracking-tight text-white">
                        {isEn ? "Film Roll Report" : "Film Makarası Raporu"}
                      </h2>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isEn ? "DEVELOPED" : "YIKANDI"}
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-3.5">
                    <div className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                      {isEn ? "TOTAL SHOTS" : "TOPLAM POZ"}
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-white">
                      {photos.length}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-3.5">
                    <div className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                      {isEn ? "GUESTS" : "KATILIMCI"}
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-white">
                      {gallery?.participantCount ?? 0}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-3.5">
                    <div className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                      {isEn ? "FIRST SHOT" : "İLK POZ"}
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-white">
                      {labStats.firstShotTime ?? "—"}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-3.5">
                    <div className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                      {isEn ? "LAST SHOT" : "SON POZ"}
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold text-white">
                      {labStats.lastShotTime ?? "—"}
                    </div>
                  </div>
                </div>

                {labStats.topPhotographer && (
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-zinc-950">
                        <Award className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
                          {isEn ? "PHOTOGRAPHER OF THE NIGHT" : "GECENİN FOTOĞRAFÇISI"}
                        </div>
                        <div className="text-sm font-semibold text-white">
                          {labStats.topPhotographer.name}
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-xs font-semibold text-zinc-100">
                      {labStats.topPhotographer.count} {isEn ? "shots" : "poz"}
                    </span>
                  </div>
                )}

                {labStats.mostReacted && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("grid");
                      setOpenedDeckGuestId(null);
                      setSelectedGuestFilter("ALL");
                      const idx = photos.findIndex(
                        (p) => p.id === labStats.mostReacted?.photo.id
                      );
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                    className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3 text-left transition hover:border-white/30 hover:bg-white/[0.1]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-zinc-900">
                        {labStats.mostReacted.photo.mediaType === "video" ? (
                          <video
                            src={labStats.mostReacted.photo.url}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={labStats.mostReacted.photo.url}
                            alt="Gecenin en beğenilen karesi"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
                          <Trophy className="h-3 w-3 text-white" />
                          {isEn ? "MOST LIKED SHOT" : "GECENİN EN BEĞENİLEN KARESİ"}
                        </div>
                        <div className="truncate text-sm font-semibold text-white">
                          {labStats.mostReacted.photo.guestName}
                          {labStats.mostReacted.photo.caption
                            ? ` · "${labStats.mostReacted.photo.caption}"`
                            : ""}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-zinc-950">
                      {labStats.mostReacted.total} {isEn ? "reactions" : "tepki"}
                    </span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Viral Loop CTA */}
          <section className="mt-14 rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-7 text-center backdrop-blur-2xl sm:p-10">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.08]">
              <Aperture className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {isEn ? "Ready for the next hangout?" : "Bir sonraki buluşma için hazır mısın?"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
              {isEn
                ? "Create your own disposable film capsule in seconds and share it with friends via a single link."
                : "Saniyeler içinde kendi tek kullanımlık film kapsülünü oluştur, arkadaşlarına tek linkle gönder."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_10px_30px_rgba(255,255,255,0.16)] transition active:scale-95 hover:bg-zinc-200"
              >
                <Aperture className="h-4 w-4" />
                {isEn ? "Create Your Own Capsule" : "Kendi Kapsülünü Oluştur"}
              </Link>
              <Link
                href={`/?title=${encodeURIComponent(
                  `${capsule.title.replace(/\s*#\d+$/, "")} #2`
                )}&host=${encodeURIComponent(capsule.created_by)}&shots=${capsule.max_shots}`}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.1] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/40 hover:bg-white/[0.16]"
              >
                <Film className="h-4 w-4 text-zinc-200" />
                {isEn ? "Open Roll #2 (Same Group)" : "Aynı Grupla Yeni Makara Aç"}
              </Link>
              {photos.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={openSlideshow}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/35"
                  >
                    <Tv className="h-4 w-4 text-zinc-200" />
                    {isEn ? "Slideshow (TV Mode)" : "Slayt Gösterisi (TV Modu)"}
                  </button>
                  <button
                    type="button"
                    onClick={openStoryPicker}
                    disabled={isExportingStory}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/35 disabled:opacity-60"
                  >
                    <Instagram className="h-4 w-4 text-zinc-200" />
                    {isEn ? "Create Story Card (9:16)" : "Story Kartı Oluştur (9:16)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportReelsVideo}
                    disabled={isExportingReels}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/35 disabled:opacity-60"
                  >
                    {isExportingReels ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        {isEn
                          ? `Preparing Reels (${reelsProgress}%)`
                          : `Reels Hazırlanıyor (%${reelsProgress})`}
                      </>
                    ) : (
                      <>
                        <Clapperboard className="h-4 w-4 text-zinc-200" />
                        {isEn ? "Night's Reels (Video)" : "Gecenin Reels'i (Video)"}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportContactSheet}
                    disabled={isExportingContactSheet}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/35 disabled:opacity-60"
                  >
                    {isExportingContactSheet ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        {isEn ? "Preparing..." : "Hazırlanıyor..."}
                      </>
                    ) : (
                      <>
                        <LayoutGrid className="h-4 w-4 text-zinc-200" />
                        {isEn ? "35mm Contact Sheet" : "Kontak Baskı (35mm)"}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPhotoBooth}
                    disabled={isExportingBooth}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/35 disabled:opacity-60"
                  >
                    {isExportingBooth ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        {isEn ? "Preparing..." : "Hazırlanıyor..."}
                      </>
                    ) : (
                      <>
                        <Film className="h-4 w-4 text-zinc-200" />
                        {isEn ? "Photo Booth Strip (4x)" : "Photo Booth (4'lü Şerit)"}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAllZip}
                    disabled={isZipping}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-black/40 px-5 py-3.5 text-sm font-semibold text-white transition active:scale-95 hover:border-white/30 disabled:opacity-60"
                  >
                    <FolderArchive className="h-4 w-4 text-zinc-300" />
                    {isEn ? "Download All (ZIP)" : "Tümünü İndir (ZIP)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const imgs = photos
                        .filter((p) => p.mediaType !== "video")
                        .slice(0, 10)
                        .map((p) => p.id);
                      setPrintPhotoIds(imgs);
                      setPrintOrderedId(null);
                      setShowPrintModal(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-5 py-3.5 text-sm font-semibold text-amber-100 transition active:scale-95 hover:border-amber-300/60 hover:bg-amber-400/20"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    {isEn
                      ? "Order Physical Polaroid Prints"
                      : "Fiziksel Polaroid Baskı Sipariş Et"}
                  </button>
                </>
              )}
            </div>
          </section>
        </main>
      </div>

      {/* Physical Polaroid Print Order Modal */}
      {showPrintModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !printSubmitting && setShowPrintModal(false)}
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/85 p-4 backdrop-blur-xl sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-[28px] border border-white/15 bg-zinc-950/95 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {isEn
                    ? "Order Physical Polaroid Prints"
                    : "Fiziksel Polaroid Baskı Siparişi"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isEn
                    ? `Select photos to print (${printPhotoIds.length} selected)`
                    : `Baskıya gönderilecek kareleri seç (${printPhotoIds.length} seçili)`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                aria-label="Kapat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {printOrderedId ? (
              <div className="my-6 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-300" />
                <div className="text-sm font-semibold text-white">
                  {isEn
                    ? "Print Request Received!"
                    : "Baskı Talebin Alındı!"}
                </div>
                <p className="mt-1.5 text-xs text-zinc-300">
                  {isEn
                    ? `Order #${printOrderedId.slice(0, 8)} — we will reach out shortly for shipping & payment.`
                    : `Sipariş #${printOrderedId.slice(0, 8)} — kargo ve ödeme onayı için en kısa sürede iletişime geçeceğiz.`}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="mt-4 rounded-xl bg-white px-5 py-2 text-xs font-semibold text-zinc-950"
                >
                  {isEn ? "Close" : "Kapat"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (printSubmitting) return;
                  if (printPhotoIds.length === 0) {
                    showToast(
                      isEn ? "Select at least 1 photo." : "En az 1 fotoğraf seç.",
                      "error"
                    );
                    return;
                  }
                  setPrintSubmitting(true);
                  try {
                    const res = await fetch("/api/print-order", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        slug: capsule.slug,
                        customerName: printName,
                        contact: printContact,
                        address: printAddress,
                        frameTheme: paperTheme === "noir" ? "dark" : "cream",
                        photoIds: printPhotoIds,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                      showToast(
                        data.error ||
                          (isEn ? "Order failed." : "Sipariş gönderilemedi."),
                        "error"
                      );
                      return;
                    }
                    setPrintOrderedId(data.orderId || "ok");
                    showToast(
                      isEn ? "Print order saved!" : "Baskı talebin alındı!",
                      "success"
                    );
                  } catch {
                    showToast(
                      isEn ? "Connection error." : "Bağlantı hatası.",
                      "error"
                    );
                  } finally {
                    setPrintSubmitting(false);
                  }
                }}
                className="mt-4 flex flex-1 flex-col gap-3 overflow-y-auto pr-0.5"
              >
                <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-black/40 p-2">
                  {photos
                    .filter((p) => p.mediaType !== "video")
                    .map((p) => {
                      const selected = printPhotoIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setPrintPhotoIds((prev) =>
                              selected
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id].slice(0, 20)
                            )
                          }
                          className={`relative aspect-square overflow-hidden rounded-lg border-2 ${
                            selected
                              ? "border-amber-300"
                              : "border-transparent opacity-50 hover:opacity-90"
                          }`}
                        >
                          <img
                            src={p.url}
                            alt={p.guestName}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                </div>

                <input
                  type="text"
                  required
                  value={printName}
                  onChange={(e) => setPrintName(e.target.value)}
                  placeholder={isEn ? "Full Name" : "Ad Soyad"}
                  className="rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/35 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={printContact}
                  onChange={(e) => setPrintContact(e.target.value)}
                  placeholder={
                    isEn
                      ? "Phone or Email (e.g. 05xx...)"
                      : "Telefon veya E-posta (Örn: 05xx...)"
                  }
                  className="rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/35 focus:outline-none"
                />
                <textarea
                  rows={2}
                  required
                  value={printAddress}
                  onChange={(e) => setPrintAddress(e.target.value)}
                  placeholder={
                    isEn ? "Delivery Address (City, Street...)" : "Teslimat Adresi (İl, İlçe, Açık Adres)"
                  }
                  className="rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/35 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={printSubmitting || printPhotoIds.length === 0}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
                >
                  {printSubmitting
                    ? isEn
                      ? "Sending..."
                      : "Gönderiliyor..."
                    : isEn
                      ? `Request ${printPhotoIds.length} Prints`
                      : `${printPhotoIds.length} Baskı Talebi Gönder`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Story Photo Picker & Live 9:16 Preview Modal */}
      {showStoryPicker && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!isExportingStory && !isGeneratingPreview) {
              clearStoryPreview();
              setShowStoryPicker(false);
            }
          }}
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/85 p-4 backdrop-blur-xl sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-[28px] border border-white/15 bg-zinc-950/95 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {storyPreview
                    ? isEn
                      ? "Story Preview"
                      : "Story Önizlemesi"
                    : isEn
                    ? "Create Story Card"
                    : "Story Kartı Oluştur"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {storyPreview
                    ? isEn
                      ? "Switch templates instantly or save your card"
                      : "Şablonu anında değiştirebilir veya kaydedebilirsin"
                    : isEn
                    ? `Select 1 to 6 photos (${selectedStoryIds.length}/6 selected)`
                    : `1 ile 6 fotoğraf seç (${selectedStoryIds.length}/6 seçili)`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearStoryPreview();
                  setShowStoryPicker(false);
                }}
                aria-label={isEn ? "Close" : "Kapat"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Story Template Style Switcher */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
              {STORY_TEMPLATES.map((tpl) => {
                const active = storyTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={isGeneratingPreview}
                    onClick={() => {
                      setStoryTemplate(tpl.id);
                      if (storyPreview) {
                        buildStoryPreview(tpl.id);
                      }
                    }}
                    className={`rounded-xl px-2 py-2 text-center transition ${
                      active
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <div className="text-xs font-semibold">{tpl.label}</div>
                    <div
                      className={`mt-0.5 text-[9px] ${
                        active ? "text-zinc-600" : "text-zinc-500"
                      }`}
                    >
                      {tpl.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* STEP 2: LIVE 9:16 PREVIEW */}
            {storyPreview ? (
              <>
                <div className="relative mt-4 flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/60 p-2">
                  <img
                    src={storyPreview.url}
                    alt="Story kartı önizlemesi"
                    className={`max-h-[52dvh] w-auto rounded-xl object-contain shadow-2xl transition-opacity ${
                      isGeneratingPreview ? "opacity-40" : "opacity-100"
                    }`}
                  />
                  {isGeneratingPreview && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isExportingStory || isGeneratingPreview}
                    onClick={() => clearStoryPreview()}
                    className="flex-1 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.12] disabled:opacity-50"
                  >
                    {isEn ? "Change Photos" : "Fotoğrafları Değiştir"}
                  </button>
                  <button
                    type="button"
                    disabled={isExportingStory || isGeneratingPreview}
                    onClick={handleSaveStoryPreview}
                    className="flex flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.18)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {isExportingStory
                      ? isEn
                        ? "Saving..."
                        : "Kaydediliyor..."
                      : isEn
                      ? "Save / Share"
                      : "Kaydet / Paylaş"}
                  </button>
                </div>
              </>
            ) : (
              /* STEP 1: PHOTO PICKER GRID */
              <>
                <div className="mt-4 grid flex-1 grid-cols-3 gap-2 overflow-y-auto pr-0.5">
                  {photos
                    .filter((p) => p.mediaType !== "video")
                    .map((photo) => {
                      const selIdx = selectedStoryIds.indexOf(photo.id);
                      const isSelected = selIdx !== -1;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => toggleStoryPhoto(photo.id)}
                          className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                            isSelected
                              ? "border-white ring-2 ring-white/30"
                              : "border-white/10 opacity-65 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.guestName}
                            className="h-full w-full object-cover"
                          />
                          <span
                            className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                              isSelected
                                ? "bg-white text-zinc-950 shadow"
                                : "border border-white/40 bg-black/50 text-transparent"
                            }`}
                          >
                            {isSelected ? selIdx + 1 : ""}
                          </span>
                        </button>
                      );
                    })}
                </div>

                <button
                  type="button"
                  onClick={() => buildStoryPreview()}
                  disabled={isGeneratingPreview || selectedStoryIds.length === 0}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_28px_rgba(255,255,255,0.18)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:opacity-50"
                >
                  {isGeneratingPreview ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                      {isEn ? "Preparing Preview..." : "Önizleme Hazırlanıyor..."}
                    </>
                  ) : (
                    <>
                      <Instagram className="h-4 w-4" />
                      {isEn
                        ? `Preview (${selectedStoryIds.length} ${selectedStoryIds.length === 1 ? "Photo" : "Photos"})`
                        : `Önizle (${selectedStoryIds.length} Fotoğraf)`}
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Polaroid Lightbox */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex flex-col bg-black/92 backdrop-blur-2xl"
        >
          <div
            className="flex items-center justify-between px-4 py-4 sm:px-6"
            style={{
              paddingTop: "calc(env(safe-area-inset-top, 0px) + 14px)",
            }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-white">
                  {activePhoto.guestName}
                </span>
                <span className="font-mono text-xs text-zinc-500">
                  {activeIndex + 1} / {displayedPhotos.length}
                </span>
              </div>
              <p className="font-mono text-[11px] text-zinc-400">
                {formatTurkishTime(activePhoto.createdAt)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {hostToken && (
                confirmDeletePhotoId === activePhoto.id ? (
                  <div className="flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-1">
                    <button
                      type="button"
                      disabled={deletingPhotoId === activePhoto.id}
                      onClick={() => handleHostDeletePhoto(activePhoto.id)}
                      className="rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                    >
                      {deletingPhotoId === activePhoto.id
                        ? "..."
                        : isEn
                          ? "Delete"
                          : "Sil"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePhotoId(null)}
                      className="px-1.5 text-[11px] text-zinc-200 hover:text-white"
                    >
                      {isEn ? "Cancel" : "Vazgeç"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePhotoId(activePhoto.id)}
                    aria-label={isEn ? "Delete photo" : "Fotoğrafı sil"}
                    title={
                      isEn
                        ? "Host moderation: delete photo"
                        : "Ev sahibi moderasyonu: fotoğrafı sil"
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )
              )}
              {activePhoto.mediaType !== "video" && (
                <button
                  type="button"
                  onClick={() => handleShareSingleStory(activePhoto)}
                  disabled={isSharingSingleStory}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {isSharingSingleStory
                      ? "..."
                      : isEn
                        ? "Story (9:16)"
                        : "Story'ye At"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadSingle(activePhoto, activeIndex)}
                disabled={downloadingSingleId === activePhoto.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingSingleId === activePhoto.id
                  ? isEn
                    ? "Preparing..."
                    : "Hazırlanıyor..."
                  : isEn
                  ? "Save"
                  : "Kaydet"}
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label={isEn ? "Close" : "Kapat"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-200 transition hover:border-white/35 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pb-8">
            {displayedPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (activeIndex - 1 + displayedPhotos.length) %
                      displayedPhotos.length
                  )
                }
                aria-label="Önceki fotoğraf"
                className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:border-white/35 sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              className={`max-w-2xl rounded-[8px] p-3 pb-6 shadow-[0_30px_100px_rgba(0,0,0,0.9)] ${
                paperTheme === "noir"
                  ? "bg-[#141417] text-zinc-100 ring-1 ring-white/15"
                  : "bg-[#F6F4EF] text-zinc-900"
              }`}
            >
              {activePhoto.mediaType === "video" ? (
                <video
                  src={activePhoto.url}
                  autoPlay
                  loop
                  playsInline
                  controls
                  className="max-h-[68dvh] max-w-full rounded-[2px] object-contain"
                />
              ) : (
                <img
                  src={activePhoto.url}
                  alt={`${activePhoto.guestName} tarafından çekilen fotoğraf`}
                  className="max-h-[68dvh] max-w-full rounded-[2px] object-contain"
                />
              )}
              <div className="mt-3.5 flex items-center justify-between px-1">
                <span
                  className={`font-serif text-lg italic ${
                    paperTheme === "noir" ? "text-zinc-100" : "text-zinc-900"
                  }`}
                >
                  {activePhoto.caption
                    ? `"${activePhoto.caption}"`
                    : `${activePhoto.guestName}'in objektifinden`}
                </span>
                <span
                  className={`font-mono text-xs ${
                    paperTheme === "noir" ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  EXP #{String(activeIndex + 1).padStart(2, "0")} ·{" "}
                  {formatTurkishTime(activePhoto.createdAt)}
                </span>
              </div>
            </div>

            {displayedPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex + 1) % displayedPhotos.length)
                }
                aria-label="Sonraki fotoğraf"
                className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:border-white/35 sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen TV / Cinema Slideshow Modal */}
      {showSlideshow && activeSlide && (
        <div
          ref={slideshowContainerRef}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[75] flex flex-col bg-[#040405] text-white select-none"
        >
          {/* Ambient blurred backdrop from current photo */}
          {activeSlide.mediaType !== "video" && (
            <img
              src={activeSlide.url}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-3xl transition-opacity duration-700"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-black/85" />

          {/* Preload next image */}
          {slideshowPhotos.length > 1 &&
            (() => {
              const nextSlide =
                slideshowPhotos[(slideshowIndex + 1) % slideshowPhotos.length];
              if (nextSlide && nextSlide.mediaType !== "video") {
                return (
                  <img
                    src={nextSlide.url}
                    alt=""
                    aria-hidden="true"
                    className="hidden"
                  />
                );
              }
              return null;
            })()}

          {/* Segmented progress indicator bar */}
          <div className="relative z-10 flex gap-1 px-4 pt-3 sm:px-8 sm:pt-4">
            {slideshowPhotos.map((item, idx) => {
              const curr = slideshowIndex % slideshowPhotos.length;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSlideshowIndex(idx)}
                  aria-label={`${idx + 1}. kareye git`}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      idx < curr
                        ? "w-full bg-white/80"
                        : idx === curr
                          ? "w-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                          : "w-0 bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
                  {capsule.title}
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                  {String((slideshowIndex % slideshowPhotos.length) + 1).padStart(
                    2,
                    "0"
                  )}{" "}
                  / {String(slideshowPhotos.length).padStart(2, "0")}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {capsule.created_by} ev sahipliğinde · 35mm Slayt Gösterisi
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideshowPlaying((p) => !p)}
                aria-label={slideshowPlaying ? "Duraklat" : "Oynat"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition hover:bg-white/20"
              >
                {slideshowPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              {typeof document !== "undefined" &&
                document.fullscreenEnabled && (
                  <button
                    type="button"
                    onClick={toggleSlideshowFullscreen}
                    aria-label={
                      isSlideshowFullscreen ? "Tam ekrandan çık" : "Tam ekran"
                    }
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition hover:bg-white/20 sm:flex"
                  >
                    {isSlideshowFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                )}

              <button
                type="button"
                onClick={closeSlideshow}
                aria-label="Slayt gösterisini kapat"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Cinema Stage */}
          <div className="relative z-10 flex flex-1 items-center justify-center overflow-hidden px-4 pb-6 sm:px-14">
            {slideshowPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSlideshowIndex(
                    (i) =>
                      (i - 1 + slideshowPhotos.length) % slideshowPhotos.length
                  )
                }
                aria-label="Önceki kare"
                className="absolute left-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xl transition hover:bg-black/80 sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              key={activeSlide.id}
              className="flex max-h-full max-w-4xl flex-col items-center rounded-[10px] bg-[#F6F4EF] p-3 pb-5 text-zinc-900 shadow-[0_32px_110px_rgba(0,0,0,0.9)] transition-all duration-500 sm:p-4 sm:pb-6"
            >
              {activeSlide.mediaType === "video" ? (
                <video
                  src={activeSlide.url}
                  autoPlay
                  playsInline
                  muted={false}
                  onEnded={() => {
                    if (slideshowPlaying && slideshowPhotos.length > 1) {
                      setSlideshowIndex((i) => (i + 1) % slideshowPhotos.length);
                    }
                  }}
                  className="max-h-[66dvh] max-w-full rounded-[2px] object-contain"
                />
              ) : (
                <img
                  src={activeSlide.url}
                  alt={activeSlide.guestName}
                  className="max-h-[66dvh] max-w-full rounded-[2px] object-contain"
                />
              )}

              <div className="mt-3 flex w-full items-center justify-between gap-4 px-1">
                <div className="min-w-0">
                  <div className="truncate font-serif text-lg italic text-zinc-900 sm:text-xl">
                    {activeSlide.caption
                      ? `"${activeSlide.caption}"`
                      : activeSlide.guestName}
                  </div>
                  {activeSlide.caption && (
                    <div className="text-xs font-medium text-zinc-500">
                      — {activeSlide.guestName}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right font-mono text-[11px] text-zinc-500 uppercase">
                  <div>{formatTurkishTime(activeSlide.createdAt)}</div>
                  <div>
                    #{String((slideshowIndex % slideshowPhotos.length) + 1).padStart(2, "0")}
                  </div>
                </div>
              </div>
            </div>

            {slideshowPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSlideshowIndex((i) => (i + 1) % slideshowPhotos.length)
                }
                aria-label="Sonraki kare"
                className="absolute right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xl transition hover:bg-black/80 sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
