"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import {
  Aperture,
  BellRing,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Film,
  History,
  KeyRound,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Tv,
  User,
  CalendarClock,
  ArrowLeft,
  X,
} from "lucide-react";
import type { CapsuleRecord, RecentCapsuleEntry } from "@/lib/types";
import {
  computePresetRevealDate,
  formatTurkishDateTime,
  toDateTimeLocalValue,
  type RevealPresetId,
} from "@/lib/time";
import {
  clearRecentCapsules,
  forgetCapsule,
  getRecentCapsules,
  rememberCapsule,
  saveGuestForCapsule,
  saveHostToken,
} from "@/lib/guest";
import { useToast } from "@/components/Toast";
import { AmbientPingPongBg } from "@/components/AmbientPingPongBg";
import { QrCodeCard } from "@/components/QrCodeCard";
import { PwaInstallGuide } from "@/components/PwaInstallGuide";
import { useLanguage } from "@/components/LanguageProvider";
import { downloadPrintableTableCard } from "@/lib/table-card-export";

const SHOT_OPTIONS = [5, 10, 15, 20] as const;

const REVEAL_PRESETS: { id: RevealPresetId; label: string; enLabel: string }[] = [
  { id: "tomorrow_noon", label: "Yarın 12:00", enLabel: "Tomorrow 12:00" },
  { id: "in_6h", label: "6 Saat Sonra", enLabel: "In 6 Hours" },
  { id: "in_12h", label: "12 Saat Sonra", enLabel: "In 12 Hours" },
  { id: "custom", label: "Özel Tarih", enLabel: "Custom Date" },
];

const EVENT_TEMPLATES: {
  id: "wedding" | "birthday" | "trip" | "party";
  emoji: string;
  label: string;
  enLabel: string;
  maxShots: number;
  revealPreset: RevealPresetId;
  frameTheme: "cream" | "dark";
  prompts: string[];
  enPrompts: string[];
}[] = [
  {
    id: "wedding",
    emoji: "💍",
    label: "Düğün",
    enLabel: "Wedding",
    maxShots: 15,
    revealPreset: "tomorrow_noon",
    frameTheme: "cream",
    prompts: ["Gelin & damatla selfie", "Masadaki en komik an", "İlk dans", "Pasta kesimi"],
    enPrompts: ["Selfie with newlyweds", "Funniest table moment", "First dance", "Cake cutting"],
  },
  {
    id: "birthday",
    emoji: "🎂",
    label: "Doğum Günü",
    enLabel: "Birthday",
    maxShots: 10,
    revealPreset: "tomorrow_noon",
    frameTheme: "cream",
    prompts: ["Mumları üflerken", "Doğum günü çocuğuyla", "İlk kadeh", "Gece sonu"],
    enPrompts: ["Blowing candles", "With the birthday star", "First toast", "Late night"],
  },
  {
    id: "trip",
    emoji: "✈️",
    label: "Tatil",
    enLabel: "Trip",
    maxShots: 20,
    revealPreset: "in_12h",
    frameTheme: "cream",
    prompts: ["Yol manzarası", "Grup selfisi", "En iyi yemek", "Gün batımı"],
    enPrompts: ["Road view", "Group selfie", "Best meal", "Sunset"],
  },
  {
    id: "party",
    emoji: "🥂",
    label: "Parti",
    enLabel: "Party",
    maxShots: 10,
    revealPreset: "in_6h",
    frameTheme: "dark",
    prompts: ["Gecenin kombini", "İlk kadeh", "Dans pisti", "Masadaki en komik an"],
    enPrompts: ["Outfit of the night", "First toast", "Dance floor", "Funniest table moment"],
  },
];

