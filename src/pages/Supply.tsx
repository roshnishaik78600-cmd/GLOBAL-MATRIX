import { useMemo, useState } from "react";
import { useQuery } from "@/lib/backend/shim";
import { api } from "@/lib/backend/api";
import { useFocus } from "@/lib/focus";
import { getNode } from "@/lib/intel/nodes";
import { pct } from "@/lib/format";
import { WorldMap, MapLegend } from "@/components/viz/WorldMap";
import { FlowDiagram } from "@/components/viz/Flow";
import { SupplyDependencyFlow } from "@/components/viz/exec/SupplyDependencyFlow";
import { Button } from "@/components/ui/button";
import { Meter } from "@/components/intel/primitives";
import { cn } from "@/lib/utils";
import { Action, PageFrame, PageLoading, Region, Segmented } from "@/components/viz/exec/design";
import {
  ExecCard,
  DominantCard,
  SectionTitle,
  BasisTag,
  NoDataAvailable,
} from "@/components/viz/exec/system";

/**
 * Supply chains — the chokepoint analyzer.
 *
 * The dominant visual is a single bottleneck at a time: what feeds it, what
 * routes through it, and which economies share its exposure. That is the
 * question this page exists to answer, and it is answered by choosing a node
 * rather than by showing every node at once.
 *
 * No animation appears here. Particles on a supply-chain diagram imply freight
 * moving on a lane the data does not measure.
 */
