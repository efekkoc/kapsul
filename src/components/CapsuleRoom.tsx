"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { CapsuleRecord, GuestIdentity } from "@/lib/types";
import {
  getSavedGuestForCapsule,
  rememberCapsule,
  saveGuestForCapsule,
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
  const { showToast } = useToast();

  // Keep server clock offset so countdown stays accurate regardless of local device clock drift
  const clockOffsetMsRef = useRef<number>(
    new Date(initialServerNow).getTime() - Date.now()
  );

  const revealTimeMs = new Date(initialCapsule.reveal_at).getTime();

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
  const [guestLoaded, setGuestLoaded] = useState(false);
  const [shotsUsed, setShotsUsed] = useState<number>(0);

  // Load saved guest identity & remember this capsule in device history
  useEffect(() => {
    const saved = getSavedGuestForCapsule(initialCapsule.slug);
    setGuest(saved);
    setGuestLoaded(true);
    rememberCapsule({
      slug: initialCapsule.slug,
      title: initialCapsule.title,
      revealAt: initialCapsule.reveal_at,
      createdBy: initialCapsule.created_by,
    });
  }, [
    initialCapsule.slug,
    initialCapsule.title,
    initialCapsule.reveal_at,
    initialCapsule.created_by,
  ]);

  // Sync guest's exact shot count & server clock from API whenever guest identity is known
  useEffect(() => {
    if (!guest || isRevealed) return;
    let cancelled = false;

    async function syncGuestState() {
      try {
        const res = await fetch(
          `/api/capsules/${encodeURIComponent(
            initialCapsule.slug
          )}?guestId=${encodeURIComponent(guest!.guestId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        if (data.serverNow) {
          clockOffsetMsRef.current =
            new Date(data.serverNow).getTime() - Date.now();
        }
        if (typeof data.guestShotsUsed === "number") {
          setShotsUsed(data.guestShotsUsed);
        }
        if (data.isRevealed) {
          setRemainingMs(0);
          setIsRevealed(true);
        }
      } catch {
        // Non-fatal; camera remains usable and server enforces on upload
      }
    }

    syncGuestState();
    return () => {
      cancelled = true;
    };
  }, [guest, initialCapsule.slug, isRevealed]);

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

  // View 3: Revealed Gallery State
  if (isRevealed) {
    return <RevealedGallery capsule={initialCapsule} />;
  }

  // Wait for localStorage check before rendering modal/camera
  if (!guestLoaded) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[#0A0A0A]">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-amber-400" />
      </div>
    );
  }

  // View 2: Disposable Camera Room (with zero-friction guest onboarding modal if needed)
  return (
    <>
      {!guest && (
        <GuestOnboardingModal
          capsuleTitle={initialCapsule.title}
          hostName={initialCapsule.created_by}
          maxShots={initialCapsule.max_shots}
          onSubmitName={(chosenName) => {
            const saved = saveGuestForCapsule(initialCapsule.slug, chosenName);
            setGuest(saved);
          }}
        />
      )}

      {guest && (
        <CameraViewfinder
          capsule={initialCapsule}
          guest={guest}
          shotsUsed={shotsUsed}
          remainingMs={remainingMs}
          onShotRecorded={(newShotsUsed) => setShotsUsed(newShotsUsed)}
          onRevealReached={() => {
            setRemainingMs(0);
            setIsRevealed(true);
          }}
        />
      )}
    </>
  );
}