export function CreateCapsuleFlow() {
  const router = useRouter();
  const { showToast } = useToast();
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const [title, setTitle] = useState("");
  const [hostName, setHostName] = useState("");
  const [maxShots, setMaxShots] = useState<number>(10);
  const [revealPreset, setRevealPreset] =
    useState<RevealPresetId>("tomorrow_noon");
  const [customRevealLocal, setCustomRevealLocal] = useState<string>(() =>
    toDateTimeLocalValue(computePresetRevealDate("tomorrow_noon"))
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [enablePin, setEnablePin] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [blindMode, setBlindMode] = useState(false);
  const [frameTheme, setFrameTheme] = useState<"cream" | "dark">("cream");
  const [prompts, setPrompts] = useState<string[]>([]);
  const [customPromptInput, setCustomPromptInput] = useState("");
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifySaved, setNotifySaved] = useState(false);
  const [createdPin, setCreatedPin] = useState<string | null>(null);
  const [createdCapsule, setCreatedCapsule] = useState<CapsuleRecord | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [recentCapsules, setRecentCapsules] = useState<RecentCapsuleEntry[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showJoinCodeModal, setShowJoinCodeModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joiningByCode, setJoiningByCode] = useState(false);

  useEffect(() => {
    setRecentCapsules(getRecentCapsules());
  }, [createdCapsule]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qTitle = params.get("title")?.trim();
    const qHost = params.get("host")?.trim();
    const qShots = Number(params.get("shots"));
    if (qTitle) setTitle(qTitle.slice(0, 80));
    if (qHost) setHostName(qHost.slice(0, 50));
    if (
      Number.isFinite(qShots) &&
      SHOT_OPTIONS.includes(qShots as (typeof SHOT_OPTIONS)[number])
    ) {
      setMaxShots(qShots);
    }
    const qCreated = params.get("created")?.trim().toLowerCase();
    if (qCreated) {
      fetch(`/api/capsules/${encodeURIComponent(qCreated)}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.capsule) {
            setCreatedCapsule(data.capsule as CapsuleRecord);
          }
        })
        .catch(() => {});
    }
  }, []);

  const shareUrl = useMemo(() => {
    if (!createdCapsule) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/c/${createdCapsule.slug}`;
    }
    const base = process.env.NEXT_PUBLIC_APP_URL || "";
    return `${base}/c/${createdCapsule.slug}`;
  }, [createdCapsule]);

  const parsedCustomDate = useMemo(() => {
    const d = new Date(customRevealLocal);
    return Number.isNaN(d.getTime())
      ? new Date(Date.now() + 5 * 60 * 1000)
      : d;
  }, [customRevealLocal]);

  function adjustCustomDate(updater: (d: Date) => void) {
    const next = new Date(parsedCustomDate.getTime());
    updater(next);
    setCustomRevealLocal(toDateTimeLocalValue(next));
  }

  function formatCustomDayLabel(date: Date): string {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const startOfTarget = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    ).getTime();
    const diffDays = Math.round((startOfTarget - startOfToday) / 86400000);
    const shortDate = new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "short",
    }).format(date);

    if (diffDays === 0) return `Bugün · ${shortDate}`;
    if (diffDays === 1) return `Yarın · ${shortDate}`;
    return shortDate;
  }

  const previewRevealLabel = useMemo(() => {
    if (revealPreset === "custom") {
      return formatTurkishDateTime(parsedCustomDate.toISOString());
    }
    return formatTurkishDateTime(
      computePresetRevealDate(revealPreset).toISOString()
    );
  }, [revealPreset, parsedCustomDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    const cleanHost = hostName.trim();

    if (!cleanTitle) {
      showToast("Lütfen etkinlik veya kapsül adını yaz.", "error");
      return;
    }

    if (!cleanHost) {
      showToast("Lütfen kendi adını yaz.", "error");
      return;
    }

    let revealDate: Date;
    if (revealPreset === "custom") {
      revealDate = new Date(customRevealLocal);
      if (Number.isNaN(revealDate.getTime())) {
        showToast("Geçerli bir yıkanma tarihi seç.", "error");
        return;
      }
    } else {
      revealDate = computePresetRevealDate(revealPreset);
    }

    if (revealDate.getTime() <= Date.now() + 90 * 1000) {
      showToast("Yıkanma saati en az 2 dakika sonrası olmalıdır.", "error");
      return;
    }

    const cleanPin = enablePin ? pinCode.replace(/\D/g, "").slice(0, 4) : "";
    if (enablePin && cleanPin.length !== 4) {
      showToast("Şifre koruması açıkken 4 haneli rakam gir.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/capsules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          createdBy: cleanHost,
          maxShots,
          revealAt: revealDate.toISOString(),
          pinCode: enablePin ? cleanPin : null,
          blindMode,
          frameTheme,
          prompts,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        showToast(payload.error || "Kapsül oluşturulamadı.", "error");
        return;
      }

      const capsule = payload.capsule as CapsuleRecord;
      saveGuestForCapsule(capsule.slug, cleanHost);
      if (typeof payload.hostToken === "string" && payload.hostToken) {
        saveHostToken(capsule.slug, payload.hostToken);
      }
      rememberCapsule({
        slug: capsule.slug,
        title: capsule.title,
        revealAt: capsule.reveal_at,
        createdBy: capsule.created_by,
      });
      setCreatedPin(enablePin ? cleanPin : null);
      setCreatedCapsule(capsule);
      track("capsule_created", {
        maxShots: capsule.max_shots,
        hasPin: Boolean(enablePin),
        template: activeTemplateId ?? "custom",
      });
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", `/?created=${capsule.slug}`);
      }
      showToast("Kapsül hazır! Arkadaşlarını davet et.", "success");
    } catch {
      showToast("Bağlantı hatası. Lütfen tekrar dene.", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast("Kapsül linki kopyalandı!", "success");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast("Link kopyalanamadı, manuel kopyalayabilirsin.", "error");
    }
  }

  function handleWhatsAppShare() {
    if (!createdCapsule || !shareUrl) return;
    const revealFormatted = formatTurkishDateTime(createdCapsule.reveal_at);
    const pinLine = createdPin ? `\n🔒 Giriş Şifresi: ${createdPin}` : "";
    const inviteText = `📸 "${createdCapsule.title}" için tek kullanımlık dijital kameramız hazır!\n\nUygulama indirmeden hemen katıl, ${createdCapsule.max_shots} pozunu çek. Fotoğraflar ${revealFormatted} tarihinde hep birlikte yıkanacak:${pinLine}\n\n${shareUrl}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  function handleOpenCamera() {
    if (!createdCapsule) return;
    router.push(`/c/${createdCapsule.slug}`);
  }

  function applyEventTemplate(tpl: (typeof EVENT_TEMPLATES)[number]) {
    if (activeTemplateId === tpl.id) {
      setActiveTemplateId(null);
      setMaxShots(10);
      setRevealPreset("tomorrow_noon");
      setFrameTheme("cream");
      setPrompts([]);
      showToast(
        isEn
          ? "Template cleared — custom settings active."
          : "Şablon kaldırıldı — kendi ayarlarını belirleyebilirsin.",
        "success",
        1800
      );
      return;
    }
    setActiveTemplateId(tpl.id);
    setMaxShots(tpl.maxShots);
    setRevealPreset(tpl.revealPreset);
    setFrameTheme(tpl.frameTheme);
    setPrompts(isEn ? tpl.enPrompts : tpl.prompts);
    setShowAdvancedOptions(true);
    showToast(
      isEn
        ? `${tpl.emoji} ${tpl.enLabel} template applied!`
        : `${tpl.emoji} ${tpl.label} şablonu uygulandı!`,
      "success",
      1800
    );
  }

  async function handleSaveNotifyEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!createdCapsule || notifySaving) return;
    const cleanEmail = notifyEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast(
        isEn
          ? "Please enter a valid email address."
          : "Lütfen geçerli bir e-posta adresi gir.",
        "error"
      );
      return;
    }
    setNotifySaving(true);
    try {
      const res = await fetch(
        `/api/capsules/${encodeURIComponent(createdCapsule.slug)}/notify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          data.error ||
            (isEn ? "Could not save email." : "E-posta kaydedilemedi."),
          "error"
        );
        return;
      }
      setNotifySaved(true);
      showToast(
        isEn
          ? "We'll notify you when the film develops!"
          : "Film yıkandığında haber vereceğiz!",
        "success"
      );
    } catch {
      showToast(
        isEn ? "Connection error." : "Bağlantı hatası.",
        "error"
      );
    } finally {
      setNotifySaving(false);
    }
  }

  // ------------------------------------------------------------------
  // Instant Share Screen (Monochrome Editorial Frosted Glass)
  // ------------------------------------------------------------------
  if (createdCapsule) {
    return (
      <div className="relative min-h-dvh w-full">
        <AmbientPingPongBg />

        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-5 py-8">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl">
                <Aperture className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-white">
                Kapsül
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setCreatedCapsule(null);
                setTitle("");
                if (typeof window !== "undefined") {
                  window.history.replaceState({}, "", "/");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.1] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isEn ? "New Capsule" : "Yeni Kapsül"}
            </button>
          </header>

          <main className="my-auto py-8">
            <div className="rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-medium tracking-wide text-zinc-100">
                <Sparkles className="h-3 w-3 text-white" />
                {isEn ? "Capsule Created" : "Kapsül Oluşturuldu"}
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {createdCapsule.title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                {isEn
                  ? "Share this link in your group so everyone can shoot without installing an app."
                  : "Linki grupta paylaş; herkes uygulama indirmeden anı yakalasın."}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/[0.08] bg-black/35 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                    <Film className="h-3 w-3 text-zinc-300" />
                    {isEn ? "Shots / Guest" : "Kişi Başı Poz"}
                  </div>
                  <div className="mt-1.5 font-mono text-base font-semibold text-white">
                    {createdCapsule.max_shots} {isEn ? "shots" : "poz"}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-black/35 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                    <Clock className="h-3 w-3 text-zinc-300" />
                    {isEn ? "Reveal Time" : "Yıkanma Saati"}
                  </div>
                  <div className="mt-1.5 truncate text-sm font-semibold text-white">
                    {formatTurkishDateTime(createdCapsule.reveal_at)}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-white/[0.1] bg-black/45 px-3.5 py-3">
                <span className="truncate font-mono text-xs text-zinc-200">
                  {shareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="shrink-0 rounded-lg bg-white/10 p-1.5 text-white transition hover:bg-white/20"
                  aria-label="Linki kopyala"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-white" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Optional PIN badge on Share Screen */}
              {createdPin && (
                <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                    <Lock className="h-3.5 w-3.5 text-zinc-200" />
                    Kapsül Giriş Şifresi
                  </span>
                  <span className="font-mono text-sm font-bold tracking-[0.25em] text-white">
                    {createdPin}
                  </span>
                </div>
              )}

              {/* Instant Party QR Code */}
              <div className="mt-5 rounded-2xl border border-white/[0.08] bg-black/35 py-4">
                <QrCodeCard url={shareUrl} size={148} />
                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const result = await downloadPrintableTableCard({
                          url: shareUrl,
                          title: createdCapsule.title,
                          hostName: createdCapsule.created_by,
                          maxShots: createdCapsule.max_shots,
                          revealAt: createdCapsule.reveal_at,
                          pinCode: createdPin,
                        });
                        if (result === "downloaded") {
                          showToast("Masa kartı (A5 QR poster) indirildi!", "success");
                        }
                      } catch {
                        showToast("Masa kartı oluşturulamadı.", "error");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium text-zinc-200 transition active:scale-95 hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isEn
                      ? "Download Table Card (QR Poster)"
                      : "Masa Kartı İndir (QR Poster)"}
                  </button>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_30px_rgba(255,255,255,0.16)] transition active:scale-[0.98] hover:bg-zinc-200"
                >
                  <Camera className="h-4 w-4" />
                  {isEn ? "Open Camera" : "Kamerayı Aç"}
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition active:scale-[0.98] hover:border-white/30 hover:bg-white/[0.14]"
                >
                  <MessageCircle className="h-4 w-4" />
                  {isEn ? "Share on WhatsApp" : "WhatsApp'ta Paylaş"}
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/[0.08] bg-black/35 px-5 py-3.5 text-sm font-medium text-zinc-200 transition active:scale-[0.98] hover:border-white/20 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-white" />
                      {isEn ? "Link Copied" : "Link Kopyalandı"}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-zinc-400" />
                      {isEn ? "Copy Link" : "Linki Kopyala"}
                    </>
                  )}
                </button>

                <a
                  href={`/api/capsules/${encodeURIComponent(createdCapsule.slug)}/reminder`}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-transparent px-5 py-3 text-xs font-medium text-zinc-400 transition hover:border-white/15 hover:text-zinc-200"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {isEn
                    ? "Add Reveal Time to Calendar"
                    : "Yıkanma Saatini Takvime Ekle"}
                </a>

                <Link
                  href={`/c/${createdCapsule.slug}/tv`}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-5 py-3 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                >
                  <Tv className="h-3.5 w-3.5" />
                  {isEn
                    ? "Open Live Party TV Screen"
                    : "Canlı Parti Ekranını Aç (TV / Projeksiyon)"}
                </Link>

                {/* Optional Email Notification */}
                <form
                  onSubmit={handleSaveNotifyEmail}
                  className="mt-1 rounded-2xl border border-white/[0.08] bg-black/35 p-3"
                >
                  <div className="mb-1.5 text-[11px] font-medium text-zinc-300">
                    {isEn
                      ? "Notify me by email when developed (optional)"
                      : "Film yıkandığında e-posta ile haber ver (isteğe bağlı)"}
                  </div>
                  {notifySaved ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                      {isEn
                        ? `Reminder saved for ${notifyEmail}`
                        : `${notifyEmail} adresine hatırlatıcı kaydedildi`}
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        type="email"
                        value={notifyEmail}
                        onChange={(e) => setNotifyEmail(e.target.value)}
                        placeholder={isEn ? "you@example.com" : "ornek@mail.com"}
                        className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={notifySaving}
                        className="rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/25 disabled:opacity-50"
                      >
                        {notifySaving ? "..." : isEn ? "Save" : "Kaydet"}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </main>

          <footer className="text-center text-xs text-zinc-500">
            Fotoğraflar yıkanma saatine kadar herkesten gizli kalır.
          </footer>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // View 1: Monochrome Editorial Landing & Capsule Creator Form
  // ------------------------------------------------------------------
  return (
    <div className="relative min-h-dvh w-full">
      <AmbientPingPongBg />

      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-60px)] w-full max-w-md flex-col justify-between px-5 py-6">
        {/* Quick action bar */}
        <header className="flex flex-wrap items-center justify-center gap-2">
          <PwaInstallGuide />
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-xl transition active:scale-95 hover:border-white/35"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{isEn ? "Demo Gallery" : "Örnek Galeri"}</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowJoinCodeModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-xl transition active:scale-95 hover:border-white/30 hover:text-white"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{isEn ? "Join Code" : "Kodla Katıl"}</span>
          </button>
          {recentCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-xl transition active:scale-95 hover:border-white/30 hover:text-white"
            >
              <History className="h-3.5 w-3.5" />
              {isEn
                ? `Capsules (${recentCapsules.length})`
                : `Kapsüllerim (${recentCapsules.length})`}
            </button>
          )}
        </header>

        {/* Main frosted glass form card */}
        <main className="my-auto py-6">
          <div className="mb-6">
            <h1 className="text-[30px] font-semibold leading-[1.12] tracking-tight text-white">
              {isEn ? "Snap the moment, lock the roll," : "Anı çek, filmi kilitle,"}
              <span className="block bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
                {isEn ? "develop it together." : "zamanı gelince yıka."}
              </span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
              {isEn
                ? "No app install, no sign-up. One link for everyone; all 35mm analog shots unlock together at reveal time."
                : "Uygulama yok, hesap yok. Tek linkle herkes katılsın; fotoğraflar belirlediğin saatte hep birlikte açılsın."}
            </p>
          </div>

          {/* 4 Quick Event Templates */}
          <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
            {EVENT_TEMPLATES.map((tpl) => {
              const active = activeTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyEventTemplate(tpl)}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-[11px] font-medium transition active:scale-95 ${
                    active
                      ? "border-white bg-white text-zinc-950 shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span>{tpl.emoji}</span>
                  <span>
                    {isEn ? tpl.enLabel : tpl.label}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-[28px] border border-white/[0.12] bg-white/[0.045] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
          >
            {/* 1. Capsule / Event Name */}
            <div>
              <label
                htmlFor="capsule-title"
                className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300"
              >
                <Film className="h-3.5 w-3.5 text-zinc-400" />
                {isEn ? "Capsule / Event Name" : "Kapsül / Etkinlik Adı"}
              </label>
              <input
                id="capsule-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                placeholder={
                  isEn
                    ? "e.g. Friday Night, Summer Trip"
                    : "Örn: Cuma Gecesi, Çeşme Tatili"
                }
                required
                className="w-full rounded-2xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
              />
            </div>

            {/* 2. Host Name */}
            <div>
              <label
                htmlFor="host-name"
                className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300"
              >
                <User className="h-3.5 w-3.5 text-zinc-400" />
                {isEn ? "Your Name" : "Adın"}
              </label>
              <input
                id="host-name"
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                maxLength={50}
                placeholder={isEn ? "e.g. Efe" : "Örn: Efe"}
                required
                className="w-full rounded-2xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/40 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white/15"
              />
            </div>

            {/* 3. Shot Limit per Guest */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <Camera className="h-3.5 w-3.5 text-zinc-400" />
                  {isEn ? "Shots per Guest" : "Kişi Başı Poz Hakkı"}
                </span>
                <span className="font-mono text-xs text-zinc-300">
                  {maxShots} {isEn ? "shots" : "poz"}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {SHOT_OPTIONS.map((count) => {
                  const selected = maxShots === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setMaxShots(count)}
                      className={`rounded-xl border py-2.5 font-mono text-sm font-semibold transition active:scale-95 ${
                        selected
                          ? "border-white bg-white text-zinc-950 shadow-[0_4px_20px_rgba(255,255,255,0.18)]"
                          : "border-white/[0.1] bg-black/35 text-zinc-400 hover:border-white/25 hover:text-zinc-100"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Reveal Time */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <CalendarClock className="h-3.5 w-3.5 text-zinc-400" />
                  {isEn ? "Film Reveal Time" : "Filmin Yıkanma Saati"}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {previewRevealLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {REVEAL_PRESETS.map((preset) => {
                  const selected = revealPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setRevealPreset(preset.id);
                        if (preset.id === "custom") {
                          setCustomRevealLocal(
                            toDateTimeLocalValue(
                              new Date(Date.now() + 5 * 60 * 1000)
                            )
                          );
                        } else {
                          setCustomRevealLocal(
                            toDateTimeLocalValue(
                              computePresetRevealDate(preset.id)
                            )
                          );
                        }
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition active:scale-[0.98] ${
                        selected
                          ? "border-white bg-white text-zinc-950 shadow-[0_4px_20px_rgba(255,255,255,0.15)]"
                          : "border-white/[0.1] bg-black/35 text-zinc-400 hover:border-white/25 hover:text-zinc-100"
                      }`}
                    >
                      {isEn ? preset.enLabel : preset.label}
                    </button>
                  );
                })}
              </div>

              {revealPreset === "custom" && (
                <div className="mt-3 space-y-2.5 rounded-2xl border border-white/[0.1] bg-black/45 p-3">
                  {/* Day stepper */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        adjustCustomDate((d) => d.setDate(d.getDate() - 1))
                      }
                      aria-label="Önceki gün"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="font-mono text-xs font-medium text-white">
                      {formatCustomDayLabel(parsedCustomDate)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        adjustCustomDate((d) => d.setDate(d.getDate() + 1))
                      }
                      aria-label="Sonraki gün"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Hour & Minute steppers (1-by-1 + direct numeric typing) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          adjustCustomDate((d) => d.setHours(d.getHours() - 1))
                        }
                        aria-label="Saati azalt"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <div className="text-center">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={23}
                          value={String(parsedCustomDate.getHours()).padStart(2, "0")}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!Number.isNaN(val) && val >= 0 && val <= 23) {
                              adjustCustomDate((d) => d.setHours(val));
                            }
                          }}
                          aria-label="Saat"
                          className="w-10 bg-transparent text-center font-mono text-sm font-semibold text-white focus:outline-none"
                        />
                        <div className="text-[9px] uppercase tracking-widest text-zinc-500">
                          Saat
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          adjustCustomDate((d) => d.setHours(d.getHours() + 1))
                        }
                        aria-label="Saati artır"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          adjustCustomDate((d) =>
                            d.setMinutes(d.getMinutes() - 1)
                          )
                        }
                        aria-label="Dakikayı azalt"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <div className="text-center">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={59}
                          value={String(parsedCustomDate.getMinutes()).padStart(2, "0")}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!Number.isNaN(val) && val >= 0 && val <= 59) {
                              adjustCustomDate((d) => d.setMinutes(val));
                            }
                          }}
                          aria-label="Dakika"
                          className="w-10 bg-transparent text-center font-mono text-sm font-semibold text-white focus:outline-none"
                        />
                        <div className="text-[9px] uppercase tracking-widest text-zinc-500">
                          Dakika
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          adjustCustomDate((d) =>
                            d.setMinutes(d.getMinutes() + 1)
                          )
                        }
                        aria-label="Dakikayı artır"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 transition active:scale-90 hover:bg-white/[0.14]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick offset pills */}
                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    {[
                      { label: "+2 dk", mins: 2 },
                      { label: "+5 dk", mins: 5 },
                      { label: "+15 dk", mins: 15 },
                      { label: "+1 saat", mins: 60 },
                    ].map((quick) => (
                      <button
                        key={quick.label}
                        type="button"
                        onClick={() =>
                          setCustomRevealLocal(
                            toDateTimeLocalValue(
                              new Date(
                                Date.now() + (quick.mins * 60 + 59) * 1000
                              )
                            )
                          )
                        }
                        className="flex-1 rounded-lg border border-white/10 bg-white/[0.06] py-1.5 font-mono text-[11px] text-zinc-200 transition active:scale-95 hover:border-white/25 hover:bg-white/[0.14]"
                      >
                        {quick.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Optional 4-digit PIN Protection (Host chooses) */}
            <div className="rounded-2xl border border-white/[0.08] bg-black/30 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" />
                  <div>
                    <div className="text-xs font-medium text-zinc-200">
                      {isEn
                        ? "Access PIN (Optional)"
                        : "Giriş Şifresi (İsteğe Bağlı)"}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {isEn
                        ? "Only guests with the 4-digit PIN can join"
                        : "Sadece 4 haneli şifreyi bilenler katılsın"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enablePin}
                  onClick={() => {
                    setEnablePin((prev) => !prev);
                    if (enablePin) setPinCode("");
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition ${
                    enablePin ? "bg-white" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full transition-transform ${
                      enablePin
                        ? "translate-x-5 bg-zinc-950"
                        : "translate-x-0 bg-zinc-300"
                    }`}
                  />
                </button>
              </div>

              {enablePin && (
                <div className="mt-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinCode}
                    onChange={(e) =>
                      setPinCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="Örn: 2026"
                    className="w-full rounded-xl border border-white/15 bg-black/55 px-4 py-2.5 text-center font-mono text-base font-semibold tracking-[0.4em] text-white placeholder:tracking-normal placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* 6. Extra Capsule Modes (Blind Mode, Frame Theme, Party Prompts) */}
            <div className="rounded-2xl border border-white/[0.08] bg-black/30 p-3.5">
              <button
                type="button"
                onClick={() => setShowAdvancedOptions((s) => !s)}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
                  <div>
                    <div className="text-xs font-medium text-zinc-200">
                      {isEn
                        ? "Capsule Style & Party Mode"
                        : "Kapsül Modu & Parti Ayarları"}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {isEn
                        ? "Blind shooting, dark 35mm frame, photo challenges"
                        : "Kör çekim, siyah 35mm çerçeve, gece görevleri"}
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                  {showAdvancedOptions
                    ? isEn
                      ? "Hide"
                      : "Gizle"
                    : blindMode || frameTheme === "dark" || prompts.length > 0
                      ? isEn
                        ? "Active"
                        : "Aktif"
                      : isEn
                        ? "Optional"
                        : "Opsiyonel"}
                </span>
              </button>

              {showAdvancedOptions && (
                <div className="mt-3.5 space-y-3.5 border-t border-white/10 pt-3.5">
                  {/* Blind Mode */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-zinc-200">
                        {isEn
                          ? "Blind Disposable Mode"
                          : "Kör Çekim Modu (Gerçek Film)"}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {isEn
                          ? "No preview after shutter — shots go straight into the envelope"
                          : "Çekim sonrası önizleme yok; kare doğrudan zarfa gider"}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={blindMode}
                      onClick={() => setBlindMode((prev) => !prev)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition ${
                        blindMode ? "bg-white" : "bg-white/15"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full transition-transform ${
                          blindMode
                            ? "translate-x-5 bg-zinc-950"
                            : "translate-x-0 bg-zinc-300"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Frame Theme */}
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-zinc-200">
                      {isEn ? "Print Frame Theme" : "Baskı Çerçeve Teması"}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFrameTheme("cream")}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-medium transition ${
                          frameTheme === "cream"
                            ? "border-white bg-[#F7F5F0] text-zinc-950"
                            : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        <span className="h-3 w-3 rounded-sm border border-zinc-400 bg-[#F7F5F0]" />
                        {isEn ? "Classic Cream" : "Klasik Krem"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFrameTheme("dark")}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-medium transition ${
                          frameTheme === "dark"
                            ? "border-white bg-zinc-900 text-white ring-1 ring-white/40"
                            : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        <span className="h-3 w-3 rounded-sm border border-zinc-500 bg-zinc-950" />
                        {isEn ? "Dark 35mm" : "Siyah 35mm"}
                      </button>
                    </div>
                  </div>

                  {/* Party Prompts */}
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-200">
                        {isEn ? "Party Photo Challenges" : "Parti Görevleri"}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {prompts.length}/6
                      </span>
                    </div>
                    <p className="mb-2 text-[11px] leading-relaxed text-zinc-400">
                      {isEn
                        ? "Fun shot ideas shown on guests' camera screens. Pick presets, add your own, or leave empty."
                        : "Misafirler kamerayı açtığında ekranda görünen eğlenceli çekim fikirleri. İstersen seç, kendi görevini ekle ya da boş bırak."}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(isEn
                        ? [
                            "Funniest table moment",
                            "Group selfie",
                            "First toast",
                            "Outfit of the night",
                          ]
                        : [
                            "Masadaki en komik an",
                            "Grup selfisi",
                            "İlk kadeh",
                            "Gecenin kombini",
                          ]
                      ).map((preset) => {
                        const active = prompts.includes(preset);
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setPrompts((prev) =>
                                active
                                  ? prev.filter((p) => p !== preset)
                                  : prev.length < 6
                                    ? [...prev, preset]
                                    : prev
                              )
                            }
                            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                              active
                                ? "border-white bg-white text-zinc-950 font-semibold"
                                : "border-white/12 bg-black/40 text-zinc-300 hover:border-white/30"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                    {prompts.length < 6 && (
                      <div className="mt-2 flex gap-1.5">
                        <input
                          type="text"
                          value={customPromptInput}
                          onChange={(e) =>
                            setCustomPromptInput(e.target.value.slice(0, 60))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const clean = customPromptInput.trim();
                              if (clean && !prompts.includes(clean)) {
                                setPrompts((prev) => [...prev, clean].slice(0, 6));
                                setCustomPromptInput("");
                              }
                            }
                          }}
                          placeholder={
                            isEn
                              ? "Add custom challenge..."
                              : "Özel görev ekle (Enter)..."
                          }
                          className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = customPromptInput.trim();
                            if (clean && !prompts.includes(clean)) {
                              setPrompts((prev) => [...prev, clean].slice(0, 6));
                              setCustomPromptInput("");
                            }
                          }}
                          className="rounded-xl border border-white/15 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.15]"
                        >
                          {isEn ? "Add" : "Ekle"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_10px_35px_rgba(255,255,255,0.18)] transition active:scale-[0.98] hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                  Kapsül Hazırlanıyor...
                </>
              ) : (
                <>
                  <Aperture className="h-4 w-4" />
                  {isEn ? "Create Capsule" : "Kapsülü Oluştur"}
                </>
              )}
            </button>

            <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-zinc-400">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span>
                {isEn
                  ? "Your photos stay private. Only people with your secret link (and optional PIN) can access your capsule; photos are never listed publicly or indexed by search engines."
                  : "Fotoğraflarınız size özeldir. Kapsülünüze yalnızca gizli linke (ve varsa giriş şifresine) sahip kişiler erişebilir; içerikler halka açık galerilerde paylaşılmaz ve arama motorlarına kapatılır."}
              </span>
            </div>
          </form>

          {/* Minimal How It Works & SEO FAQ */}
          <section
            aria-label={isEn ? "How Kapsül works" : "Kapsül nasıl çalışır"}
            className="mt-8 space-y-4"
          >
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-3 backdrop-blur-xl">
                <div className="font-mono text-[10px] font-semibold text-zinc-400">
                  01
                </div>
                <div className="mt-1 text-[11px] font-medium text-zinc-200">
                  {isEn ? "Create & Share" : "Kapsül Aç"}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">
                  {isEn ? "Single link or QR" : "Tek link / QR"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-3 backdrop-blur-xl">
                <div className="font-mono text-[10px] font-semibold text-zinc-400">
                  02
                </div>
                <div className="mt-1 text-[11px] font-medium text-zinc-200">
                  {isEn ? "Shoot 35mm" : "35mm Çek"}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">
                  {isEn ? "No app needed" : "Uygulama yok"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-3 backdrop-blur-xl">
                <div className="font-mono text-[10px] font-semibold text-zinc-400">
                  03
                </div>
                <div className="mt-1 text-[11px] font-medium text-zinc-200">
                  {isEn ? "Reveal Together" : "Birlikte Yıka"}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">
                  {isEn ? "Unlocks on time" : "Saatinde açılır"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(isEn
                ? [
                    {
                      title: "7 Film Stocks & Super 8",
                      desc: "Kodak Gold, Portra 400, CineStill 800T, Ilford B&W, Warm Leak & 8s video",
                    },
                    {
                      title: "Live Party TV Board",
                      desc: "Project a real-time slideshow on any TV or projector during the event",
                    },
                    {
                      title: "Photo Booth & Reels",
                      desc: "Export 4-frame strips, 9:16 Stories, Reels & 35mm contact sheets",
                    },
                    {
                      title: "Full ZIP & Table QR",
                      desc: "Download all shots as ZIP and print ready-to-use QR table cards",
                    },
                    {
                      title: "Blind Mode & Voice Notes",
                      desc: "Keep shots hidden until reveal time and attach audio memories",
                    },
                    {
                      title: "Offline Queue & PWA",
                      desc: "Add to home screen; shots safely queue even with weak venue Wi-Fi",
                    },
                  ]
                : [
                    {
                      title: "7 Film Stoku & Super 8",
                      desc: "Kodak Gold, Portra 400, CineStill 800T, Ilford B&W ve 8 sn video",
                    },
                    {
                      title: "Canlı Parti TV Ekranı",
                      desc: "Etkinlik sırasında gelen kareleri TV veya projeksiyona canlı yansıt",
                    },
                    {
                      title: "Photo Booth & Story",
                      desc: "Tek tıkla 4'lü şerit, 9:16 Story, Reels ve 35mm kontak baskı al",
                    },
                    {
                      title: "Tam Kalite ZIP & Masa QR",
                      desc: "Tüm kareleri ZIP indir, masalar için yazdırılabilir QR kartı üret",
                    },
                    {
                      title: "Kör Çekim & Sesli Not",
                      desc: "Fotoğraflar saatine kadar gizli kalsın, karelere sesli anı ekle",
                    },
                    {
                      title: "Çevrimdışı Kuyruk & PWA",
                      desc: "Ana ekrana ekle; zayıf çekimde bile pozlar kaybolmadan kuyrukta bekler",
                    },
                  ]
              ).map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 backdrop-blur-xl"
                >
                  <div className="text-[11px] font-semibold text-zinc-200">
                    {feat.title}
                  </div>
                  <div className="mt-1 text-[10px] leading-relaxed text-zinc-500">
                    {feat.desc}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 backdrop-blur-xl">
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-zinc-300">
                {isEn ? "Frequently Asked Questions" : "Sıkça Sorulan Sorular"}
              </h2>
              <div className="divide-y divide-white/[0.07] text-xs">
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "What is Kapsül?"
                        : "Kapsül (Kapsül Kamera) nedir?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "Kapsül is a shared 35mm disposable digital camera web app for parties, weddings, and hangouts. Everyone shoots with analog film stocks and photos unlock together at reveal time."
                      : "Kapsül; partiler, düğünler, doğum günleri ve arkadaş buluşmaları için tarayıcıda çalışan ortak tek kullanımlık 35mm dijital film kamerasıdır. Herkes anı yakalar, fotoğraflar belirlenen saatte hep birlikte yıkanır."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "Do guests need to download an app?"
                        : "Misafirlerin uygulama indirmesi gerekir mi?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "No. Guests simply scan the QR code or open the link on iPhone or Android, enter their name, and start shooting immediately."
                      : "Hayır. Misafirler QR kodu okutup veya linke tıklayıp iPhone/Android tarayıcısından yalnızca isimlerini yazarak anında çekime başlar; hesap açmak gerekmez."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "Can we download all photos after reveal?"
                        : "Film yıkandıktan sonra tüm fotoğrafları indirebilir miyiz?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "Yes! Once developed, you can save individual Polaroids, export 9:16 Story cards, 4-frame Photo Booth strips, Reels videos, 35mm contact sheets, or download everything as a ZIP."
                      : "Evet! Yıkanma saati geldiğinde kareleri tek tek kaydedebilir, 9:16 Story kartı, 4'lü Photo Booth şeridi, Reels videosu, 35mm kontak baskı veya tümünü ZIP olarak indirebilirsin."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "How does the Live Party TV screen work?"
                        : "Canlı Parti TV Ekranı nasıl çalışır?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "After creating your capsule, open the /tv board on a laptop or smart TV to show incoming event photos in a live darkroom slideshow."
                      : "Kapsülünü oluşturduktan sonra yönetici ekranından Canlı TV (/tv) bağlantısını açıp projeksiyona veya televizyona yansıtabilirsin; gelen kareler canlı olarak ekrana akar."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "Are our event photos private?"
                        : "Etkinlik fotoğraflarımız gizli mi?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "Yes. Capsules are only reachable via their unique link (and optional 4-digit PIN). They are never listed publicly or indexed by search engines."
                      : "Evet. Kapsülüne sadece özel bağlantıya (ve eklediysen 4 haneli şifreye) sahip kişiler girebilir; hiçbir etkinlik halka açık listelenmez ve arama motorlarına kapatılır."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "What happens if venue internet is weak?"
                        : "Mekânda internet zayıfsa fotoğraflar kaybolur mu?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "No. Shots are saved to an offline queue on the guest's phone and automatically upload as soon as connection returns."
                      : "Hayır. Çekilen kareler telefonun çevrimdışı kuyruğunda güvenle saklanır ve internet geldiği anda otomatik olarak kapsüle yüklenir."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "Can guests upload old photos from their gallery?"
                        : "Galeriden eski fotoğraf yüklenebiliyor mu?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "No. To keep the authentic disposable camera feel, Kapsül is live camera only — every shot is captured in the moment."
                      : "Hayır. Gerçek tek kullanımlık kamera ruhunu korumak için Kapsül'de yalnızca anlık canlı çekim yapılır; galeriden eski fotoğraf yüklenemez."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "Can the host remove unwanted photos?"
                        : "Etkinlik sahibi uygunsuz bir kareyi silebilir mi?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "Yes. The capsule creator can delete any photo from the gallery at any time using their host link."
                      : "Evet. Kapsülü oluşturan ev sahibi, yönetici bağlantısı üzerinden galerideki herhangi bir fotoğrafı istediği an silebilir."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "What are the shot and guest limits?"
                        : "Poz hakkı ve misafir sınırı nedir?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "You can set 5 to 20 shots per guest (up to 50 via API) and set reveal time up to 90 days ahead. Anyone with the link can join."
                      : "Kişi başı poz hakkını 5 ile 20 arasında seçebilir, yıkanma saatini 90 güne kadar ileriye ayarlayabilirsin. Linke sahip tüm misafirler katılabilir."}
                  </p>
                </details>
                <details className="group py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-zinc-200 hover:text-white">
                    <span>
                      {isEn
                        ? "How long are photos stored and when are they deleted?"
                        : "Fotoğraflar ne kadar süre saklanır, sonra silinir mi?"}
                    </span>
                    <span className="text-zinc-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {isEn
                      ? "Your capsule gallery stays accessible via its private link until the host permanently deletes it (or individual photos) from the host controls, or upon a KVKK deletion request."
                      : "Kapsül galerisi, ev sahibi yönetici panelinden tek tek kareleri veya tüm kapsülü kalıcı olarak silene kadar (ya da KVKK kapsamında silme talebi iletilene kadar) gizli bağlantısı üzerinden erişilebilir kalır."}
                  </p>
                </details>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Join By Code Modal */}
      {showJoinCodeModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !joiningByCode && setShowJoinCodeModal(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-xl sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] border border-white/15 bg-zinc-950/95 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {isEn ? "Join with Capsule Code" : "Kapsül Koduyla Katıl"}
                </h2>
                <p className="text-xs text-zinc-400">
                  {isEn
                    ? "Enter the short code or paste a capsule link"
                    : "Kısa kapsül kodunu yaz veya linki yapıştır"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowJoinCodeModal(false)}
                aria-label="Kapat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (joiningByCode) return;
                const raw = joinCodeInput.trim();
                const match = raw.match(/\/c\/([a-z0-9-]+)/i);
                const slug = (match ? match[1] : raw)
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "");
                if (!slug || slug.length < 3) {
                  showToast(
                    isEn
                      ? "Please enter a valid capsule code."
                      : "Geçerli bir kapsül kodu yaz.",
                    "error"
                  );
                  return;
                }
                setJoiningByCode(true);
                try {
                  const res = await fetch(
                    `/api/capsules/${encodeURIComponent(slug)}`,
                    { cache: "no-store" }
                  );
                  if (!res.ok) {
                    showToast(
                      isEn
                        ? "Capsule not found. Check the code."
                        : "Bu kodla bir kapsül bulunamadı.",
                      "error"
                    );
                    return;
                  }
                  setShowJoinCodeModal(false);
                  router.push(`/c/${slug}`);
                } catch {
                  showToast(
                    isEn ? "Connection error." : "Bağlantı hatası.",
                    "error"
                  );
                } finally {
                  setJoiningByCode(false);
                }
              }}
              className="mt-4 space-y-3"
            >
              <input
                type="text"
                autoFocus
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder={isEn ? "e.g. 554kzb3" : "Örn: 554kzb3"}
                className="w-full rounded-2xl border border-white/15 bg-black/60 px-4 py-3 text-center font-mono text-base font-semibold tracking-[0.18em] text-white placeholder:tracking-normal placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
              />
              <button
                type="submit"
                disabled={joiningByCode}
                className="w-full rounded-2xl bg-white py-3 text-sm font-semibold text-zinc-950 transition active:scale-95 hover:bg-zinc-200 disabled:opacity-60"
              >
                {joiningByCode
                  ? isEn
                    ? "Checking..."
                    : "Kontrol Ediliyor..."
                  : isEn
                    ? "Open Capsule"
                    : "Kapsüle Gir"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Kapsüllerim (Device History Modal) */}
      {showHistoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowHistoryModal(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-xl sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[76dvh] w-full max-w-sm flex-col rounded-[28px] border border-white/15 bg-zinc-950/95 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {isEn ? "My Capsules" : "Kapsüllerim"}
                </h2>
                <p className="text-xs text-zinc-400">
                  {isEn
                    ? "Recent capsules joined from this device"
                    : "Bu cihazdan katıldığın son kapsüller"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                aria-label="Kapat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 overflow-y-auto pr-0.5">
              {recentCapsules.map((item) => {
                const revealed = Date.now() >= new Date(item.revealAt).getTime();
                return (
                  <div
                    key={item.slug}
                    className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] pr-2.5 transition hover:border-white/25 hover:bg-white/[0.08]"
                  >
                    <Link
                      href={`/c/${item.slug}`}
                      onClick={() => setShowHistoryModal(false)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3 pl-4"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-400">
                          {item.createdBy} · {formatTurkishDateTime(item.revealAt)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${
                          revealed
                            ? "bg-white text-zinc-950"
                            : "border border-white/15 bg-black/50 text-zinc-300"
                        }`}
                      >
                        {revealed
                          ? isEn
                            ? "DEVELOPED"
                            : "YIKANDI"
                          : isEn
                            ? "LOCKED"
                            : "KİLİTLİ"}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        const next = forgetCapsule(item.slug);
                        setRecentCapsules(next);
                        showToast(
                          isEn
                            ? "Removed from My Capsules."
                            : "Kapsül listeden kaldırıldı.",
                          "success"
                        );
                        if (next.length === 0) {
                          setShowHistoryModal(false);
                        }
                      }}
                      aria-label={isEn ? "Remove capsule" : "Kapsülü listeden kaldır"}
                      title={isEn ? "Remove from list" : "Listeden kaldır"}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-zinc-400 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {recentCapsules.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  clearRecentCapsules();
                  setRecentCapsules([]);
                  setShowHistoryModal(false);
                  showToast(
                    isEn
                      ? "Capsule history cleared."
                      : "Kapsül geçmişi temizlendi.",
                    "success"
                  );
                }}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-medium text-zinc-400 transition hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isEn ? "Clear All History" : "Tüm Geçmişi Temizle"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
