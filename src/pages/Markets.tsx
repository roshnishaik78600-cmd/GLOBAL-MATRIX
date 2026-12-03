import { Link } from "@/lib/router-shim";
import { useQueryState } from "@/lib/backend/shim";
import { api } from "@/lib/backend/api";
import { PageFrame } from "@/components/viz/exec/design";
import { Panel, Skeleton } from "@/components/viz/core";
import { Button } from "@/components/ui/button";
import { EvidenceLine, MarketsGrowth, SourceDates } from "@/components/viz/exec/MarketsEvidence";
import {
  useAttentionData,
  useMacroData,
  useRateData,
  useYieldData,
} from "@/hooks/use-verified-data";
import { ECB_FX } from "@/lib/ecb";
import { attentionGroups, reportedPercent } from "@/lib/markets-presentation";
import { retrievalStamp } from "@/lib/trade-presentation";

export default function Markets() {
  const attention = useAttentionData();
  const macro = useMacroData();
  const rates = useRateData();
  const yields = useYieldData();
  const risk = useQueryState(api.intel.riskBoard);
  const financeEvents = (risk.data?.rows ?? [])
    .filter((r) => r.channelPressure.finance > 0.35)
    .sort((a, b) => b.channelPressure.finance - a.channelPressure.finance)
    .slice(0, 8);
  const fxBySeries = new Map((rates.data ?? []).map((p) => [p.series, p] as const));
  const fxRows = ECB_FX.flatMap((c) => {
    const point = fxBySeries.get(c.code);
    return point ? [{ code: c.code, label: c.label, point }] : [];
  });
  const yieldPoints = [...(yields.data ?? [])].sort(
    (a, b) => tenorYears(a.tenor) - tenorYears(b.tenor),
  );
  const attentionSeries = attentionGroups(attention.data ?? []);

  return (
    <PageFrame
      layout="register"
      className="gm-markets-page"
      eyebrow="Markets"
      title="Markets"
      lede="Official ECB rates and yields, reported economic growth, and measured coverage — separate from scenario finance pressure."
      controls={
        <div className="flex min-w-0 flex-wrap gap-x-6 gap-y-2 py-3 text-xs text-muted-foreground">
          <span>ECB · reference observations</span>
          <span>World Bank · historical annual data</span>
          <span>GDELT · measured coverage</span>
          <span>Market prices · not connected</span>
        </div>
      }
    >
      {/* One explicit full-width host prevents custom components taking a single grid cell. */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:col-span-12 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7" aria-label="ECB exchange rates">
          <Panel title="ECB exchange rates" meta="REFERENCE · OBSERVED" className="min-w-0">
            <p className="px-4 pt-3 text-xs text-muted-foreground">
              Currency units per €1 · observation date shown per rate
            </p>
            {rates.data === null ? (
              <Skeleton className="h-48 w-full" />
            ) : !fxRows.length ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                No verified ECB exchange rates available.
              </p>
            ) : (
              <dl className="grid grid-cols-2 sm:grid-cols-3">
                {fxRows.map((row) => (
                  <div key={row.code} className="min-w-0 border-b border-border p-4">
                    <dt className="text-xs text-muted-foreground">{row.label}</dt>
                    <dd className="mt-2 font-mono text-xl font-semibold">
                      {row.point.value.toLocaleString("en-GB", { maximumFractionDigits: 4 })}
                    </dd>
                    <dd className="mt-1 text-xs text-muted-foreground">{row.code}/EUR</dd>
                    <dd className="mt-2 text-xs text-muted-foreground">
                      Observed {row.point.date}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <SourceDates source={rates}>
              <p>
                ECB daily foreign-exchange reference fixings. These are not executable quotes or
                intraday prices. Missing currency readings are omitted.
              </p>
              <ul className="space-y-1">
                {fxRows.map(({ code, point }) => (
                  <li key={code}>
                    {code}: observed {point.date}; retrieved{" "}
                    {retrievalStamp(point.provenance.retrievedAt)}.
                  </li>
                ))}
              </ul>
            </SourceDates>
          </Panel>
        </section>
        <section className="min-w-0 lg:col-span-5" aria-label="Euro yield curve">
          <Panel title="Euro yield curve" meta="REFERENCE · OBSERVED" className="min-w-0">
            {yields.data === null ? (
              <Skeleton className="h-48 w-full" />
            ) : !yieldPoints.length ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                No verified euro area spot yields available.
              </p>
            ) : (
              <YieldCurve points={yieldPoints} />
            )}
            <SourceDates source={yields}>
              <p>
                ECB euro area government bond spot yields (%). Lines connect only the observed tenor
                points; they do not estimate missing maturities.
              </p>
              <ul className="space-y-1">
                {yieldPoints.map((p) => (
                  <li key={p.tenor}>
                    {p.label}: observed {p.date}; retrieved{" "}
                    {retrievalStamp(p.provenance.retrievedAt)}.
                  </li>
                ))}
              </ul>
            </SourceDates>
          </Panel>
        </section>
        <section className="min-w-0 lg:col-span-12" aria-label="GDP growth">
          <MarketsGrowth macro={macro} />
        </section>
        <section className="min-w-0 lg:col-span-4" aria-label="Market data availability">
          <Panel title="Market data availability" meta="NO PRICE FEED" className="min-w-0">
            <dl className="divide-y divide-border px-4 text-sm">
              {[
                ["ECB reference FX", fxRows.length ? `${fxRows.length} currencies` : "Unavailable"],
                [
                  "Euro spot yields",
                  yieldPoints.length ? `${yieldPoints.length} tenors` : "Unavailable",
                ],
                ["Live equities / indices", "Not connected"],
                ["Commodity prices", "Not connected"],
                ["Executable FX quotes", "Not connected"],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
                  <dt className="min-w-0 text-muted-foreground">{label}</dt>
                  <dd className="text-right text-xs">{value}</dd>
                </div>
              ))}
            </dl>
            <details className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <summary className="cursor-pointer text-foreground">
                Availability & limitations
              </summary>
              <p className="mt-2">
                Market prices require a connected licensed feed. No estimates, returns or spreads
                are substituted. Official rates and annual indicators are not live trading prices.
              </p>
            </details>
          </Panel>
        </section>
        <section className="min-w-0 lg:col-span-8" aria-label="Measured news attention">
          <Panel title="Measured news attention" meta="GDELT · OBSERVED" className="min-w-0">
            {attention.data === null ? (
              <Skeleton className="h-40 w-full" />
            ) : !attentionSeries.length ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                No verified news-attention series available. Missing coverage is not zero attention.
              </p>
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-4 p-4 sm:grid-cols-2">
                {attentionSeries.map(({ label, points }) => {
                  const last = points[points.length - 1];
                  if (!last) return null;
                  return (
                    <div key={label} className="min-w-0 border-t border-border pt-3">
                      <p className="break-words text-sm">{label.replace(/:/g, " · ")}</p>
                      <p className="mt-2 font-mono text-lg">
                        {last.value.toLocaleString("en-GB", { maximumFractionDigits: 3 })}
                        <span className="ml-2 text-xs text-muted-foreground">source value</span>
                      </p>
                      <EvidenceLine
                        values={points.map((p) => p.value)}
                        label={`${label}: ${points.length} coverage observations`}
                      />
                      <p className="text-xs text-muted-foreground">
                        Observation {retrievalStamp(last.at)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            <SourceDates source={attention}>
              <p>
                Coverage volume is not event severity. Topics and source series stay separate and
                are not summed. Stored buckets do not carry a verified unit, so values are not
                labelled article counts, mentions or percentages.
              </p>
            </SourceDates>
          </Panel>
        </section>
        <section className="min-w-0 lg:col-span-12" aria-label="Finance-channel pressure">
          <Panel title="Finance-channel pressure" meta="SCENARIO · MODELLED" className="min-w-0">
            {risk.isPending ? (
              <Skeleton className="h-32 w-full" />
            ) : risk.error ? (
              <div className="space-y-3 p-4">
                <p className="text-sm text-muted-foreground">
                  Scenario pressure could not be loaded.
                </p>
                <Button variant="outline" size="sm" onClick={() => void risk.refetch()}>
                  Retry pressure
                </Button>
              </div>
            ) : !financeEvents.length ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                No corpus event clears the finance-channel threshold.
              </p>
            ) : (
              <ul className="grid min-w-0 grid-cols-1 gap-x-6 px-4 lg:grid-cols-2">
                {financeEvents.map((e) => (
                  <li key={e.id} className="min-w-0 border-t border-border py-4">
                    <Link to={`/app/event/${e.id}`} className="block min-w-0 hover:text-primary">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                        <p className="min-w-0 text-sm font-medium">{e.title}</p>
                        <span className="shrink-0 font-mono text-sm">
                          {reportedPercent(e.channelPressure.finance * 100, 0)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        SCENARIO · finance pressure · risk score {e.score30.toFixed(1)}/100
                      </p>
                      <svg viewBox="0 0 320 10" className="mt-3 h-2 w-full" aria-hidden>
                        <rect width="320" height="10" fill="var(--muted)" />
                        <rect
                          width={Math.max(0, Math.min(1, e.channelPressure.finance)) * 320}
                          height="10"
                          fill="var(--primary)"
                        />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <details className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <summary className="cursor-pointer text-foreground">Model methodology</summary>
              <p className="mt-2">
                Scenario corpus finance-channel pressure, not observed market returns or a forecast.
                Pressure is the existing model's 0–1 coefficient displayed as a percentage;
                threshold &gt;35%, top eight sorted by pressure. Risk score is a separate 0–100
                model output. Open an event for contributing signals and timing.
              </p>
            </details>
          </Panel>
        </section>
      </div>
    </PageFrame>
  );
}

function tenorYears(tenor: string) {
  return Number(tenor.replace("SR_", "").replace("Y", ""));
}
function YieldCurve({
  points,
}: {
  points: { tenor: string; label: string; value: number; date: string }[];
}) {
  const first = points[0],
    last = points[points.length - 1];
  if (!first || !last) return null;
  const years = points.map((p) => tenorYears(p.tenor));
  const min = Math.min(...points.map((p) => p.value), 0),
    max = Math.max(...points.map((p) => p.value), 0),
    span = max - min || 0.5;
  const coords = points.map((p, i) => ({
    x: 20 + ((years[i] ?? 0) / Math.max(1, ...years)) * 280,
    y: 110 - ((p.value - min) / span) * 90,
    point: p,
  }));
  const sameDate = points.every((p) => p.date === first.date);
  return (
    <div className="min-w-0 p-4">
      <p className="text-xs text-muted-foreground">
        Euro area spot yields (%) ·{" "}
        {sameDate ? `observed ${first.date}` : "mixed observation dates"}
      </p>
      <svg
        viewBox="0 0 320 130"
        className="my-4 h-40 w-full"
        role="img"
        aria-label={`Euro area yields: ${points.map((p) => `${p.label} ${reportedPercent(p.value, 2)} observed ${p.date}`).join(", ")}`}
      >
        <line
          x1="20"
          x2="300"
          y1={110 - ((0 - min) / span) * 90}
          y2={110 - ((0 - min) / span) * 90}
          stroke="var(--border)"
        />
        {sameDate ? (
          <polyline
            points={coords.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2"
          />
        ) : null}
        {coords.map(({ x, y, point }) => (
          <circle key={point.tenor} cx={x} cy={y} r="4" fill="var(--foreground)">
            <title>
              {point.label}: {reportedPercent(point.value, 2)} · {point.date}
            </title>
          </circle>
        ))}
      </svg>
      <ul className="grid grid-cols-3 gap-3">
        {points.map((p) => (
          <li key={p.tenor} className="min-w-0">
            <p className="text-xs text-muted-foreground">{p.label.replace("Euro area ", "")}</p>
            <p className="mt-2 font-mono text-lg font-semibold">{reportedPercent(p.value, 2)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{p.date}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        {sameDate
          ? `${tenorYears(last.tenor)}y–${tenorYears(first.tenor)}y spread: ${(last.value - first.value).toFixed(2)} percentage points`
          : "Spread unavailable: tenor observation dates differ."}
      </p>
    </div>
  );
}
