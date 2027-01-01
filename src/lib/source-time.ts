import { STALE_AFTER_MS } from "./sources";

/** Strict source dates: no Date.UTC rollover of impossible publisher dates. */
export function sourceDateMs(raw: string): number | undefined {
  const compact = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(raw);
  const normalized = compact
    ? `${compact[1]}-${compact[2]}-${compact[3]}T${compact[4]}:${compact[5]}:${compact[6]}Z`
    : raw;
  if (!/^\d{4}(?:-\d{2}(?:-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)?)?)?$/.test(normalized))
    return undefined;
  const iso =
    normalized.length === 4
      ? `${normalized}-01-01`
      : normalized.length === 7
        ? `${normalized}-01`
        : normalized;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== iso.slice(0, 10))
    return undefined;
  return ms;
}

export function evidenceStatus(
  sourceId: string,
  retrievedAt: number,
  refreshing: boolean,
  now: number,
) {
  if (refreshing) return "Refreshing";
  if (!retrievedAt) return "Unavailable";
  return now - retrievedAt >= (STALE_AFTER_MS[sourceId] ?? 0) ? "Stale" : "Current";
}

export function localSourceTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "Unavailable";
  return new Date(ms).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
}

/** TARGET closing calendar, including Good Friday and Easter Monday. */
function targetOpen(date: Date): boolean {
  const year = date.getUTCFullYear();
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = Date.UTC(
    year,
    Math.floor((h + l - 7 * m + 114) / 31) - 1,
    ((h + l - 7 * m + 114) % 31) + 1,
  );
  const day = date.getTime();
  const md = date.toISOString().slice(5, 10);
  return (
    ![0, 6].includes(date.getUTCDay()) &&
    !["01-01", "05-01", "12-25", "12-26"].includes(md) &&
    day !== easter - 2 * 86_400_000 &&
    day !== easter + 86_400_000
  );
}

/** Allow a buffer after the usual 16:00 CET/CEST publication; never invent publication timestamps. */
export function ecbPublicationCheck(
  now: number,
  lastAttemptAt: number,
): { due: boolean; nextAt: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const today = Date.UTC(part("year"), part("month") - 1, part("day"));
  const publication = (day: number) => {
    const probe = day + 12 * 3_600_000;
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Berlin",
        hour: "2-digit",
        hourCycle: "h23",
      }).format(probe),
    );
    return day + (16 - (hour - 12)) * 3_600_000 + 15 * 60_000;
  };
  let latest = today;
  while (!targetOpen(new Date(latest)) || publication(latest) > now) latest -= 86_400_000;
  let next = today;
  while (!targetOpen(new Date(next)) || publication(next) <= now) next += 86_400_000;
  return { due: lastAttemptAt < publication(latest), nextAt: publication(next) };
}
