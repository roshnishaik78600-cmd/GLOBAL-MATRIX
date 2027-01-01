import { EvidenceTime } from "@/components/viz/EvidenceTime";
import { evidenceStatus } from "@/lib/source-time";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel, Skeleton } from "@/components/viz/core";
import { macroSeries, type MacroReading, type Verified } from "@/hooks/use-verified-data";
import { GDP_GROWTH_SERIES, reportedPercent, verifiedGrowth } from "@/lib/markets-presentation";
import { retrievalStamp } from "@/lib/trade-presentation";
import { getNode } from "@/lib/intel/nodes";
import { RefreshCw } from "lucide-react";

export function SourceDates({
  source,
  children,
}: {
  source: Verified<unknown>;
  children?: React.ReactNode;
}) {
  return (
    <details className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
      <summary className="cursor-pointer text-foreground">Source, dates & methodology</summary>
      <div className="mt-3 space-y-2">
        <p>
          Reading retrieved: <EvidenceTime at={source.retrievedAt} />
        </p>
        <p>
          Last successful source refresh: <EvidenceTime at={source.lastVerifiedAt} />
        </p>
        <p>
          Last source attempt: <EvidenceTime at={source.lastAttemptAt} />
        </p>
        <p>Observation/reference period: {source.asOf || "Unavailable"}</p>
        <p>
          Publisher publication time:{" "}
          {source.publishedAt ? <EvidenceTime at={source.publishedAt} /> : "Not supplied"}
        </p>
        <p>
          Status:{" "}
          {evidenceStatus(source.sourceId, source.retrievedAt, source.refreshing, Date.now())}{" "}
          (retrieval freshness, not publication recency)
        </p>
        <p>Next eligible check: determined by the server governor; {source.cadence}</p>
        {source.problem ? <p role="status">{source.problem}</p> : null}
        {children}
        <Button
          variant="outline"
          size="sm"
          disabled={source.refreshing}
          onClick={() => void source.refresh()}
        >
          <RefreshCw className="size-3" />
          {source.refreshing ? "Refreshing…" : "Retry source"}
        </Button>
      </div>
    </details>
  );
}

export function EvidenceLine({ values, label }: { values: number[]; label: string }) {
  if (!values.length) return null;
  const min = Math.min(...values, 0),
    max = Math.max(...values, 0),
    span = max - min || 1;
  const x = (i: number) => 8 + (i / Math.max(1, values.length - 1)) * 304;
  const y = (v: number) => 66 - ((v - min) / span) * 56;
  return (
    <svg viewBox="0 0 320 76" className="h-24 w-full" role="img" aria-label={label}>
      <line x1="8" x2="312" y1={y(0)} y2={y(0)} stroke="var(--border)" />
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="2.5" fill="var(--foreground)">
          <title>{v.toFixed(3)}</title>
        </circle>
      ))}
    </svg>
  );
}

export function MarketsGrowth({ macro }: { macro: Verified<MacroReading[]> }) {
  const [showHistory, setShowHistory] = useState(false);
  const accepted = verifiedGrowth(macro.data ?? []);
  const entries = [...macroSeries(accepted).values()].sort(
    (a, b) => b.latest.value - a.latest.value,
  );
  const scale = Math.max(1, ...entries.map((e) => Math.abs(e.latest.value)));
  const rejected =
    (macro.data ?? []).filter((r) => r.indicatorKey === "gdpGrowth").length - accepted.length;
  return (
    <Panel title="GDP growth" meta="HISTORICAL · REPORTED" className="min-w-0">
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground">
        <span className="min-w-0">World Bank · annual real GDP growth (%)</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowHistory(!showHistory)}
          aria-expanded={showHistory}
        >
          {showHistory ? "Latest values" : "Growth history"}
        </Button>
      </div>
      {macro.data === null ? (
        <Skeleton className="h-40 w-full" />
      ) : !entries.length ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          GDP growth unavailable: no verified {GDP_GROWTH_SERIES} readings in percentage units.
        </p>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-x-6 px-4 pb-4 lg:grid-cols-2">
          {entries.map(({ latest, history }) => (
            <div key={latest.node} className="min-w-0 border-t border-border py-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{getNode(latest.node).label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Observation year {latest.period}
                  </p>
                </div>
                <span className="shrink-0 font-mono font-semibold">
                  {reportedPercent(latest.value)}
                </span>
              </div>
              {showHistory ? (
                <>
                  <EvidenceLine
                    values={history.map((r) => r.value)}
                    label={`${getNode(latest.node).label} annual GDP growth: ${history.map((r) => `${r.period}: ${reportedPercent(r.value, 2)}`).join(", ")}`}
                  />
                  <p className="text-xs text-muted-foreground">
                    {history[0]?.period}–{latest.period} · each point is a reported year
                  </p>
                </>
              ) : (
                <svg
                  viewBox="0 0 320 18"
                  className="mt-2 h-5 w-full"
                  role="img"
                  aria-label={`${getNode(latest.node).label}: ${reportedPercent(latest.value)}`}
                >
                  <line x1="160" y1="0" x2="160" y2="18" stroke="var(--border)" />
                  <rect
                    x={latest.value < 0 ? 160 - (Math.abs(latest.value) / scale) * 152 : 160}
                    y="4"
                    width={(Math.abs(latest.value) / scale) * 152}
                    height="10"
                    rx="2"
                    fill={latest.value < 0 ? "var(--warning)" : "var(--primary)"}
                  />
                </svg>
              )}
            </div>
          ))}
        </div>
      )}
      <SourceDates source={macro}>
        <p>
          Indicator {GDP_GROWTH_SERIES}: annual percentage growth of GDP at constant prices. Values
          are already percentages, not fractions; no multiplication by 100. Annual observations are
          not live market prices.
        </p>
        {rejected > 0 ? (
          <p>{rejected} readings omitted: indicator or unit could not be verified.</p>
        ) : null}
        <details>
          <summary className="cursor-pointer">Per-economy provenance</summary>
          <ul className="mt-2 space-y-2">
            {entries.map(({ latest }) => (
              <li key={latest.key}>
                {getNode(latest.node).label}: observation {latest.period}; retrieved{" "}
                {retrievalStamp(latest.provenance.retrievedAt)}; source dataset updated{" "}
                {latest.provenance.asOf || "unavailable"}.
              </li>
            ))}
          </ul>
        </details>
        <a
          className="text-primary underline"
          href={`https://data.worldbank.org/indicator/${GDP_GROWTH_SERIES}`}
          target="_blank"
          rel="noreferrer"
        >
          World Bank indicator definition
        </a>
      </SourceDates>
    </Panel>
  );
}
