import { useState } from "react";
import { Link, useNavigate } from "@/lib/router-shim";
import { useQueryState } from "@/lib/backend/shim";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { api } from "@/lib/backend/api";
import { FiveStageStory, ReferenceNav } from "@/components/landing/ReferenceStory";
import { EventPreview } from "@/components/landing/EventPreview";
import { PricingTeaser } from "@/components/landing/PricingTeaser";
import { WorldMap } from "@/components/viz/WorldMap";
import { Skeleton } from "@/components/viz/core";
import { relativeAge } from "@/lib/freshness";
import { SOURCES } from "@/lib/sources";
import { ChainExplorer } from "@/components/viz/ChainExplorer";
import { DependencyStory, BusinessUseCases } from "@/components/landing/PremiumBusinessStory";
import { CinematicOpening } from "@/components/landing/CinematicOpening";

/** Marketing composition only: analytical queries and calculations stay in the shared workspace. */
export default function Landing() {
  const overview = useQueryState(api.intel.overview);
  const data = overview.data;
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const picked = data?.mapNodes.find((node) => node.nodeId === selected);
  return (
    <div className="gm-premium-home">
      <div className="gm-premium-announcement">
        <span>GLOBAL CONTEXT. BUSINESS CONSEQUENCES.</span>
        <Link to="/research">
          Read the intelligence notes <ArrowUpRight size={13} />
        </Link>
      </div>
      <ReferenceNav />
      <main>
        <CinematicOpening />
        <section
          id="world-map"
          className="gm-premium-atlas gm-premium-width gm-cinematic-atlas"
          aria-labelledby="atlas-title"
        >
          <div className="gm-atlas-editorial">
            <p className="gm-premium-kicker">01 / THE WORLD AS A SYSTEM</p>
            <h2 id="atlas-title">
              Distance is not
              <br />
              disconnection.
            </h2>
            <p>
              Explore economies and their shared exposure. Select a location. Follow the
              relationships. Inspect what the model actually says.
            </p>
            <div className="gm-atlas-key">
              <span>SCENARIO MODEL · NOT LIVE NEWS</span>
              <p>
                Connections represent modelled shared-event exposure—not measured maritime or trade
                routes.
              </p>
            </div>
            <Link to="/app/trade">
              Examine reported trade observations <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="gm-atlas-workspace">
            <div className="gm-premium-panel-head">
              <span>INTERACTIVE EXPOSURE ATLAS</span>
              <span>SELECT AN ECONOMY ↓</span>
            </div>
            {data ? (
              <WorldMap
                nodes={data.mapNodes}
                flows={data.flows}
                events={(data.mapEvents ?? []).filter((e) => e.nodeId !== "")}
                selected={selected}
                onSelect={setSelected}
                onInspect={(id) => navigate(`/app/country/${id}`)}
                className="gm-premium-map"
              />
            ) : overview.error ? (
              <div role="alert" className="gm-premium-empty">
                <p>The exposure map is unavailable. No substitute data is shown.</p>
                <Button variant="outline" onClick={() => void overview.refetch()}>
                  Retry map
                </Button>
              </div>
            ) : (
              <Skeleton className="gm-premium-map w-full" />
            )}
            <div className="gm-premium-map-foot" aria-live="polite">
              <p>
                {picked ? picked.label : "Select an economy to investigate its modelled exposure."}
                <small>
                  Lines indicate modelled shared-exposure couplings, not shipping routes.
                </small>
              </p>
              {selected ? (
                <Button asChild variant="outline">
                  <Link to={`/app/country/${selected}`}>
                    Open selected profile <ArrowUpRight />
                  </Link>
                </Button>
              ) : (
                <Link to="/app/world">
                  Open world intelligence <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </section>
        <section
          id="trace-event"
          className="gm-premium-band gm-premium-width gm-cinematic-event"
          aria-labelledby="propagation-title"
        >
          <div className="gm-premium-section-heading">
            <p className="gm-premium-kicker">02 / FOLLOW THE CONSEQUENCE</p>
            <h2 id="propagation-title">
              A headline is only
              <br />
              the beginning.
            </h2>
            <p>
              Trace an event through countries, industries and business dependencies. Inspect the
              assumptions before drawing a conclusion.
            </p>
          </div>
          <div className="gm-premium-propagation">
            <div className="gm-event-chapter">
              <span>EVENT → ECONOMIES → INDUSTRIES</span>
              <span>EXISTING DEMONSTRATION CORPUS</span>
            </div>
            <EventPreview />
            <details>
              <summary>Investigate the seven-stage walkthrough</summary>
              <FiveStageStory embedded />
            </details>
            <details>
              <summary>Open the complete nine-stage analysis</summary>
              <ChainExplorer className="gm-story-chain" />
            </details>
          </div>
        </section>
        <DependencyStory />
        <section
          id="evidence"
          className="gm-premium-evidence gm-premium-width"
          aria-label="Source evidence"
        >
          <div className="gm-premium-section-heading">
            <p className="gm-premium-kicker">04 / A CLEAR EVIDENCE STANDARD</p>
            <h2>
              Know what is reported.
              <br />
              <span>Know what is modelled.</span>
            </h2>
            <p>
              Reported observations, analytical scenarios and your declared dependencies remain
              distinct. Source limitations belong beside the analysis.
            </p>
            <Link to="/methodology">
              Read our methodology <ArrowUpRight size={16} />
            </Link>
          </div>
          <div>
            <DataAndEvidence />
            <details className="gm-premium-disclosure">
              <summary>How to interpret the evidence</summary>
              <p>
                Publisher observations retain their original data period. Retrieval times and last
                successful source refreshes are different. Scenario scores are model estimates, not
                live observations. Declared suppliers are not externally verified.
              </p>
            </details>
          </div>
        </section>
        <BusinessUseCases />
        <div className="gm-premium-width gm-premium-pricing">
          <PricingTeaser />
        </div>
        <section className="gm-premium-conversion" aria-labelledby="conversion-title">
          <div className="gm-premium-width">
            <div>
              <p className="gm-premium-kicker">YOUR BUSINESS IS THE STARTING POINT</p>
              <h2 id="conversion-title">
                Put global risk
                <br />
                in your context.
              </h2>
              <p>
                Explore the workspace freely. Sign in to save your private business dependencies.
              </p>
            </div>
            <div className="gm-premium-actions">
              <Button asChild size="lg">
                <Link to="/app/my-business">
                  Build your business profile <ArrowUpRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/app">
                  Explore without signing in <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function DataAndEvidence() {
  const query = useQueryState(api.observations.sourceHealth);
  const health = query.data;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[12px] tracking-[0.14em] text-primary">
            VERIFIED OBSERVATIONS
          </p>
          <h2 className="t-section mt-1 text-[var(--exec-ink)]">Evidence, before conclusions.</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Stored publisher observations, with last successful source refreshes and reported data
            periods. Failed refreshes remain visible.
          </p>
        </div>
        <Link
          to="/app/data"
          className="exec-label text-[var(--exec-ink-dim)] transition-colors hover:text-[var(--exec-ink)]"
        >
          Source observatory →
        </Link>
      </div>
      <div className="card">
        {query.error && health === undefined ? (
          <div role="alert" className="p-4">
            <p className="text-sm text-muted-foreground">
              Source status is temporarily unavailable. Demo analysis remains separate from source
              readings.
            </p>
            <Button variant="outline" className="mt-3" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </div>
        ) : health === undefined ? (
          <Skeleton className="h-24 w-full" />
        ) : health.length === 0 ? (
          <p className="px-4 py-4 text-[13px] text-[var(--exec-ink-dim)]">
            No connector has returned a reading yet. This page shows no estimates while that is
            true.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--exec-hairline)]">
            {health.map((h) => {
              const def = SOURCES[h.sourceId as keyof typeof SOURCES];
              const name = def?.label ?? h.sourceId.charAt(0).toUpperCase() + h.sourceId.slice(1);
              return (
                <li
                  key={h.sourceId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--exec-ink)]">
                    {name}
                  </span>
                  <span className="exec-label">
                    {h.lastSuccessAt ? "REPORTED OBSERVATIONS" : "UNAVAILABLE"}
                  </span>
                  <span className="exec-label">
                    {h.lastSuccessAt
                      ? `last success ${relativeAge(h.lastSuccessAt)}`
                      : "never connected"}
                  </span>
                  <span className="exec-label">
                    {h.readingCount} verified reading
                    {h.readingCount === 1 ? "" : "s"}
                  </span>
                  <span className="exec-num w-full text-[12px] text-[var(--exec-ink-dim)] sm:w-auto">
                    {h.lastSuccessAt
                      ? `last successful refresh ${new Date(h.lastSuccessAt).toISOString().slice(0, 16).replace("T", " ")} UTC`
                      : "no stored reading"}
                    {h.asOf ? ` · data period ${h.asOf}` : ""}
                    {h.problem ? ` · last attempt failed: ${h.problem}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
