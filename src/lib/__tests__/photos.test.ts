import { beforeEach, describe, expect, it, vi } from 'vitest';
import { del } from '@vercel/blob';
import { profileUpdateSchema } from '@/lib/validation/schemas';
import { deletePhoto, isJpeg } from '../photos';

vi.mock('@vercel/blob', () => ({ put: vi.fn(), del: vi.fn() }));

describe('profile photos', () => {
  beforeEach(() => {
    vi.mocked(del).mockReset();
  });

  it('recognises JPEGs by content', () => {
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpeg(new TextEncoder().encode('<svg onload="x">'))).toBe(false);
    expect(isJpeg(new Uint8Array())).toBe(false);
  });

  it('only deletes files from our own store', async () => {
    await deletePhoto(null);
    await deletePhoto('https://example.com/a.jpg');
    expect(del).not.toHaveBeenCalled();
    await deletePhoto('https://abc.public.blob.vercel-storage.com/avatars/photo-x.jpg');
    expect(del).toHaveBeenCalledOnce();
  });

  it('does not throw when a delete fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(del).mockRejectedValue(new Error('down'));
    await expect(deletePhoto('https://abc.public.blob.vercel-storage.com/a.jpg')).resolves.toBeUndefined();
  });

  it('members cannot point their photo at another site', () => {
    expect(profileUpdateSchema.parse({ avatar_url: 'https://example.com/a.jpg' })).not.toHaveProperty('avatar_url');
  });
});
