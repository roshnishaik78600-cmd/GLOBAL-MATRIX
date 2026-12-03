import { describe, expect, it } from "vitest";
import { validateOutcome } from "./ingestion-validation";
import type { ConnectorOutcome } from "./ecb";
const at = Date.now();
const row = {
  key: "IN:gdpGrowth:2025",
  node: "IN",
  seriesId: "NY.GDP.MKTP.KD.ZG",
  unit: "%",
  period: "2025",
  value: 7.567,
  provenance: { sourceId: "worldbank", retrievedAt: at, status: "observed", asOf: "2026-10-07" },
};
const outcome: ConnectorOutcome = {
  sourceId: "worldbank",
  key: "gdpGrowth",
  status: "observed",
  ok: true,
  retrievedAt: at,
  asOf: "2026-10-07",
  payload: JSON.stringify([row]),
};
describe("validated ingestion", () => {
  it("accepts reported GDP percentages without rescaling", () => {
    expect(validateOutcome(outcome)).toEqual({ ok: true });
  });
  it("rejects invalid response schemas", () => {
    expect(validateOutcome({ ...outcome, payload: '[{"value":1}]' }).ok).toBe(false);
  });
  it("rejects wrong series units", () => {
    expect(
      validateOutcome({ ...outcome, payload: JSON.stringify([{ ...row, unit: "US$" }]) }).ok,
    ).toBe(false);
  });
  it("rejects duplicate reading keys", () => {
    expect(validateOutcome({ ...outcome, payload: JSON.stringify([row, row]) }).ok).toBe(false);
  });
  it("rejects a missing observation period", () => {
    expect(
      validateOutcome({ ...outcome, payload: JSON.stringify([{ ...row, period: "unknown" }]) }).ok,
    ).toBe(false);
  });
  it("rejects missing Comtrade values instead of substituting zero", () => {
    expect(
      validateOutcome({
        ...outcome,
        sourceId: "comtrade",
        key: "comtrade:2025",
        payload: JSON.stringify([
          {
            key: "IN:2025",
            reporter: "IN",
            partner: "World",
            period: "2025",
            exportsUsd: 10,
            provenance: { ...row.provenance, sourceId: "comtrade" },
          },
        ]),
      }).ok,
    ).toBe(false);
  });
  it("accepts a provider failure only without replacement data", () => {
    expect(
      validateOutcome({ ...outcome, ok: false, status: "unavailable", payload: "[]" }).ok,
    ).toBe(true);
    expect(validateOutcome({ ...outcome, ok: false, status: "unavailable" }).ok).toBe(false);
  });
});
