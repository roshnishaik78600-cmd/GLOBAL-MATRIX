import { z } from "zod";
import { sourceDateMs } from "./source-time";
import type { ConnectorOutcome } from "./ecb";
const stamp = z.number().finite().positive();
const period = z.string().refine((s) => sourceDateMs(s) !== undefined);
const date = z.string().refine((s) => sourceDateMs(s) !== undefined);
const provenance = z.object({
  sourceId: z.string(),
  retrievedAt: stamp,
  status: z.literal("observed"),
  asOf: z.string(),
});
const common = { key: z.string().min(1), provenance };
const macroUnits: Record<string, string> = {
  "NY.GDP.MKTP.KD.ZG": "%",
  "NY.GDP.MKTP.CD": "US$",
  "FP.CPI.TOTL.ZG": "%",
  "NE.TRD.GNFS.ZS": "%",
  "SP.POP.TOTL": "people",
};
const macro = z
  .object({
    ...common,
    node: z.string().min(1),
    seriesId: z.string(),
    unit: z.string(),
    period,
    value: z.number().finite(),
  })
  .refine((r) => macroUnits[r.seriesId] === r.unit);
const trade = z.object({
  ...common,
  reporter: z.string().min(1),
  partner: z.literal("World"),
  period,
  exportsUsd: z.number().finite().nonnegative(),
  importsUsd: z.number().finite().nonnegative(),
});
const ecb = z.object({ ...common, date, value: z.number().finite() });
const attention = z.object({ ...common, at: date, attention: z.number().finite().nonnegative() });
const headline = z.object({
  ...common,
  title: z.string().min(1).max(300),
  url: z
    .string()
    .url()
    .refine((s) => /^https?:\/\//.test(s)),
  seenAt: date,
});
export function validateOutcome(o: ConnectorOutcome): { ok: true } | { ok: false; why: string } {
  if (
    !["worldbank", "comtrade", "gdelt", "ecb"].includes(o.sourceId) ||
    !o.key.trim() ||
    !Number.isFinite(o.retrievedAt) ||
    o.retrievedAt <= 0 ||
    o.retrievedAt > Date.now() + 60_000 ||
    (o.publishedAt !== undefined &&
      (!Number.isFinite(o.publishedAt) || o.publishedAt <= 0 || o.publishedAt > o.retrievedAt))
  )
    return { ok: false, why: "Invalid source, key or retrieval date" };
  if (!o.ok)
    return o.status === "unavailable" && o.payload === "[]"
      ? { ok: true }
      : { ok: false, why: "Invalid failed outcome" };
  if (
    o.status !== "observed" ||
    !o.asOf ||
    sourceDateMs(o.asOf) === undefined ||
    sourceDateMs(o.asOf)! > o.retrievedAt
  )
    return { ok: false, why: "Missing observation date or status" };
  let readings: unknown;
  try {
    readings = JSON.parse(o.payload);
  } catch {
    return { ok: false, why: "Invalid JSON" };
  }
  if (!Array.isArray(readings) || !readings.length) return { ok: false, why: "Empty dataset" };
  const schema =
    o.sourceId === "worldbank"
      ? macro
      : o.sourceId === "comtrade"
        ? trade
        : o.sourceId === "ecb"
          ? ecb
          : o.key.startsWith("headlines:")
            ? headline
            : attention;
  const keys = new Set<string>();
  for (const row of readings) {
    const parsed = schema.safeParse(row);
    if (!parsed.success) return { ok: false, why: "Invalid reading schema, units or date" };
    if (
      parsed.data.provenance.sourceId !== o.sourceId ||
      parsed.data.provenance.retrievedAt !== o.retrievedAt ||
      keys.has(parsed.data.key)
    )
      return { ok: false, why: "Duplicate reading or inconsistent provenance" };
    const r = row as Record<string, unknown>;
    for (const field of ["period", "date", "at", "seenAt"]) {
      if (typeof r[field] === "string" && (sourceDateMs(r[field]) ?? Infinity) > o.retrievedAt)
        return { ok: false, why: "Future observation date" };
    }
    if (
      parsed.data.provenance.asOf !== o.asOf &&
      sourceDateMs(parsed.data.provenance.asOf) === undefined
    )
      return { ok: false, why: "Invalid observation provenance date" };
    keys.add(parsed.data.key);
  }
  return { ok: true };
}
