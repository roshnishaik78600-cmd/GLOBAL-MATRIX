import { Link } from "@tanstack/react-router";
import { macroSeries, useMacroData, useTradeData } from "@/hooks/use-verified-data";
import { verifiedGrowth, reportedPercent } from "@/lib/markets-presentation";
import { retrievalStamp } from "@/lib/trade-presentation";
import { compact } from "@/lib/numbers";
import { getNode } from "@/lib/intel/nodes";

/** Only match reported economy observations to explicitly declared dependencies. */
export function BusinessSourceContext({ nodes }: { nodes: string[] }) {
  const macro = useMacroData();
  const trade = useTradeData();
  const declared = new Set(nodes);
  const growth = [...macroSeries(verifiedGrowth(macro.data ?? [])).values()].filter((s) =>
    declared.has(s.latest.node),
  );
  const flows = (trade.data ?? []).filter((r) => declared.has(r.reporter));
  return (
    <section
      aria-label="Verified source context"
      className="mt-8 min-w-0 border-t border-border pt-6"
    >
      <h2 className="text-lg font-semibold">Verified source context</h2>
      <p className="mt-2 text-xs text-muted-foreground">
        Historical reported observations for your declared economies — not company-specific signals
        or scenario scores.
      </p>
      {!growth.length && !flows.length ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {macro.data === null || trade.data === null
            ? "Loading reported observations…"
            : "No matching verified observations available for these dependencies."}
        </p>
      ) : (
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-xs font-medium text-muted-foreground">
              World Bank · annual real GDP growth
            </h3>
            <ul className="mt-2 divide-y divide-border">
              {growth.map(({ latest }) => (
                <li key={latest.key} className="py-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                    <span>{getNode(latest.node).label}</span>
                    <span className="font-mono">{reportedPercent(latest.value)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Observation year {latest.period} · retrieved{" "}
                    {retrievalStamp(latest.provenance.retrievedAt)}
                  </p>
                </li>
              ))}
            </ul>
            {!growth.length && (
              <p className="mt-3 text-xs text-muted-foreground">
                GDP readings unavailable for this selection.
              </p>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-medium text-muted-foreground">
              UN Comtrade · merchandise totals
            </h3>
            <ul className="mt-2 divide-y divide-border">
              {flows.map((r) => (
                <li key={r.key} className="py-3">
                  <p className="text-sm">{getNode(r.reporter).label}</p>
                  <p className="mt-1 text-sm">
                    Exports {compact(r.exportsUsd)} · imports {compact(r.importsUsd)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Observation {r.period} · retrieved {retrievalStamp(r.provenance.retrievedAt)}
                  </p>
                </li>
              ))}
            </ul>
            {!flows.length && (
              <p className="mt-3 text-xs text-muted-foreground">
                Trade readings unavailable for this selection.
              </p>
            )}
          </div>
        </div>
      )}
      <details className="mt-4 text-xs text-muted-foreground">
        <summary className="cursor-pointer text-foreground">Source limitations</summary>
        <p className="mt-2">
          World Bank annual data is lagging and subject to revision. Comtrade public preview totals
          may be abbreviated; these are reporter-to-world merchandise observations, not your
          suppliers or bilateral shipments. Missing economies are not estimated. News coverage and
          source observations do not prove a business consequence.
        </p>
        {macro.problem ? <p className="mt-2">World Bank: {macro.problem}</p> : null}
        {trade.problem ? <p className="mt-2">UN Comtrade: {trade.problem}</p> : null}
      </details>
      <div className="mt-4 flex flex-wrap gap-4 text-xs">
        <Link to="/app/trade" className="text-primary hover:underline">
          Investigate reported trade
        </Link>
        <Link to="/app/markets" className="text-primary hover:underline">
          Rates & economic indicators
        </Link>
        <Link to="/app/data" className="text-primary hover:underline">
          Source health & evidence
        </Link>
      </div>
    </section>
  );
}
