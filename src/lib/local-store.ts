import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { CapsuleRecord, PhotoRecord } from "./types";
import { generateSlug } from "./slug";

interface StoredCapsuleRecord extends CapsuleRecord {
  pin_code?: string | null;
  host_token?: string | null;
}

interface LocalDbSchema {
  capsules: StoredCapsuleRecord[];
  photos: PhotoRecord[];
}

const DATA_ROOT = path.join(process.cwd(), ".kapsul-local-data");
const DB_FILE = path.join(DATA_ROOT, "db.json");
const UPLOADS_ROOT = path.join(DATA_ROOT, "uploads");

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim()
  );
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(UPLOADS_ROOT, { recursive: true });
}

async function readDb(): Promise<LocalDbSchema> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalDbSchema;
    return {
      capsules: Array.isArray(parsed.capsules) ? parsed.capsules : [],
      photos: Array.isArray(parsed.photos) ? parsed.photos : [],
    };
  } catch {
    return { capsules: [], photos: [] };
  }
}

async function writeDb(db: LocalDbSchema): Promise<void> {
  await ensureDirs();
  const tmpFile = `${DB_FILE}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpFile, DB_FILE);
}

function resolveSafeUploadPath(r2Key: string): string {
  const normalized = r2Key.replace(/^\/+/, "");
  if (normalized.includes("..") || !normalized.startsWith("capsules/")) {
    throw new Error("Geçersiz dosya yolu.");
  }
  const fullPath = path.resolve(UPLOADS_ROOT, normalized);
  if (!fullPath.startsWith(path.resolve(UPLOADS_ROOT))) {
    throw new Error("Geçersiz dosya yolu.");
  }
  return fullPath;
}

export async function localCreateCapsule(input: {
  title: string;
  createdBy: string;
  maxShots: number;
  revealAtIso: string;
  pinCode?: string | null;
  hostToken: string;
  blindMode?: boolean;
  frameTheme?: "cream" | "dark";
  prompts?: string[];
}): Promise<CapsuleRecord> {
  const db = await readDb();
  let slug = generateSlug(7);
  while (db.capsules.some((c) => c.slug === slug)) {
    slug = generateSlug(7);
  }

  const record: StoredCapsuleRecord = {
    id: randomUUID(),
    slug,
    title: input.title,
    max_shots: input.maxShots,
    reveal_at: input.revealAtIso,
    created_by: input.createdBy,
    created_at: new Date().toISOString(),
    pin_code: input.pinCode ?? null,
    host_token: input.hostToken,
    has_pin: Boolean(input.pinCode),
    blind_mode: Boolean(input.blindMode),
    frame_theme: input.frameTheme === "dark" ? "dark" : "cream",
    prompts: Array.isArray(input.prompts) ? input.prompts : [],
  };

  db.capsules.push(record);
  await writeDb(db);
  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    max_shots: record.max_shots,
    reveal_at: record.reveal_at,
    created_by: record.created_by,
    created_at: record.created_at,
    has_pin: Boolean(record.pin_code),
    blind_mode: record.blind_mode,
    frame_theme: record.frame_theme,
    prompts: record.prompts,
  };
}

export async function localGetCapsuleBySlug(
  slug: string
): Promise<StoredCapsuleRecord | null> {
  const db = await readDb();
  const found = db.capsules.find((c) => c.slug === slug);
  if (!found) return null;
  return {
    ...found,
    has_pin: Boolean(found.pin_code),
  };
}

export async function localUpdateCapsuleRevealAt(input: {
  slug: string;
  hostToken: string;
  newRevealAtIso: string;
}): Promise<CapsuleRecord | null> {
  const db = await readDb();
  const found = db.capsules.find((c) => c.slug === input.slug);
  if (!found) return null;
  if (!found.host_token || found.host_token !== input.hostToken) {
    throw new Error("FORBIDDEN_HOST");
  }
  found.reveal_at = input.newRevealAtIso;
  await writeDb(db);
  return {
    id: found.id,
    slug: found.slug,
    title: found.title,
    max_shots: found.max_shots,
    reveal_at: found.reveal_at,
    created_by: found.created_by,
    created_at: found.created_at,
    has_pin: Boolean(found.pin_code),
  };
}

export async function localGetCapsuleById(
  id: string
): Promise<CapsuleRecord | null> {
  const db = await readDb();
  return db.capsules.find((c) => c.id === id) ?? null;
}

export async function localGetPhotoStats(
  capsuleId: string,
  guestId: string | null
): Promise<{
  totalPhotos: number;
  participantCount: number;
  guestShotsUsed: number;
  recentActivity: { guestName: string; createdAt: string }[];
}> {
  const db = await readDb();
  const rows = db.photos.filter((p) => p.capsule_id === capsuleId);
  const uniqueGuests = new Set(rows.map((r) => r.guest_id));
  const guestShotsUsed = guestId
    ? rows.filter((r) => r.guest_id === guestId).length
    : 0;
  const recentActivity = [...rows]
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
    .slice(0, 6)
    .map((r) => ({ guestName: r.guest_name, createdAt: r.created_at }));
  return {
    totalPhotos: rows.length,
    participantCount: uniqueGuests.size,
    guestShotsUsed,
    recentActivity,
  };
}

export async function localInsertPhoto(input: {
  capsuleId: string;
  guestId: string;
  guestName: string;
  r2Key: string;
  caption?: string | null;
}): Promise<{ photo: PhotoRecord; shotsUsed: number; maxShots: number }> {
  const db = await readDb();
  const capsule = db.capsules.find((c) => c.id === input.capsuleId);
  if (!capsule) {
    throw new Error("CAPSULE_NOT_FOUND");
  }
  if (Date.now() >= new Date(capsule.reveal_at).getTime()) {
    throw new Error("CAPSULE_ALREADY_REVEALED");
  }
  const existingGuestShots = db.photos.filter(
    (p) => p.capsule_id === input.capsuleId && p.guest_id === input.guestId
  ).length;
  if (existingGuestShots >= capsule.max_shots) {
    throw new Error("SHOT_LIMIT_REACHED");
  }

  const photo: PhotoRecord = {
    id: randomUUID(),
    capsule_id: input.capsuleId,
    guest_id: input.guestId,
    guest_name: input.guestName,
    r2_key: input.r2Key,
    caption: input.caption ?? null,
    created_at: new Date().toISOString(),
  };

  db.photos.push(photo);
  await writeDb(db);

  return {
    photo,
    shotsUsed: existingGuestShots + 1,
    maxShots: capsule.max_shots,
  };
}

export async function localListPhotos(
  capsuleId: string
): Promise<PhotoRecord[]> {
  const db = await readDb();
  return db.photos
    .filter((p) => p.capsule_id === capsuleId)
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
}

export async function localUpdatePhotoMeta(input: {
  photoId: string;
  guestId?: string;
  caption?: string;
  audioR2Key?: string;
  reactionEmoji?: string;
}): Promise<{
  id: string;
  caption: string | null;
  audio_r2_key: string | null;
  reactions: Record<string, number>;
  myReactions: string[];
} | null> {
  const db = await readDb();
  const photo = db.photos.find((p) => p.id === input.photoId);
  if (!photo) return null;

  if (typeof input.caption === "string") {
    if (!input.guestId || photo.guest_id !== input.guestId) {
      throw new Error("FORBIDDEN_CAPTION");
    }
    photo.caption = input.caption.trim().slice(0, 80) || null;
  }

  if (typeof input.audioR2Key === "string") {
    if (!input.guestId || photo.guest_id !== input.guestId) {
      throw new Error("FORBIDDEN_CAPTION");
    }
    photo.audio_r2_key = input.audioR2Key.trim() || null;
  }

  const raw = (photo.reactions ?? {}) as Record<string, unknown>;
  const byGuest: Record<string, string[]> =
    raw._byGuest && typeof raw._byGuest === "object"
      ? { ...(raw._byGuest as Record<string, string[]>) }
      : {};

  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k !== "_byGuest" && typeof v === "number") {
      counts[k] = v;
    }
  }

  if (input.reactionEmoji && input.guestId) {
    const mine = new Set(byGuest[input.guestId] ?? []);
    if (mine.has(input.reactionEmoji)) {
      mine.delete(input.reactionEmoji);
      counts[input.reactionEmoji] = Math.max(
        0,
        (counts[input.reactionEmoji] ?? 1) - 1
      );
    } else {
      mine.add(input.reactionEmoji);
      counts[input.reactionEmoji] = (counts[input.reactionEmoji] ?? 0) + 1;
    }
    byGuest[input.guestId] = Array.from(mine);
    photo.reactions = {
      ...counts,
      _byGuest: byGuest,
    } as unknown as Record<string, number>;
  }

  await writeDb(db);
  return {
    id: photo.id,
    caption: photo.caption ?? null,
    audio_r2_key: photo.audio_r2_key ?? null,
    reactions: counts,
    myReactions: input.guestId ? byGuest[input.guestId] ?? [] : [],
  };
}

export async function localSaveUploadBytes(
  r2Key: string,
  bytes: Buffer
): Promise<void> {
  const fullPath = resolveSafeUploadPath(r2Key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, bytes);
}

export async function localUploadExists(r2Key: string): Promise<boolean> {
  try {
    const fullPath = resolveSafeUploadPath(r2Key);
    await fs.access(fullPath);
    return true;
  } catch {
    return false;
  }
}

export async function localReadUploadBytes(r2Key: string): Promise<Buffer> {
  const fullPath = resolveSafeUploadPath(r2Key);
  return fs.readFile(fullPath);
}

export async function localDeleteCapsule(input: {
  slug: string;
  hostToken: string;
}): Promise<boolean> {
  const db = await readDb();
  const idx = db.capsules.findIndex((c) => c.slug === input.slug);
  if (idx === -1) return false;

  const target = db.capsules[idx];
  if (!target.host_token || target.host_token !== input.hostToken) {
    throw new Error("FORBIDDEN_HOST");
  }

  const capsulePhotos = db.photos.filter((p) => p.capsule_id === target.id);
  for (const photo of capsulePhotos) {
    try {
      const fullPath = resolveSafeUploadPath(photo.r2_key);
      await fs.unlink(fullPath);
    } catch {
      // Ignore missing local files
    }
  }

  db.photos = db.photos.filter((p) => p.capsule_id !== target.id);
  db.capsules.splice(idx, 1);
  await writeDb(db);
  return true;
}

export async function localDeletePhoto(input: {
  photoId: string;
  hostToken: string;
}): Promise<boolean> {
  const db = await readDb();
  const idx = db.photos.findIndex((p) => p.id === input.photoId);
  if (idx === -1) return false;

  const photo = db.photos[idx];
  const capsule = db.capsules.find((c) => c.id === photo.capsule_id);
  if (!capsule || !capsule.host_token || capsule.host_token !== input.hostToken) {
    throw new Error("FORBIDDEN_HOST");
  }

  try {
    const fullPath = resolveSafeUploadPath(photo.r2_key);
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing local files
  }

  db.photos.splice(idx, 1);
  await writeDb(db);
  return true;
}
