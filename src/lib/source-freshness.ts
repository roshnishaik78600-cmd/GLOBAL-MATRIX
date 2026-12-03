import { POLL } from "@/lib/sources-poll";

export type FreshnessInput = { sourceId: string; lastVerifiedAt: number; lastAttemptAt: number };

/**
 * Which sources are due for a refresh when someone opens the app.
 *
 * A source is due only when its newest verified reading is older than the
 * publisher-set interval AND nothing (success or failure) was attempted within
 * that same interval, so a failing source is not hammered by every visitor.
 * The server governor still has the final say and may refuse the run.
 */
export function sourcesDue(rows: FreshnessInput[], now: number): string[] {
  const due = new Set<string>();
  for (const r of rows) {
    const policy = POLL[r.sourceId];
    if (!policy) continue;
    const verifiedStale = r.lastVerifiedAt <= 0 || now - r.lastVerifiedAt >= policy.minIntervalMs;
    const recentlyTried = r.lastAttemptAt > 0 && now - r.lastAttemptAt < policy.minIntervalMs;
    if (verifiedStale && !recentlyTried) due.add(r.sourceId);
  }
  return [...due];
}
