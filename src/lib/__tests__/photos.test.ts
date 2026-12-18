import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { profileUpdateSchema } from '@/lib/validation/schemas';

const send = vi.fn();
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn(() => ({ send })),
  PutObjectCommand: vi.fn((input) => ({ kind: 'put', input })),
  DeleteObjectCommand: vi.fn((input) => ({ kind: 'delete', input })),
}));
vi.mock('@vercel/functions/oidc', () => ({ awsCredentialsProvider: vi.fn(() => async () => ({})) }));

const CDN = 'https://d123.cloudfront.net';
const KEY = 'avatars/0b5a8c1e-1234-4abc-9def-0123456789ab.jpg';

describe('profile photos', () => {
  beforeEach(() => {
    send.mockReset();
    process.env.AWS_ROLE_ARN = 'arn:aws:iam::123456789012:role/test';
    process.env.PHOTOS_BUCKET = 'jamii-profile-photos-test';
    process.env.PHOTOS_CDN_URL = `${CDN}/`;
  });
  afterEach(() => {
    delete process.env.AWS_ROLE_ARN;
    delete process.env.PHOTOS_BUCKET;
    delete process.env.PHOTOS_CDN_URL;
  });

  it('recognises JPEGs by content', async () => {
    const { isJpeg } = await import('../photos');
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpeg(new TextEncoder().encode('<svg onload="x">'))).toBe(false);
    expect(isJpeg(new Uint8Array())).toBe(false);
  });

  it('stores under a random avatars/ key and returns the CDN URL', async () => {
    const { storePhoto, photoKeyFromUrl } = await import('../photos');
    send.mockResolvedValue({});
    const url = await storePhoto(new Uint8Array([0xff, 0xd8, 0xff]));
    expect(url.startsWith(`${CDN}/avatars/`)).toBe(true);
    expect(photoKeyFromUrl(url)).not.toBeNull();
    expect(send.mock.calls[0][0].input).toMatchObject({ Bucket: 'jamii-profile-photos-test', ContentType: 'image/jpeg' });
  });

  it('only deletes files from our own store', async () => {
    const { deletePhoto } = await import('../photos');
    await deletePhoto(null);
    await deletePhoto('https://example.com/a.jpg');
    await deletePhoto(`${CDN}/avatars/../secret.jpg`);
    expect(send).not.toHaveBeenCalled();
    await deletePhoto(`${CDN}/${KEY}`);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0].input).toEqual({ Bucket: 'jamii-profile-photos-test', Key: KEY });
  });

  it('does not throw when a delete fails', async () => {
    const { deletePhoto } = await import('../photos');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockRejectedValue(new Error('down'));
    await expect(deletePhoto(`${CDN}/${KEY}`)).resolves.toBeUndefined();
  });

  it('members cannot point their photo at another site', () => {
    expect(profileUpdateSchema.parse({ avatar_url: 'https://example.com/a.jpg' })).not.toHaveProperty('avatar_url');
  });
});
