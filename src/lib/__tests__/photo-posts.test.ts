import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.fn();
const createPost = vi.fn();
const storePhoto = vi.fn();
const deletePhotos = vi.fn();
vi.mock('@/lib/auth/verify-token', () => ({ getAuthenticatedUser: auth }));
vi.mock('@/lib/db/posts', () => ({ createPost, listPosts: vi.fn() }));
vi.mock('@/lib/ai/moderation', () => ({ screenContent: vi.fn(async () => null), refusal: () => null, flagForReview: vi.fn() }));
vi.mock('@/lib/trust/guard', () => ({ requireTrusted: vi.fn(async () => null) }));
vi.mock('@/lib/photos', async (original) => ({
  ...(await original<typeof import('../photos')>()),
  storePhoto,
  deletePhotos,
}));

const jpeg = (size = 10) => {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return new Blob([bytes], { type: 'image/jpeg' });
};

async function post(photos: Blob[], content = 'Hello') {
  const { POST } = await import('@/app/api/posts/route');
  const form = new FormData();
  form.set('content', content);
  form.append('tags', 'travel');
  photos.forEach((p) => form.append('photos', p, 'p.jpg'));
  return POST(new Request('http://localhost/api/posts', { method: 'POST', body: form }));
}

describe('posts with photos', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    auth.mockResolvedValue({ profile: { id: 'me' } });
    let n = 0;
    storePhoto.mockImplementation(async () => `url-${++n}`);
    createPost.mockResolvedValue({ id: 'post' });
  });

  it('saves photos in order, with the text and tags', async () => {
    expect((await post([jpeg(), jpeg()])).status).toBe(201);
    expect(createPost).toHaveBeenCalledWith({
      content: 'Hello', tags: ['travel'], user_id: 'me', photo_urls: ['url-1', 'url-2'],
    });
  });

  it('allows photos without text', async () => {
    expect((await post([jpeg()], '  ')).status).toBe(201);
  });

  it('refuses bad input before storing anything', async () => {
    expect((await post(Array.from({ length: 5 }, () => jpeg()))).status).toBe(400);
    expect((await post([])).status).toBe(400);
    expect((await post([jpeg(), new Blob(['<svg/>'], { type: 'image/jpeg' })])).status).toBe(415);
    expect((await post([jpeg(1024 * 1024 + 1)])).status).toBe(413);
    auth.mockResolvedValue(null);
    expect((await post([jpeg()])).status).toBe(401);
    expect(storePhoto).not.toHaveBeenCalled();
  });

  it('cleans up the stored photos when one upload fails', async () => {
    storePhoto.mockResolvedValueOnce('kept').mockRejectedValueOnce(new Error('down'));
    expect((await post([jpeg(), jpeg()])).status).toBe(503);
    expect(deletePhotos).toHaveBeenCalledWith(['kept']);
    expect(createPost).not.toHaveBeenCalled();
  });

  it('cleans up the stored photos when the post cannot be saved', async () => {
    createPost.mockRejectedValue(new Error('db down'));
    await expect(post([jpeg()])).rejects.toThrow('db down');
    expect(deletePhotos).toHaveBeenCalledWith(['url-1']);
  });
});
