/** Upper bound on any list endpoint's page size, so one request cannot dump a table. */
export const MAX_PAGE_SIZE = 50;

export function pageLimit(raw: string | null, fallback = 20): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), MAX_PAGE_SIZE);
}

export function pageOffset(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}
