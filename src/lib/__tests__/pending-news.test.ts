import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyPendingNews, rememberSignupNews } from '../pending-news';

const store = new Map<string, string>();
const fetchMock = vi.fn();

beforeEach(() => {
  store.clear();
  fetchMock.mockReset().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('news emails yes from sign-up', () => {
  it('is saved once, at the first sign-in with the same address', async () => {
    rememberSignupNews('Ama@Example.com ', true);
    await applyPendingNews('ama@example.com');
    await applyPendingNews('ama@example.com');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ subscribed: true, source: 'signup_web' });
  });

  it('never opts in someone else on the same computer', async () => {
    rememberSignupNews('ama@example.com', true);
    await applyPendingNews('kofi@example.com');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends nothing when the box was left unticked, even after an earlier yes', async () => {
    rememberSignupNews('ama@example.com', true);
    rememberSignupNews('ama@example.com', false);
    await applyPendingNews('ama@example.com');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the yes when saving fails, and drops it after 30 days', async () => {
    vi.useFakeTimers();
    rememberSignupNews('ama@example.com', true);
    fetchMock.mockResolvedValueOnce({ ok: false });
    await applyPendingNews('ama@example.com');
    expect(store.size).toBe(1);
    vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000);
    await applyPendingNews('ama@example.com');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(store.size).toBe(0);
  });
});
