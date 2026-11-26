import { randomBytes } from "crypto";

// Unambiguous lowercase alphanumeric alphabet (excludes 0, o, 1, l, i)
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

/**
 * Generates a short, URL-friendly, unambiguous capsule slug (e.g. "k7m4x9p2").
 */
export function generateSlug(length = 7): string {
  const bytes = randomBytes(length);
  let slug = "";
  for (let i = 0; i < length; i++) {
    slug += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return slug;
}
