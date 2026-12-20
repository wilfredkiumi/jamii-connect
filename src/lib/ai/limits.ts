/**
 * Best-effort per-member limit on AI writing calls, kept in memory per server
 * instance. It stops a stuck button or a script from running up the Bedrock
 * bill; it isn't a security boundary.
 */
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

export function allowAiCall(memberId: string, perHour = 30, now = Date.now()): boolean {
  const recent = (hits.get(memberId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= perHour) {
    hits.set(memberId, recent);
    return false;
  }
  recent.push(now);
  hits.set(memberId, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return true;
}
