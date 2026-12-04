import { describe, expect, it } from "vitest";
import { retrievalStamp, sortTradeRows, tradeBalanceLabel } from "./trade-presentation";
import type { TradeFlow } from "@/hooks/use-verified-data";

describe("trade presentation integrity", () => {
  it("sorts balances without changing the observations", () => {
    const make = (reporter: string, exportsUsd: number, importsUsd: number): TradeFlow => ({
      key: reporter,
      reporter,
      reporterIso: reporter,
      partner: "World",
      partnerIso: null,
      period: "2025",
      exportsUsd,
      importsUsd,
      provenance: { sourceId: "comtrade", asOf: "2025", retrievedAt: 1, status: "observed" },
    });
    const rows = [make("IN", 100, 300), make("CN", 400, 100)];
    expect(sortTradeRows(rows, "balance", false).map((r) => r.reporter)).toEqual(["CN", "IN"]);
    expect(sortTradeRows(rows, "balance", true).map((r) => r.reporter)).toEqual(["IN", "CN"]);
    expect(rows.map((r) => r.exportsUsd)).toEqual([100, 400]);
  });
  it("formats a negative balance with exactly one minus sign", () => {
    expect(tradeBalanceLabel(-2_000_000_000)).toBe("−$2.00B");
    expect(tradeBalanceLabel(2_000_000_000)).toBe("+$2.00B");
    expect(tradeBalanceLabel(0)).toBe("$0");
  });
  it("retains the complete retrieval date and UTC timezone", () => {
    expect(retrievalStamp(Date.UTC(2026, 11, 3, 12, 38, 9))).toBe("2026-12-03 12:38:09 UTC");
    expect(retrievalStamp(0)).toBe("Unavailable");
  });
});
