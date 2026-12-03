import { compact } from "@/lib/numbers";
import type { TradeFlow } from "@/hooks/use-verified-data";

export function tradeBalanceLabel(value: number): string {
  return `${value > 0 ? "+" : ""}${compact(value)}`;
}

export function retrievalStamp(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "Unavailable";
  return `${new Date(timestamp).toISOString().replace("T", " ").slice(0, 19)} UTC`;
}

export type TradeSort = "reporter" | "exports" | "imports" | "balance" | "total" | "period";
export function sortTradeRows(rows: TradeFlow[], sort: TradeSort, ascending: boolean): TradeFlow[] {
  const value = (r: TradeFlow) =>
    sort === "exports"
      ? r.exportsUsd
      : sort === "imports"
        ? r.importsUsd
        : sort === "balance"
          ? r.exportsUsd - r.importsUsd
          : sort === "total"
            ? r.exportsUsd + r.importsUsd
            : sort === "period"
              ? r.period
              : r.reporter;
  return [...rows].sort((a, b) => {
    const av = value(a),
      bv = value(b);
    return (
      (typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv))) * (ascending ? 1 : -1)
    );
  });
}
