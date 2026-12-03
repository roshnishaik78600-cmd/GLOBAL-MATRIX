import type { MacroReading, AttentionPoint } from "@/hooks/use-verified-data";

export const GDP_GROWTH_SERIES = "NY.GDP.MKTP.KD.ZG";

/** The World Bank publishes this series in percentage units, not fractions. */
export function reportedPercent(value: number, digits = 1): string {
  return Number.isFinite(value) ? `${value.toFixed(digits)}%` : "Unavailable";
}

export function verifiedGrowth(readings: MacroReading[]): MacroReading[] {
  return readings.filter(
    (r) =>
      r.indicatorKey === "gdpGrowth" &&
      r.seriesId === GDP_GROWTH_SERIES &&
      r.unit === "%" &&
      r.provenance.sourceId === "worldbank" &&
      r.provenance.status === "observed" &&
      Number.isFinite(r.value) &&
      Boolean(r.period),
  );
}

/** Keep topic/series separate: coverage buckets are not additive article counts. */
export function attentionGroups(readings: AttentionPoint[]) {
  const groups = new Map<string, Array<{ at: number; value: number }>>();
  for (const r of readings) {
    const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/.exec(r.at);
    if (!match || !Number.isFinite(r.attention)) continue;
    const at = Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6]),
    );
    const label = r.key.replace(`:${r.at}`, "");
    const points = groups.get(label) ?? [];
    points.push({ at, value: r.attention });
    groups.set(label, points);
  }
  return [...groups.entries()].map(([label, points]) => ({
    label,
    points: [...new Map(points.map((p) => [p.at, p])).values()].sort((a, b) => a.at - b.at),
  }));
}
