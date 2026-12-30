import { beforeEach, describe, expect, it, vi } from 'vitest';

const listDirectoryShops = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/shops', () => ({ listDirectoryShops }));
vi.mock('@/lib/db/services', () => ({ listServices: async () => [] }));
vi.mock('@/lib/db/jobs', () => ({ listJobs: async () => [] }));

import { getShopDirectory } from '../directory';

describe('shop directory when the database fails', () => {
  beforeEach(() => {
    listDirectoryShops.mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('fails for saved pages, so an empty town is never saved', async () => {
    await expect(getShopDirectory({ strict: true })).rejects.toThrow('down');
  });

  it('still shows the rest of a page made on request', async () => {
    expect((await getShopDirectory()).directory).toEqual([]);
  });
});
