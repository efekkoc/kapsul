import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let cachedR2Client: S3Client | null = null;

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error(
      "Cloudflare R2 ortam değişkenleri eksik: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY ve R2_BUCKET_NAME tanımlanmalıdır."
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

function getR2Client(): { client: S3Client; bucketName: string } {
  const { accountId, accessKeyId, secretAccessKey, bucketName } = getR2Config();

  if (!cachedR2Client) {
    cachedR2Client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  return { client: cachedR2Client, bucketName };
}

/**
 * Generates a short-lived Presigned PUT URL for direct browser-to-R2 uploads.
 */
export async function createPresignedUploadUrl(params: {
  key: string;
  contentType: "image/webp" | "image/jpeg" | "video/mp4" | "video/webm";
  contentLength: number;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucketName } = getR2Client();

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
    CacheControl: "private, max-age=31536000, immutable",
  });

  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 120,
  });
}

/**
 * Generates a short-lived Presigned GET URL for viewing/downloading a revealed photo.
 */
export async function createPresignedDownloadUrl(params: {
  key: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucketName } = getR2Client();

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: params.key,
  });

  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 900, // 15 minutes
  });
}

/**
 * Verifies that an uploaded object actually exists in R2 before recording it in Supabase.
 */
export async function verifyR2ObjectExists(key: string): Promise<boolean> {
  const { client, bucketName } = getR2Client();

  try {
    await client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
    return true;
  } catch {
    return false;
  }
}
