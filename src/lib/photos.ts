import { randomUUID } from 'node:crypto';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/** The browser sends a 512px JPEG (usually under 100 KB), so this is generous. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Every member photo lives here, not only profile photos: the IAM role and
// the CDN are both limited to this folder.
const PREFIX = 'avatars/';

let client: S3Client | null = null;

/**
 * Photos live in a private S3 bucket in the vumi-studio AWS account, served
 * through CloudFront. Vercel assumes an IAM role through OIDC on each
 * request, so no AWS keys are stored in Vercel. The role can only put and
 * delete objects under avatars/.
 */
function s3(): S3Client {
  if (client) return client;
  const roleArn = process.env.AWS_ROLE_ARN;
  if (!roleArn || !process.env.PHOTOS_BUCKET) throw new Error('Photo storage is not configured');
  client = new S3Client({
    region: process.env.PHOTOS_REGION || 'eu-west-2',
    credentials: awsCredentialsProvider({ roleArn }),
  });
  return client;
}

function cdnBase(): string {
  const base = process.env.PHOTOS_CDN_URL;
  if (!base) throw new Error('Photo storage is not configured');
  return base.replace(/\/$/, '');
}

/** Checks the file's own signature, because a Content-Type header can say anything. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** Stores a photo under an unguessable name and returns its public URL. */
export async function storePhoto(bytes: Uint8Array): Promise<string> {
  const key = `${PREFIX}${randomUUID()}.jpg`;
  await s3().send(
    new PutObjectCommand({
      Bucket: process.env.PHOTOS_BUCKET,
      Key: key,
      Body: bytes,
      ContentType: 'image/jpeg',
      // Kept short so a removed or deleted photo stops being served by
      // CloudFront within a day.
      CacheControl: 'public, max-age=86400',
    })
  );
  return `${cdnBase()}/${key}`;
}

/** Returns the S3 key for a URL we issued, or null for anything else. */
export function photoKeyFromUrl(url: string | null | undefined): string | null {
  const base = process.env.PHOTOS_CDN_URL?.replace(/\/$/, '');
  if (!url || !base || !url.startsWith(`${base}/${PREFIX}`)) return null;
  const key = url.slice(base.length + 1);
  return /^avatars\/[0-9a-f-]{36}\.jpg$/.test(key) ? key : null;
}

/**
 * Removes a stored photo. Never throws: by this point the profile no longer
 * uses it, so a failure is logged for clean-up rather than shown to the member.
 */
export async function deletePhoto(url: string | null): Promise<void> {
  const key = photoKeyFromUrl(url);
  if (!key) return;
  try {
    await s3().send(new DeleteObjectCommand({ Bucket: process.env.PHOTOS_BUCKET, Key: key }));
  } catch (err) {
    console.error('[photos] could not delete', { key, error: String(err) });
  }
}

export async function deletePhotos(urls: (string | null)[]): Promise<void> {
  await Promise.all(urls.map(deletePhoto));
}
