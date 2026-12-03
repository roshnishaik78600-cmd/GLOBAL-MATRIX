import { useMemo, useState } from "react";
import { useQuery } from "@/lib/backend/shim";
import { api } from "@/lib/backend/api";
import { useTradeData } from "@/hooks/use-verified-data";
import { compact } from "@/lib/numbers";
import { retrievalStamp, tradeBalanceLabel } from "@/lib/trade-presentation";
import { getNode } from "@/lib/intel/nodes";
import { useFocus } from "@/lib/focus";
import { WorldMap } from "@/components/viz/WorldMap";
import {
  TradeComparisons,
  TradeBalanceChart,
  TradeOpennessChart,
  ReporterLedger,
  TradeSourceDetails,
} from "@/components/viz/exec/TradeDashboard";
import { Action, PageFrame, PageLoading, Region } from "@/components/viz/exec/design";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-shim";

export default function Trade() {
  const trade = useTradeData();
  const feed = useQuery(api.intel.detectionFeed, {});
  const { toggle } = useFocus();
  const [selected, setSelected] = useState<string | null>(null);
  const flows = useMemo(() => trade.data ?? [], [trade.data]);
  const tradeEvents = (feed?.rows ?? []).filter((r) => r.channelPressure.trade > 0.3).slice(0, 8);
  const mapNodes = useMemo(() => {
    const max = Math.max(...flows.map((f) => f.exportsUsd + f.importsUsd), 1);
    return flows.flatMap((f) => {
      const n = getNode(f.reporter);
      if (n.lat === undefined || n.lon === undefined) return [];
      return [
        {
          nodeId: f.reporter,
          label: n.label,
          kind: n.kind,
          load: (f.exportsUsd + f.importsUsd) / max,
          eventCount: 0,
          criticality: n.criticality,
        },
      ];
    });
  }, [flows]);
  const selectedFlow = flows.find((f) => f.reporter === selected);
  const select = (id: string) => setSelected(id);
  if (trade.data === null)
    return (
      <PageLoading
        eyebrow="Trade"
        title="Trade intelligence"
        lede="Reported merchandise trade and economic openness, with scenario pressure kept separate."
      />
    );
  return (
    <PageFrame
      layout="workspace"
      className="gm-trade-page"
      eyebrow="Trade"
      title="Trade intelligence"
      lede="Reported merchandise trade and economic openness, with scenario pressure kept separate."
      actions={
        <>
          <span className="text-xs font-medium text-muted-foreground">HISTORICAL · REPORTED</span>
          <Action to="/app/data">Data sources</Action>
        </>
      }
    >
      <Region width={12}>
        <div className="grid grid-cols-1 gap-3 border-b border-border pb-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Reporting economies</p>
            <p className="mt-1 font-mono text-2xl">{flows.length}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">UN Comtrade periods</p>
            <p className="mt-1 font-mono text-lg">
              {[...new Set(flows.map((f) => f.period))].join(", ") || "Unavailable"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last verified retrieval</p>
            <p className="mt-1 font-mono text-sm">{retrievalStamp(trade.retrievedAt)}</p>
          </div>
        </div>
        {trade.problem && (
          <p className="mt-3 text-xs text-muted-foreground">
            Source status: {trade.problem}. Last stored observations remain displayed.
          </p>
        )}
      </Region>
      <Region width={6}>
        <section aria-label="Export and import comparison">
          <h2 className="text-base font-semibold">Exports vs imports</h2>
          <p className="mt-1 mb-5 text-xs text-muted-foreground">
            UN Comtrade · total merchandise · counterparty World
          </p>
          <TradeComparisons flows={flows} selected={selected} onSelect={select} />
        </section>
      </Region>
      <Region width={6}>
        <section aria-label="Trade balance">
          <h2 className="text-base font-semibold">Trade balance</h2>
          <p className="mt-1 mb-5 text-xs text-muted-foreground">
            Reported merchandise totals · annual USD
          </p>
          <TradeBalanceChart flows={flows} onSelect={select} />
        </section>
      </Region>
      <Region width={12}>
        <TradeSourceDetails source="UN Comtrade" timestamp={trade.retrievedAt}>
          The public preview tier reports total merchandise exports and imports per reporter, with
          counterparty always World. No bilateral trade corridors, commodity split or shipment-level
          routes are returned; none are drawn. Balance is exports minus imports. Reporter totals are
          not a world aggregate: mirrored reports and period differences prevent a meaningful sum of
          balances. Retrieval is when a reading was downloaded, not its reporting period; historical
          observations are never live.
          <ul className="mt-3 space-y-1">
            {flows.map((f) => (
              <li key={f.key}>
                {getNode(f.reporter).label} · period {f.period} · retrieved{" "}
                {retrievalStamp(f.provenance.retrievedAt)}
                {f.provenance.note ? ` · ${f.provenance.note}` : ""}
              </li>
            ))}
          </ul>
        </TradeSourceDetails>
      </Region>
      <Region width={8}>
        <section aria-label="Trade map">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Reporting economies</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Merchandise exports + imports · no bilateral flows
              </p>
            </div>
            <span className="text-xs text-muted-foreground">REPORTED</span>
          </div>
          <WorldMap
            nodes={mapNodes}
            selected={selected}
            onSelect={select}
            layers={false}
            reportedMetric="Total merchandise trade, relative to largest reporter"
            reportedValue={(id) => {
              const f = flows.find((r) => r.reporter === id);
              return f ? compact(f.exportsUsd + f.importsUsd) : "Unavailable";
            }}
            className="h-[300px] sm:h-[390px] xl:h-[450px]"
          />
          <div className="flex flex-wrap items-center gap-4 border-y border-border py-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full border border-primary" />
              Reporter
            </span>
            <span className="h-2 w-16 bg-gradient-to-r from-trade-import to-trade-export" />
            <span>Lower → higher total trade · relative scale</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {flows.map((f) => (
              <Button
                key={f.key}
                variant={selected === f.reporter ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={selected === f.reporter}
                onClick={() => select(f.reporter)}
              >
                {getNode(f.reporter).label}
              </Button>
            ))}
          </div>
          {selectedFlow && (
            <div className="mt-4 border-l-2 border-primary pl-4" aria-live="polite">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <h3 className="text-sm font-semibold">
                  {getNode(selectedFlow.reporter).label} · {selectedFlow.period}
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggle({ kind: "node", id: selectedFlow.reporter })}
                >
                  Inspect economy
                </Button>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-3">
                {[
                  ["Exports", compact(selectedFlow.exportsUsd)],
                  ["Imports", compact(selectedFlow.importsUsd)],
                  ["Balance", tradeBalanceLabel(selectedFlow.exportsUsd - selectedFlow.importsUsd)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-mono text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                UN Comtrade · retrieved {retrievalStamp(selectedFlow.provenance.retrievedAt)}
              </p>
              <Link
                to={`/app/country/${selectedFlow.reporter}`}
                className="mt-2 inline-block text-xs text-primary hover:underline"
              >
                Full economy profile →
              </Link>
            </div>
          )}
        </section>
      </Region>
      <Region width={4}>
        <section aria-label="Trade openness">
          <TradeOpennessChart />
        </section>
      </Region>
      <Region width={12}>
        <section aria-label="Reporter ledger" className="border-t border-border pt-5">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <h2 className="text-base font-semibold">Reporter ledger</h2>
            <span className="text-xs text-muted-foreground">UN Comtrade · USD</span>
          </div>
          <ReporterLedger flows={flows} onSelect={select} selected={selected} />
        </section>
      </Region>
      <Region width={12}>
        <section aria-label="Trade-channel scenarios" className="border-t border-border pt-5">
          <h2 className="text-base font-semibold">Trade-channel scenarios</h2>
          <p className="mt-1 mb-4 text-xs text-muted-foreground">
            Demonstration corpus · modelled risk · not reported policy changes
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {tradeEvents.map((e) => (
              <li key={e.id}>
                <Button
                  variant="outline"
                  onClick={() => toggle({ kind: "event", id: e.id })}
                  className="h-full w-full min-w-0 flex-col items-stretch gap-3 whitespace-normal rounded-md p-4 text-left"
                >
                  <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <span className="text-xs text-primary">SCENARIO</span>
                    <span className="font-mono text-lg">
                      {e.score30.toFixed(0)}
                      <span className="text-xs text-muted-foreground"> /100 risk</span>
                    </span>
                  </span>
                  <span className="text-sm font-medium leading-relaxed">{e.title}</span>
                  <span className="mt-auto text-xs font-normal text-muted-foreground">
                    {e.detectedAt.slice(0, 10)} · trade pressure{" "}
                    {(e.channelPressure.trade * 100).toFixed(0)}%
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    80% interval {e.low30.toFixed(0)}–{e.high30.toFixed(0)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {!tradeEvents.length && (
            <p className="text-sm text-muted-foreground">
              No material trade-channel scenario pressure resolved.
            </p>
          )}
          <details className="mt-4 text-xs text-muted-foreground">
            <summary className="cursor-pointer">Scenario methodology & limitations</summary>
            <p className="mt-2 leading-relaxed">
              Events come from the demonstration corpus. The existing filter includes trade-channel
              pressure above 30%, displaying up to eight events. Risk scores and intervals are model
              output, not trade values. No tariff, quota or sanctions registry is connected; no
              policy change is asserted.
            </p>
          </details>
        </section>
      </Region>
    </PageFrame>
  );
}
