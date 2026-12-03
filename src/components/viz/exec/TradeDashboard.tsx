import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMacroData, macroSeries, type TradeFlow } from "@/hooks/use-verified-data";
import { compact } from "@/lib/numbers";
import { getNode } from "@/lib/intel/nodes";
import {
  retrievalStamp,
  sortTradeRows,
  tradeBalanceLabel,
  type TradeSort,
} from "@/lib/trade-presentation";
import { cn } from "@/lib/utils";

export function TradeSourceDetails({
  source,
  timestamp,
  children,
}: {
  source: string;
  timestamp: number;
  children: React.ReactNode;
}) {
  return (
    <details className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
      <summary className="cursor-pointer font-medium">{source} · source & methodology</summary>
      <p className="mt-3 font-mono">Retrieved {retrievalStamp(timestamp)}</p>
      <div className="mt-2 leading-relaxed">{children}</div>
    </details>
  );
}

export function TradeComparisons({
  flows,
  onSelect,
  selected,
}: {
  flows: TradeFlow[];
  onSelect: (id: string) => void;
  selected: string | null;
}) {
  const rows = sortTradeRows(flows, "total", false);
  const peak = Math.max(...rows.flatMap((r) => [r.exportsUsd, r.importsUsd]), 1);
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-2 w-5 bg-trade-export" />
          Exports · USD
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-5 bg-trade-import" />
          Imports · USD
        </span>
      </div>
      <ul className="space-y-5">
        {rows.map((r) => (
          <li key={r.key}>
            <Button
              variant="ghost"
              onClick={() => onSelect(r.reporter)}
              aria-pressed={selected === r.reporter}
              className={cn(
                "mb-2 grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] justify-start gap-2 whitespace-normal px-0 py-0 text-left",
                selected === r.reporter && "text-primary",
              )}
            >
              <span className="text-sm font-medium">{getNode(r.reporter).label}</span>
              <span className="font-mono text-xs text-muted-foreground">{r.period}</span>
            </Button>
            {[
              { label: "Exports", value: r.exportsUsd, color: "bg-trade-export" },
              { label: "Imports", value: r.importsUsd, color: "bg-trade-import" },
            ].map((v) => (
              <div
                key={v.label}
                className="mt-1 grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-3"
                title={`${v.label}: ${v.value.toLocaleString("en-US")} USD`}
              >
                <div className="h-2.5 bg-secondary">
                  <div
                    className={cn("h-full", v.color)}
                    style={{ width: `${(v.value / peak) * 100}%` }}
                  />
                </div>
                <span className="text-right font-mono text-xs">{compact(v.value)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
      {!rows.length && (
        <p className="text-sm text-muted-foreground">No reported merchandise totals stored.</p>
      )}
    </div>
  );
}

export function TradeBalanceChart({
  flows,
  onSelect,
}: {
  flows: TradeFlow[];
  onSelect: (id: string) => void;
}) {
  const rows = sortTradeRows(flows, "balance", false);
  const peak = Math.max(...rows.map((r) => Math.abs(r.exportsUsd - r.importsUsd)), 1);
  return (
    <>
      <div className="mb-5 grid grid-cols-2 text-xs text-muted-foreground">
        <span>← Deficit</span>
        <span className="text-right">Surplus →</span>
      </div>
      <ul className="space-y-4">
        {rows.map((r) => {
          const balance = r.exportsUsd - r.importsUsd;
          return (
            <li key={r.key}>
              <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <Button
                  variant="ghost"
                  className="h-auto min-w-0 justify-start whitespace-normal p-0 text-left text-sm"
                  onClick={() => onSelect(r.reporter)}
                >
                  {getNode(r.reporter).label}
                </Button>
                <span className="font-mono text-xs">{tradeBalanceLabel(balance)}</span>
              </div>
              <div
                className="relative h-3 bg-secondary"
                aria-label={`${getNode(r.reporter).label} balance ${tradeBalanceLabel(balance)}`}
              >
                <div className="absolute inset-y-0 left-1/2 w-px bg-foreground" />
                <div
                  className={cn(
                    "absolute inset-y-0",
                    balance >= 0 ? "bg-trade-export" : "bg-trade-deficit",
                  )}
                  style={{
                    left: balance >= 0 ? "50%" : undefined,
                    right: balance < 0 ? "50%" : undefined,
                    width: `${(Math.abs(balance) / peak) * 50}%`,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">Exports − imports · USD · zero at centre</p>
    </>
  );
}

export function TradeOpennessChart() {
  const macro = useMacroData();
  const rows = useMemo(
    () =>
      [...macroSeries(macro.data ?? []).entries()]
        .filter(([key]) => key.endsWith(":tradeOpen"))
        .map(([, r]) => r.latest)
        .sort((a, b) => b.value - a.value),
    [macro.data],
  );
  const peak = Math.max(...rows.map((r) => r.value), 1);
  return (
    <>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 className="text-base font-semibold">Trade openness</h2>
        <span className="text-xs text-muted-foreground">HISTORICAL · REPORTED</span>
      </div>
      <p className="mb-5 text-xs text-muted-foreground">
        Goods & services trade / GDP · World Bank · annual %
      </p>
      <ul className="space-y-4">
        {rows.map((r, i) => (
          <li key={r.key}>
            <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 text-sm">
              <span className="min-w-0">
                <span className="mr-2 font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {getNode(r.node).label}
              </span>
              <span className="font-mono text-xs">{r.value.toFixed(1)}%</span>
              <span className="font-mono text-xs text-muted-foreground">{r.period}</span>
            </div>
            <div className="h-2 bg-secondary">
              <div
                className="h-full bg-trade-openness"
                style={{ width: `${(Math.max(0, r.value) / peak) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {!rows.length && (
        <p className="text-sm text-muted-foreground">
          {macro.data === null
            ? "Reading World Bank observations…"
            : (macro.problem ?? "No openness observations stored.")}
        </p>
      )}
      <TradeSourceDetails source="World Bank" timestamp={macro.retrievedAt}>
        Indicator NE.TRD.GNFS.ZS: exports plus imports of goods and services as a percentage of GDP.
        Not merchandise-only Comtrade totals and not a risk score; values may exceed 100%. Each
        economy uses its latest available reported year, which may differ. Missing observations are
        omitted, never estimated. Annual historical observations are not live.{" "}
        {macro.problem && <p className="mt-2">Source status: {macro.problem}</p>}
        <ul className="mt-3 space-y-1">
          {rows.map((r) => (
            <li key={r.key}>
              {getNode(r.node).label} · {r.period} · retrieved{" "}
              {retrievalStamp(r.provenance.retrievedAt)}
              {r.provenance.note ? ` · ${r.provenance.note}` : ""}
            </li>
          ))}
        </ul>
      </TradeSourceDetails>
    </>
  );
}

export function ReporterLedger({
  flows,
  onSelect,
  selected,
}: {
  flows: TradeFlow[];
  onSelect: (id: string) => void;
  selected: string | null;
}) {
  const [sort, setSort] = useState<TradeSort>("total");
  const [ascending, setAscending] = useState(false);
  const headers: { id: TradeSort; label: string }[] = [
    { id: "reporter", label: "Economy" },
    { id: "exports", label: "Exports" },
    { id: "imports", label: "Imports" },
    { id: "balance", label: "Balance" },
    { id: "total", label: "Total" },
    { id: "period", label: "Period" },
  ];
  const rows = sortTradeRows(flows, sort, ascending);
  if (sort === "reporter")
    rows.sort(
      (a, b) =>
        getNode(a.reporter).label.localeCompare(getNode(b.reporter).label) * (ascending ? 1 : -1),
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-sm">
        <thead className="border-b border-border bg-background">
          <tr>
            {headers.map((h) => (
              <th
                key={h.id}
                scope="col"
                aria-sort={sort === h.id ? (ascending ? "ascending" : "descending") : "none"}
                className={cn("px-3 py-3", h.id === "reporter" ? "text-left" : "text-right")}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSort(h.id);
                    setAscending(
                      sort === h.id ? !ascending : h.id === "reporter" || h.id === "period",
                    );
                  }}
                  className="px-0 text-xs"
                >
                  {h.label}
                  {sort === h.id &&
                    (ascending ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                </Button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.key}
              className={cn("border-b border-border", selected === r.reporter && "bg-secondary")}
            >
              <td className="px-3 py-3">
                <Button
                  variant="ghost"
                  className="h-auto justify-start p-0 text-left"
                  onClick={() => onSelect(r.reporter)}
                >
                  {getNode(r.reporter).label}
                </Button>
              </td>
              <td className="px-3 py-3 text-right font-mono text-xs">{compact(r.exportsUsd)}</td>
              <td className="px-3 py-3 text-right font-mono text-xs">{compact(r.importsUsd)}</td>
              <td className="px-3 py-3 text-right font-mono text-xs">
                {tradeBalanceLabel(r.exportsUsd - r.importsUsd)}
              </td>
              <td className="px-3 py-3 text-right font-mono text-xs">
                {compact(r.exportsUsd + r.importsUsd)}
              </td>
              <td className="px-3 py-3 text-right font-mono text-xs">{r.period}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="py-4 text-sm text-muted-foreground">No reported values stored.</p>
      )}
    </div>
  );
}
