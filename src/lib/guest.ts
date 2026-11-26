import type { GuestIdentity } from "./types";

const GLOBAL_GUEST_ID_KEY = "kapsul_guest_id_v1";

function capsuleGuestNameKey(slug: string): string {
  return `kapsul_guest_name_${slug}`;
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