export default function Supply() {
  const board = useQuery(api.chokepoints.chokepointBoard);
  const directory = useQuery(api.intel.industryDirectory);
  const [selected, setSelected] = useState<string | null>(null);
  const [industryId, setIndustryId] = useState<string | null>(null);
  const [view, setView] = useState<"chokepoints" | "sectors">("chokepoints");
  const { toggle } = useFocus();

  const activeIndustry = industryId ?? directory?.industries[0]?.id ?? null;
  const flow = useQuery(
    api.intel.supplyFlow,
    activeIndustry ? { industryId: activeIndustry } : "skip",
  );

  const rows = board?.rows ?? [];
  const active = selected ?? rows[0]?.nodeId ?? null;

  // Geospatial flow. The chain's edges are stage-to-stage ("route" → "producer"),
  // so the arcs are built from real stage membership: each declared route and
  // input node feeds each producer, and each producer feeds each consumer. That
  // keeps every drawn point a real economy or chokepoint with real coordinates.
  const { geoNodes, geoFlows } = useMemo(() => {
    const stages = new Map((flow?.stages ?? []).map((s) => [s.id, s.nodeIds]));
    const producers = stages.get("producer") ?? [];
    const upstreams = [...(stages.get("input") ?? []), ...(stages.get("route") ?? [])];
    const consumers = stages.get("consumer") ?? [];

    const ids = new Set<string>([...upstreams, ...producers, ...consumers]);
    const nodes = [...ids]
      .map((id) => {
        const node = getNode(id);
        if (node.lat === undefined || node.lon === undefined) return null;
        return {
          nodeId: id,
          label: node.label,
          kind: node.kind,
          load: 0.5,
          eventCount: 0,
          criticality: node.criticality,
        };
      })
      .filter(Boolean) as {
      nodeId: string;
      label: string;
      kind: string;
      load: number;
      eventCount: number;
      criticality: number;
    }[];
    const plotted = new Set(nodes.map((n) => n.nodeId));

    const arcs = [
      ...upstreams.flatMap((u) => producers.map((p) => ({ from: u, to: p, weight: 1 }))),
      ...producers.flatMap((p) => consumers.map((c) => ({ from: p, to: c, weight: 1 }))),
    ].filter((a) => plotted.has(a.from) && plotted.has(a.to));

    return { geoNodes: nodes, geoFlows: arcs };
  }, [flow]);

  const sector = directory?.industries.find((i) => i.id === activeIndustry);

  // Both boards are unconditional queries, and every list below is built from
  // them. Until they answer, an empty list would say "no chokepoint carries
  // exposure in this corpus" — a claim about the data, made before the data
  // arrived. The page holds its own shape instead.
  if (!board || !directory) {
    return (
      <PageLoading
        eyebrow="Supply chains"
        title="Supply chain chokepoint analyzer"
        lede="Single points of failure, one at a time, and the sectors that depend on each."
      />
    );
  }

  return (
    <PageFrame
      layout="workspace"
      className="gm-supply-page"
      eyebrow="Supply chains"
      title="Supply chain chokepoint analyzer"
      lede="Single points of failure, one at a time, and the sectors that depend on each."
      actions={
        <>
          <Segmented
            options={[
              { id: "chokepoints", label: "CHOKEPOINTS" },
              { id: "sectors", label: "BY SECTOR" },
            ]}
            value={view}
            onChange={setView}
          />
          <Action to="/app/industries">Industry matrix</Action>
        </>
      }
    >
      {view === "chokepoints" ? (
        <div className="space-y-6">
          <section aria-label="Compare chokepoints">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Compare chokepoints</h2>
              <BasisTag basis="model" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {rows.map((row) => (
                <Button
                  key={row.nodeId}
                  variant="outline"
                  aria-pressed={active === row.nodeId}
                  onClick={() => setSelected(row.nodeId)}
                  className={cn(
                    "h-auto min-w-0 flex-col items-stretch justify-start gap-3 whitespace-normal rounded-md p-4 text-left",
                    active === row.nodeId && "border-primary bg-card",
                  )}
                >
                  <span className="text-sm font-semibold">{row.label}</span>
                  <span className="grid grid-cols-2 gap-3">
                    <span>
                      <span className="block text-xs text-muted-foreground">Modelled load</span>
                      <span className="font-mono text-xl text-primary">{pct(row.load)}</span>
                    </span>
                    <span>
                      <span className="block text-xs text-muted-foreground">Criticality</span>
                      <span className="font-mono text-xl">{pct(row.criticality)}</span>
                    </span>
                  </span>
                  <span className="text-xs font-normal leading-relaxed text-muted-foreground">
                    {row.industries.length} affected sectors ·{" "}
                    {row.industries.map((i) => i.label).join(", ") || "None declared"}
                  </span>
                </Button>
              ))}
            </div>
          </section>
          <section className="min-w-0 border-y border-border" aria-label="Dependency flow">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">Dependency flow</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Declared structure · modelled exposure · not measured freight
                </p>
              </div>
              <BasisTag basis="model" />
            </div>
            {rows.find((r) => r.nodeId === active) ? (
              rows
                .filter((r) => r.nodeId === active)
                .map((row) => (
                  <SupplyDependencyFlow
                    key={row.nodeId}
                    row={row}
                    onIndustry={(id) => {
                      setIndustryId(id);
                      setView("sectors");
                    }}
                    onInspect={(id) => toggle({ kind: "node", id })}
                  />
                ))
            ) : (
              <NoDataAvailable
                title="No chokepoint exposure resolved"
                reason="No relationships are inferred to fill an empty diagram."
              />
            )}
          </section>
          <section aria-label="Sector exposure rankings">
            <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
              <h2 className="text-base font-semibold">Sector exposure rankings</h2>
              <BasisTag basis="model" />
            </div>
            <p className="mb-4 text-xs text-muted-foreground">
              Whole-sector load across the scenario corpus · substitution lead in months
            </p>
            <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
              {directory.industries.map((r, i) => (
                <li key={r.id} className="border-t border-border py-3">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setIndustryId(r.id);
                      setView("sectors");
                    }}
                    className="grid h-auto w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 gap-y-2 whitespace-normal px-0 text-left"
                  >
                    <span className="min-w-0 text-sm font-medium">
                      <span className="mr-2 font-mono text-xs text-muted-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {r.label}
                    </span>
                    <span className="w-12 text-right font-mono text-sm text-primary">
                      {pct(r.load)}
                    </span>
                    <span className="w-14 text-right font-mono text-xs text-muted-foreground">
                      {r.substitutionMonths} mo
                    </span>
                    <Meter value={r.load} tone="signal" className="col-span-3 w-full" />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Region width={12}>
            <DominantCard
              title="Sector dependency chain"
              meta={`${flow?.industry.label ?? "—"} · declared structure, derived edge weight`}
              right={
                <>
                  <BasisTag basis="model" />
                  <select
                    value={activeIndustry ?? ""}
                    onChange={(e) => setIndustryId(e.target.value)}
                    className="h-6 border border-[var(--exec-hairline)] bg-[var(--exec-surface)] px-1.5 text-[12px] text-[var(--exec-ink)] outline-none"
                    aria-label="Select sector"
                  >
                    {directory?.industries.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </>
              }
            >
              {flow === undefined ? (
                // flow is selected per sector, so it loads after the page does.
                // "declares no dependency stages" is a statement about the
                // sector, so it must wait until the sector has been read.
                <p className="px-3 py-6 text-[13px] text-[var(--exec-ink-dim)]">
                  Reading the declared structure for this sector…
                </p>
              ) : flow === null ? (
                // The query reserves null for an id the sector registry does not
                // hold — a real not-found, distinct from the loading branch above.
                <NoDataAvailable
                  title="No structure for this sector id"
                  reason="The sector registry holds no entry for this id, so there is no declared structure to walk. Nothing is inferred in its place."
                />
              ) : flow.stages.length > 0 ? (
                <FlowDiagram stages={flow.stages} edges={flow.edges} />
              ) : (
                <NoDataAvailable
                  title="This sector declares no dependency stages"
                  reason="Stage membership is structural reference data. A sector with no declared input, route, producer or consumer stage renders nothing rather than a generic chain."
                />
              )}
            </DominantCard>
          </Region>

          <Region width={4}>
            <ExecCard className="h-full">
              <SectionTitle meta="declared structure">Sector structure</SectionTitle>
              {sector ? (
                <ul className="divide-y divide-[var(--exec-hairline)]">
                  <li className="px-3 py-2">
                    <p className="exec-label">Concentration</p>
                    <p className="exec-num mt-1 text-[15px] font-bold text-[var(--exec-ink)]">
                      {pct(sector.concentration)}
                    </p>
                    <p className="exec-label mt-0.5 normal-case">
                      Largest single producer&apos;s share of this sector&apos;s output
                    </p>
                  </li>
                  <li className="px-3 py-2">
                    <p className="exec-label">Fragility</p>
                    <p className="exec-num mt-1 text-[15px] font-bold text-[var(--exec-ink)]">
                      {pct(sector.fragility)}
                    </p>
                  </li>
                  <li className="px-3 py-2">
                    <p className="exec-label">Substitution lead</p>
                    <p className="exec-num mt-1 text-[15px] font-bold text-[var(--exec-ink)]">
                      {sector.substitutionMonths} mo
                    </p>
                  </li>
                  <li className="px-3 py-2">
                    <p className="exec-label">Events reaching it</p>
                    <p className="exec-num mt-1 text-[15px] font-bold text-[var(--exec-ink)]">
                      {sector.eventCount}
                    </p>
                  </li>
                  <li className="px-3 py-2">
                    <p className="exec-label">Dominant channel</p>
                    <p className="mt-1 text-[12px] text-[var(--exec-ink)]">{sector.topChannel}</p>
                  </li>
                </ul>
              ) : (
                <NoDataAvailable
                  title="No sector selected"
                  reason="Choose a sector from the list above to read its structural parameters."
                />
              )}
            </ExecCard>
          </Region>

          <Region width={8}>
            <ExecCard className="h-full">
              <SectionTitle meta="producers and consumers with real coordinates">
                Geospatial flow
              </SectionTitle>
              {geoNodes.length === 0 ? (
                <div className="px-3 py-6">
                  <p className="exec-label text-[var(--exec-ink)]">
                    NO VERIFIED GEOGRAPHIC DATA AVAILABLE
                  </p>
                  <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-[var(--exec-ink-dim)]">
                    Every stage in this sector&apos;s chain is an abstraction such as
                    &ldquo;input&rdquo; or &ldquo;route&rdquo;, which has no place on the map.
                    GlobalMatrix does not place those at approximate coordinates to fill the frame;
                    the chain is shown above in full instead.
                  </p>
                </div>
              ) : (
                <>
                  <WorldMap nodes={geoNodes} flows={geoFlows} height={340} />
                  <div className="border-t border-[var(--exec-hairline)]">
                    <MapLegend />
                  </div>
                  <p className="border-t border-[var(--exec-hairline)] px-3 py-2 text-[12px] leading-relaxed text-[var(--exec-ink-dim)]">
                    Arcs follow the sector&apos;s declared structure: each input and route node
                    feeds each declared producer, and each producer feeds each declared consumer.
                    Their weights are structural shares, not measured tonnage — no shipment-level
                    data is connected.
                  </p>
                </>
              )}
            </ExecCard>
          </Region>
        </div>
      )}
    </PageFrame>
  );
}
