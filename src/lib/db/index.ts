import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Add your Neon pooled connection string to .env.local ' +
      '(the host should contain "-pooler").'
  );
}

// Neon (and any managed Postgres) requires TLS; local dev does not.
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);

// Serverless functions each get their own pool, so keep it small and let idle
// connections drop quickly — Neon's pooler multiplexes on its side.
const pool = new Pool({
  connectionString,
  ssl: isLocal ? undefined : { rejectUnauthorized: true },
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
});

// Neon can drop a connection while it sits idle in the pool. pg reports that as
// an 'error' event, and with no listener Node treats it as an uncaught exception
// and kills the function. The pool has already discarded the client, so the next
// query just opens a new one.
pool.on('error', (err) => {
  console.warn('[db] idle connection dropped:', err.message);
});

// Keeps a Vercel function awake until idle connections have closed, so it isn't
// suspended while still holding sockets that Neon will drop. No-op elsewhere.
attachDatabasePool(pool);

export default pool;

export async function query<T = unknown>(text: string, params?: unknown[]): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = unknown>(text: string, params?: unknown[]): Promise<T | null> {
  const result = await pool.query(text, params);
  return (result.rows[0] as T) || null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a well-formed UUID. Lookups by a malformed id should be a 404, not a Postgres error. */
export function isUuid(id: string): boolean {
  return UUID_RE.test(id);
}
