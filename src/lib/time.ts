export type RevealPresetId = "tomorrow_noon" | "in_6h" | "in_12h" | "custom";

/**
 * Computes a reveal Date for the quick preset pills.
 */
export function computePresetRevealDate(preset: Exclude<RevealPresetId, "custom">): Date {
  const now = new Date();

  if (preset === "in_6h") {
    return new Date(now.getTime() + 6 * 60 * 60 * 1000);
  }

  if (preset === "in_12h") {
    return new Date(now.getTime() + 12 * 60 * 60 * 1000);
  }

  // "Yarın 12:00" in user's local timezone
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(12, 0, 0, 0);
  return tomorrow;
}

/**
 * Formats a Date into `YYYY-MM-DDTHH:mm` for `<input type="datetime-local">`.
 */
export function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formats a reveal timestamp in natural Turkish (e.g., "25 Kasım, 12:00").
 */
export function formatTurkishDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Formats a photo timestamp (e.g., "23:42").
 */
export function formatTurkishTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Formats remaining milliseconds for the camera HUD countdown.
 * Examples:
 * - >= 24h: "2g 05s 14d"
 * - >= 1h:  "08s 42d"
 * - < 1h:   "14d 32sn"
 * - <= 0:   "00d 00sn"
 */
export function formatCountdownTurkish(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  const totalSeconds = Math.floor(clamped / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (days > 0) {
    return `${days}g ${pad(hours)}s ${pad(minutes)}d`;
  }
  if (hours > 0) {
    return `${pad(hours)}s ${pad(minutes)}d`;
  }
  return `${pad(minutes)}d ${pad(seconds)}sn`;
}
