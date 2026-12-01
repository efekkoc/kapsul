"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  CapsuleRecord,
  GuestIdentity,
  HostParticipantStat,
} from "@/lib/types";
import {
  getHostToken,
  getSavedGuestForCapsule,
  isCapsulePinUnlocked,
  markCapsulePinUnlocked,
  rememberCapsule,
  saveGuestForCapsule,
  saveHostToken,
} from "@/lib/guest";
import { GuestOnboardingModal } from "@/components/GuestOnboardingModal";
import { CameraViewfinder } from "@/components/CameraViewfinder";
import { RevealedGallery } from "@/components/RevealedGallery";
import { useToast } from "@/components/Toast";

interface CapsuleRoomProps {
  initialCapsule: CapsuleRecord;
  initialServerNow: string;
}

export function CapsuleRoom({
  initialCapsule,
  initialServerNow,
}: CapsuleRoomProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [capsule, setCapsule] = useState<CapsuleRecord>(initialCapsule);

  const clockOffsetMsRef = useRef<number>(
    new Date(initialServerNow).getTime() - Date.now()
  );

  const revealTimeMs = new Date(capsule.reveal_at).getTime();

  const computeRemainingMs = useCallback(() => {
    const syncedNow = Date.now() + clockOffsetMsRef.current;
    return Math.max(0, revealTimeMs - syncedNow);
  }, [revealTimeMs]);

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    computeRemainingMs()
  );
  const [isRevealed, setIsRevealed] = useState<boolean>(
    () => computeRemainingMs() <= 0
  );

  const [guest, setGuest] = useState<GuestIdentity | null>(null);
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(
    !initialCapsule.has_pin
  );
  const [guestLoaded, setGuestLoaded] = useState(false);
  const [shotsUsed, setShotsUsed] = useState<number>(0);
  const [totalPhotos, setTotalPhotos] = useState<number>(0);
  const [participantCount, setParticipantCount] = useState<number>(0);
  const [participants, setParticipants] = useState<HostParticipantStat[]>([]);

  // Load saved guest identity, host token (?host= transfer support), PIN state & remember capsule
  useEffect(() => {
    let savedHost = getHostToken(capsule.slug);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlHost = params.get("host")?.trim();
      if (urlHost && urlHost.length >= 8) {
        saveHostToken(capsule.slug, urlHost);
        savedHost = urlHost;
        params.delete("host");
        const cleanQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`;
        window.history.replaceState({}, "", cleanUrl);
      }
    }

    const saved = getSavedGuestForCapsule(capsule.slug);
    const unlocked =
      !capsule.has_pin || Boolean(savedHost) || isCapsulePinUnlocked(capsule.slug);

    setGuest(saved);
    setHostToken(savedHost);
    setPinUnlocked(unlocked);
    setGuestLoaded(true);

    rememberCapsule({
      slug: capsule.slug,
      title: capsule.title,
      revealAt: capsule.reveal_at,
      createdBy: capsule.created_by,
    });
  }, [capsule.slug, capsule.title, capsule.reveal_at, capsule.created_by, capsule.has_pin]);

  // Sync guest's exact shot count & server clock from API
  useEffect(() => {
    if (!guest || isRevealed) return;
    let cancelled = false;

    async function syncGuestState() {
      try {
        const hostQs = hostToken
          ? `&hostToken=${encodeURIComponent(hostToken)}`
          : "";
        const res = await fetch(
          `/api/capsules/${encodeURIComponent(
            capsule.slug
          )}?guestId=${encodeURIComponent(guest!.guestId)}${hostQs}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        if (data.serverNow) {
          clockOffsetMsRef.current =
            new Date(data.serverNow).getTime() - Date.now();
        }
        if (data.capsule?.reveal_at && data.capsule.reveal_at !== capsule.reveal_at) {
          setCapsule(data.capsule as CapsuleRecord);
        }
        if (typeof data.guestShotsUsed === "number") {
          setShotsUsed(data.guestShotsUsed);
        }
        if (typeof data.totalPhotos === "number") {
          setTotalPhotos(data.totalPhotos);
        }
        if (typeof data.participantCount === "number") {
          setParticipantCount(data.participantCount);
        }
        if (Array.isArray(data.participants)) {
          setParticipants(data.participants as HostParticipantStat[]);
        }
        if (data.isRevealed) {
          setRemainingMs(0);
          setIsRevealed(true);
        }
      } catch {
        // Non-fatal
      }
    }

    syncGuestState();
    const poll = setInterval(syncGuestState, 15000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [guest, hostToken, capsule.slug, capsule.reveal_at, isRevealed]);

  // Live 1-second countdown ticker with automatic transition to Gallery Mode at zero
  useEffect(() => {
    if (isRevealed) return;

    const tick = () => {
      const next = computeRemainingMs();
      setRemainingMs(next);
      if (next <= 0) {
        setIsRevealed(true);
        showToast("Film yıkandı! Galeri açılıyor...", "info", 3200);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isRevealed, computeRemainingMs, showToast]);

  // Wait for localStorage check before rendering
  if (!guestLoaded) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[#060607]">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-white" />
      </div>
    );
  }

  // If capsule is PIN-protected and user hasn't unlocked it yet (even after reveal!)
  if (capsule.has_pin && !pinUnlocked) {
    return (
      <GuestOnboardingModal
        capsuleSlug={capsule.slug}
        capsuleTitle={capsule.title}
        hostName={capsule.created_by}
        maxShots={capsule.max_shots}
        requiresPin={true}
        onComplete={(chosenName) => {
          markCapsulePinUnlocked(capsule.slug);
          setPinUnlocked(true);
          const saved = saveGuestForCapsule(capsule.slug, chosenName);
          setGuest(saved);
        }}
      />
    );
  }

  // View 3: Revealed Gallery State
  if (isRevealed) {
    return <RevealedGallery capsule={capsule} />;
  }

  // View 2: Disposable Camera Room
  return (
    <>
      {!guest && (
        <GuestOnboardingModal
          capsuleSlug={capsule.slug}
          capsuleTitle={capsule.title}
          hostName={capsule.created_by}
          maxShots={capsule.max_shots}
          requiresPin={Boolean(capsule.has_pin && !pinUnlocked)}
          onComplete={(chosenName) => {
            if (capsule.has_pin) {
              markCapsulePinUnlocked(capsule.slug);
              setPinUnlocked(true);
            }
            const saved = saveGuestForCapsule(capsule.slug, chosenName);
            setGuest(saved);
          }}
        />
      )}

      {guest && (
        <CameraViewfinder
          capsule={capsule}
          guest={guest}
          hostToken={hostToken}
          shotsUsed={shotsUsed}
          totalPhotos={totalPhotos}
          participantCount={participantCount}
          participants={participants}
          remainingMs={remainingMs}
          onShotRecorded={(newShotsUsed) => {
            setShotsUsed((prev) => {
              if (newShotsUsed > prev) {
                setTotalPhotos((t) => t + (newShotsUsed - prev));
                setParticipantCount((p) => Math.max(1, p));
              }
              return newShotsUsed;
            });
          }}
          onCapsuleDeleted={() => {
            router.push("/");
          }}
          onCapsuleUpdated={(updatedCapsule, serverNow) => {
            clockOffsetMsRef.current =
              new Date(serverNow).getTime() - Date.now();
            setCapsule(updatedCapsule);
            const nextRem = Math.max(
              0,
              new Date(updatedCapsule.reveal_at).getTime() -
                new Date(serverNow).getTime()
            );
            setRemainingMs(nextRem);
            if (nextRem <= 0) {
              setIsRevealed(true);
            }
          }}
          onRevealReached={() => {
            setRemainingMs(0);
            setIsRevealed(true);
          }}
        />
      )}
    </>
  );
}
