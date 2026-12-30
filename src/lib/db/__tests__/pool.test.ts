import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const attachDatabasePool = vi.hoisted(() => vi.fn());
vi.mock('@vercel/functions', () => ({ attachDatabasePool }));

describe('database pool', () => {
  beforeAll(() => vi.stubEnv('DATABASE_URL', 'postgres://user:pass@localhost:5432/jamii'));
  afterAll(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('survives an idle connection being dropped, and is attached to the Vercel function', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { default: pool } = await import('../index');
    // With no listener, emitting 'error' throws, which is what crashed the digest cron.
    expect(() => pool.emit('error', new Error('Connection terminated unexpectedly'), {} as never)).not.toThrow();
    expect(warn).toHaveBeenCalledOnce();
    expect(attachDatabasePool).toHaveBeenCalledWith(pool);
  });
});
