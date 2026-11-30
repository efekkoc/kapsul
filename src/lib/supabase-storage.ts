import { getSupabaseAdmin } from "./supabase";

const STORAGE_BUCKET = "kapsul-photos";

/**
 * Ensures the private `kapsul-photos` bucket exists in Supabase Storage.
 * Safe to call repeatedly; no-ops once created.
 */
let bucketEnsured = false;
async function ensureBucket(): Promise<void> {
  if (bucketEnsured) return;
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.storage.getBucket(STORAGE_BUCKET);
  if (!data) {
    await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: false,
      fileSizeLimit: 12 * 1024 * 1024,
      allowedMimeTypes: ["image/webp", "image/jpeg", "video/mp4", "video/webm"],
    });
  }
  bucketEnsured = true;
}

/**
 * Generates a short-lived signed PUT URL directly to Supabase Storage.
 */
export async function createSupabaseSignedUploadUrl(
  key: string
): Promise<string> {
  await ensureBucket();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUploadUrl(key);

  if (error || !data?.signedUrl) {
    throw new Error(
      error?.message || "Supabase Storage yükleme bağlantısı oluşturulamadı."
    );
  }
  return data.signedUrl;
}

/**
 * Generates a short-lived signed GET URL from Supabase Storage (15 min default).
 */
export async function createSupabaseSignedDownloadUrl(
  key: string,
  expiresInSeconds = 900
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(key, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(
      error?.message || "Supabase Storage indirme bağlantısı oluşturulamadı."
    );
  }
  return data.signedUrl;
}

/**
 * Verifies that an uploaded object exists in Supabase Storage.
 */
export async function verifySupabaseObjectExists(key: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const lastSlash = key.lastIndexOf("/");
  const folder = lastSlash >= 0 ? key.slice(0, lastSlash) : "";
  const fileName = lastSlash >= 0 ? key.slice(lastSlash + 1) : key;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(folder, { search: fileName, limit: 5 });

  if (error || !data) return false;
  return data.some((item) => item.name === fileName);
}

/**
 * Deletes a batch of objects from the private Supabase Storage bucket.
 */
export async function deleteSupabaseObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(keys);
  if (error) {
    console.error("Supabase Storage delete error:", error);
  }
}
