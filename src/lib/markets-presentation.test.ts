import { describe, expect, it } from "vitest";
import { attentionGroups, reportedPercent, verifiedGrowth } from "./markets-presentation";
import type { MacroReading, AttentionPoint } from "@/hooks/use-verified-data";

describe("Markets evidence integrity", () => {
  it("does not multiply reported GDP percentage units by 100", () => {
    expect(reportedPercent(7.567)).toBe("7.6%");
    expect(reportedPercent(-2.826)).toBe("-2.8%");
    expect(reportedPercent(0)).toBe("0.0%");
  });
  it("requires the actual GDP growth source indicator and percentage units", () => {
    const reading: MacroReading = {
      key: "IN:gdpGrowth:2025",
      node: "IN",
      indicatorKey: "gdpGrowth",
      seriesId: "NY.GDP.MKTP.KD.ZG",
      label: "Real GDP growth",
      value: 7.567,
      unit: "%",
      period: "2025",
      provenance: { sourceId: "worldbank", asOf: "2026-12-01", retrievedAt: 1, status: "observed" },
    };
    expect(verifiedGrowth([reading])).toEqual([reading]);
    expect(verifiedGrowth([{ ...reading, seriesId: "NE.TRD.GNFS.ZS" }])).toEqual([]);
    expect(verifiedGrowth([{ ...reading, unit: "US$" }])).toEqual([]);
    expect(verifiedGrowth([{ ...reading, value: NaN }])).toEqual([]);
  });
  it("does not add overlapping topic coverage or relabel it as article counts", () => {
    const point: AttentionPoint = {
      key: "Taiwan:20261203T120000Z:Volume",
      at: "20261203T120000Z",
      attention: 0.5,
      tone: null,
      provenance: {
        sourceId: "gdelt",
        asOf: "20261203T120000Z",
        retrievedAt: 1,
        status: "observed",
      },
    };
    const groups = attentionGroups([
      point,
      { ...point, key: "Suez:20261203T120000Z:Volume", attention: 0.7 },
    ]);
    expect(groups.map((g) => g.points[0]?.value)).toEqual([0.5, 0.7]);
    expect(groups[0]?.points[0]?.at).toBe(Date.UTC(2026, 11, 3, 12));
  });
});
