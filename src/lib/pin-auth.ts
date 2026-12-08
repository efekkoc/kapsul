import { createHmac, timingSafeEqual } from "crypto";
import type { NextResponse } from "next/server";

const COOKIE_PREFIX = "kapsul_pin_";
const PIN_COOKIE_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 days

function getPinSecret(): string {
  return (
    process.env.KAPSUL_PIN_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "kapsul-local-pin-secret-key"
  );
}

function cookieNameForSlug(slug: string): string {
  return `${COOKIE_PREFIX}${slug.replace(/[^a-z0-9-]/gi, "").toLowerCase()}`;
}

function signPinGrant(slug: string, pinCode: string): string {
  return createHmac("sha256", getPinSecret())
    .update(`${slug.toLowerCase()}:${pinCode}`)
    .digest("hex");
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const k = part.slice(0, eqIdx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

export function setPinCookie(
  response: NextResponse,
  slug: string,
  pinCode: string
): void {
  const name = cookieNameForSlug(slug);
  const value = signPinGrant(slug, pinCode);
  response.cookies.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PIN_COOKIE_MAX_AGE_SEC,
  });
}

export function hasValidPinCookie(
  request: Request,
  slug: string,
  expectedPin: string | null | undefined
): boolean {
  if (!expectedPin) return true;
  const name = cookieNameForSlug(slug);
  const provided = parseCookieHeader(request.headers.get("cookie"), name);
  if (!provided) return false;

  const expected = signPinGrant(slug, expectedPin);
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
