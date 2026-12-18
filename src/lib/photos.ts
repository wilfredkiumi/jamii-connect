import { del, put } from '@vercel/blob';

/** The browser sends a 512px JPEG (usually under 100 KB), so this is generous. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** Checks the file's own signature, because a Content-Type header can say anything. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** Stores a photo under an unguessable name and returns its public URL. */
export async function storePhoto(bytes: Uint8Array): Promise<string> {
  const { url } = await put('avatars/photo.jpg', Buffer.from(bytes), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'image/jpeg',
  });
  return url;
}

/**
 * Removes a stored photo. Never throws: by this point the profile no longer
 * uses it, so a failure is logged for clean-up rather than shown to the member.
 */
export async function deletePhoto(url: string | null): Promise<void> {
  if (!url || !new URL(url).hostname.endsWith('.public.blob.vercel-storage.com')) return;
  try {
    await del(url);
  } catch (err) {
    console.error('[photos] could not delete', { url, error: String(err) });
  }
}
