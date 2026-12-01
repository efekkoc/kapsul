import type { GuestIdentity, RecentCapsuleEntry } from "./types";

const GLOBAL_GUEST_ID_KEY = "kapsul_guest_id_v1";
const RECENT_CAPSULES_KEY = "kapsul_recent_capsules_v1";

function capsuleGuestNameKey(slug: string): string {
  return `kapsul_guest_name_${slug}`;
}

function capsuleHostTokenKey(slug: string): string {
  return `kapsul_host_token_${slug}`;
}

function capsulePinUnlockedKey(slug: string): string {
  return `kapsul_pin_ok_${slug}`;
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback RFC4122 v4 generator for older mobile webviews
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Gets or creates a persistent anonymous guest UUID in localStorage.
 */
export function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return "";
  try {
    let existing = window.localStorage.getItem(GLOBAL_GUEST_ID_KEY);
    if (!existing || existing.length < 8) {
      existing = generateUuid();
      window.localStorage.setItem(GLOBAL_GUEST_ID_KEY, existing);
    }
    return existing;
  } catch {
    return generateUuid();
  }
}

/**
 * Reads the saved guest identity for a specific capsule slug.
 * Returns null if the guest has not entered their name for this capsule yet.
 */
export function getSavedGuestForCapsule(slug: string): GuestIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const guestName = window.localStorage.getItem(capsuleGuestNameKey(slug));
    if (!guestName || !guestName.trim()) {
      return null;
    }
    const guestId = getOrCreateGuestId();
    return {
      guestId,
      guestName: guestName.trim(),
    };
  } catch {
    return null;
  }
}

/**
 * Persists the guest's chosen display name for a specific capsule slug.
 */
export function saveGuestForCapsule(slug: string, name: string): GuestIdentity {
  const cleaned = name.trim().slice(0, 40);
  const guestId = getOrCreateGuestId();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(capsuleGuestNameKey(slug), cleaned);
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }
  return {
    guestId,
    guestName: cleaned,
  };
}

/**
 * Reads the list of recently created or joined capsules saved on this device.
 */
export function getRecentCapsules(): RecentCapsuleEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_CAPSULES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentCapsuleEntry[]) : [];
  } catch {
    return [];
  }
}

/**
 * Records a capsule into this device's "Kapsüllerim" history (max 15 items).
 */
export function rememberCapsule(entry: {
  slug: string;
  title: string;
  revealAt: string;
  createdBy: string;
}): void {
  if (typeof window === "undefined") return;
  try {
    const current = getRecentCapsules().filter((c) => c.slug !== entry.slug);
    const updated: RecentCapsuleEntry[] = [
      {
        ...entry,
        visitedAt: new Date().toISOString(),
      },
      ...current,
    ].slice(0, 15);
    window.localStorage.setItem(RECENT_CAPSULES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Removes a capsule from this device's "Kapsüllerim" history.
 */
export function forgetCapsule(slug: string): RecentCapsuleEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const next = getRecentCapsules().filter((c) => c.slug !== slug);
    window.localStorage.setItem(RECENT_CAPSULES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return getRecentCapsules();
  }
}

/**
 * Clears all saved capsules from this device's "Kapsüllerim" history.
 */
export function clearRecentCapsules(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_CAPSULES_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveHostToken(slug: string, token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(capsuleHostTokenKey(slug), token);
    window.localStorage.setItem(capsulePinUnlockedKey(slug), "1");
  } catch {
    // Ignore
  }
}

export function getHostToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(capsuleHostTokenKey(slug));
  } catch {
    return null;
  }
}

export function markCapsulePinUnlocked(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(capsulePinUnlockedKey(slug), "1");
  } catch {
    // Ignore
  }
}

export function isCapsulePinUnlocked(slug: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(capsulePinUnlockedKey(slug)) === "1";
  } catch {
    return false;
  }
}
