import type React from "react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-shim";
import { useQuery } from "@/lib/backend/shim";
import { api } from "@/lib/backend/api";
import { PageFrame } from "@/components/viz/exec/design";
import { ImpactGraphCanvas, type GraphSelection } from "@/components/graph/ImpactGraphCanvas";
import { Bar, NoData, Panel, Skeleton } from "@/components/viz/core";
import { Input } from "@/components/ui/input";
import { riskColorForScore } from "@/lib/intel/visual";
import { Button } from "@/components/ui/button";
import { FiveStageStory } from "@/components/landing/ReferenceStory";

/**
 * Graph explorer.
 *
 * Layout is deterministic (layered by node kind) rather than force-directed,
 * so the same selection always produces the same readable picture.
 */
export default function GraphExplorerPage() {
  const feed = useQuery(api.intel.detectionFeed, {});
  const [params, setParams] = useSearchParams();
  const [selection, setSelection] = useState<GraphSelection>(null);
  const [isolate, setIsolate] = useState(false);
  const [query, setQuery] = useState("");
  const [hiddenKinds, setHiddenKinds] = useState<Set<string>>(new Set());

  const eventId = params.get("event") ?? feed?.rows[0]?.id;
  const graph = useQuery(api.intel.eventGraph, eventId ? { eventId } : "skip");
  const nodeCount = graph?.nodes.length ?? 0;
  const selNode = selection?.type === "node" ? selection.id : null;

  // Every view is a subset of the real graph: filters only hide nodes/edges.
  const view = useMemo(() => {
    if (!graph) return { nodes: [], edges: [] as NonNullable<typeof graph>["edges"] };
    let nodes = graph.nodes.filter((n) => !hiddenKinds.has(n.kind));
    if (isolate && selNode) {
      const keep = new Set([selNode]);
      for (const e of graph.edges) {
        if (e.from === selNode) keep.add(e.to);
        if (e.to === selNode) keep.add(e.from);
      }
      nodes = nodes.filter((n) => keep.has(n.id));
    }
    const ids = new Set(nodes.map((n) => n.id));
    const edges = graph.edges.filter((e) => ids.has(e.from) && ids.has(e.to));
    return { nodes, edges };
  }, [graph, isolate, selNode, hiddenKinds]);

  const highlight = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return new Set(view.nodes.filter((n) => n.label.toLowerCase().includes(q)).map((n) => n.id));
  }, [query, view.nodes]);

  const kindCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of graph?.nodes ?? []) m.set(n.kind, (m.get(n.kind) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [graph]);

  const choose = (s: GraphSelection) => {
    setSelection(s);
    if (!s || s.type !== "node") setIsolate(false);
  };

  if (!feed) {
    return (
      <main>
        <div className="p-3">
          <Skeleton className="h-[520px] w-full" />
        </div>
      </main>
    );
  }

  const label = (id: string) => graph?.nodes.find((n) => n.id === id)?.label ?? id;
  const edgeSel = selection?.type === "edge" ? view.edges[selection.index] : undefined;
  const nodeSel = selNode ? graph?.nodes.find((n) => n.id === selNode) : undefined;

  return (
    <PageFrame
      layout="workspace"
      eyebrow="Knowledge graph"
      title="Impact Graph"
      lede="Select a signal. Explore its modelled pathways and inspect the supported exposure relationships."
      actions={
        <label className="flex items-center gap-2">
          <span className="exec-label">Event</span>
          <select
            value={eventId ?? ""}
            onChange={(e) => {
              setSelection(null);
              setIsolate(false);
              setParams(e.target.value ? { event: e.target.value } : {});
            }}
            className="max-w-[16rem] border border-[var(--exec-hairline-strong)] bg-transparent px-2 py-1.5 text-[12px] text-[var(--exec-ink)]"
          >
            {(feed?.rows ?? []).map((r) => (
              <option key={r.id} value={r.id} className="bg-[var(--exec-base)]">
                {r.reference} — {r.title.slice(0, 40)}
              </option>
            ))}
          </select>
        </label>
      }
    >
      <div className="gm-graph-workspace grid grid-cols-1 gap-6 lg:col-span-12 xl:grid-cols-12">
        <section className="min-w-0 xl:col-span-8">
          <Panel
            title="Exposure network"
            meta={`${view.nodes.length} of ${nodeCount} nodes · ${view.edges.length} edges`}
            actions={
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setIsolate((v) => !v)}
                disabled={!selNode}
                title={selNode ? "Show only the selected node's neighbours" : "Select a node first"}
              >
                {isolate ? "Reset isolation" : "Isolate selection"}
              </Button>
            }
          >
            <div className="flex flex-wrap items-center gap-2 border-b border-rule px-3 py-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search entities"
                aria-label="Search entities"
                className="h-8 w-44"
              />
              {kindCounts.map(([kind, count]) => {
                const on = !hiddenKinds.has(kind);
                return (
                  <Button
                    key={kind}
                    size="sm"
                    variant={on ? "secondary" : "outline"}
                    aria-pressed={on}
                    onClick={() =>
                      setHiddenKinds((cur) => {
                        const next = new Set(cur);
                        if (next.has(kind)) next.delete(kind);
                        else next.add(kind);
                        return next;
                      })
                    }
                  >
                    {kind} · {count}
                  </Button>
                );
              })}
              {highlight && (
                <span className="label text-muted-foreground">{highlight.size} match</span>
              )}
            </div>
            {graph === null ? (
              <NoData reason="No exposure network exists for this event. Choose another event." />
            ) : graph ? (
              <ImpactGraphCanvas
                nodes={view.nodes}
                edges={view.edges}
                selection={selection}
                onSelect={choose}
                highlight={highlight}
              />
            ) : (
              <Skeleton className="h-[600px] w-full" />
            )}
            <p className="label border-t border-rule px-3 py-2 text-muted-foreground">
              Node radius = node weight (event 1.00, channel = pathway magnitude, place = highest
              modelled impact) · link width = magnitude, or impact × magnitude for exposure links
            </p>
          </Panel>
        </section>

        <section className="min-w-0 space-y-3 xl:col-span-4">
          <Panel title="Relationship context" meta="Modelled · not observed causation">
            {nodeSel && graph ? (
              <NodeInspector
                node={nodeSel}
                edges={graph.edges}
                label={label}
                event={graph.event}
                onEdge={(e) => {
                  const i = view.edges.indexOf(e);
                  if (i >= 0) setSelection({ type: "edge", index: i });
                }}
              />
            ) : edgeSel && graph ? (
              <EdgeInspector edge={edgeSel} label={label} event={graph.event} />
            ) : (
              <NoData reason="Click any node or link on the graph to inspect it." />
            )}
          </Panel>

          <Panel title="Not available">
            <p className="px-3 py-3 text-[12px] leading-relaxed text-muted-foreground">
              Company, commodity and policy nodes are absent because this build has no company
              graph, commodity registry or policy dataset. Adding them would mean inventing
              relationships, so they are not drawn.
            </p>
          </Panel>
        </section>
      </div>
      <details className="border-t border-border py-6 lg:col-span-12">
        <summary className="cursor-pointer text-lg font-medium">
          Follow the business impact workflow
        </summary>
        <FiveStageStory embedded />
      </details>
    </PageFrame>
  );
}

type G = NonNullable<ReturnType<typeof useGraphType>>;
// Helper only for type inference.
function useGraphType() {
  return useQuery(api.intel.eventGraph, "skip");
}
type GNode = G["nodes"][number];
type GEdge = G["edges"][number];
type GEvent = G["event"];

const pct = (v: number | null | undefined) =>
  v == null || Number.isNaN(v) ? "Unavailable" : v.toFixed(2);

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-[12px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="num text-right">{v}</span>
    </div>
  );
}

function Provenance({ event }: { event: GEvent }) {
  return (
    <div className="border-t border-rule pt-2">
      <Row k="Evidence class" v="MODELLED" />
      <Row k="Source" v={`Demonstration scenario ${event.reference}`} />
      <Row k="Scenario detected" v={new Date(event.detectedAt).toISOString().slice(0, 10)} />
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        No observed or reported source backs this pathway; it is a model assumption written for a
        demonstration scenario. It does not prove real-world causation.
      </p>
    </div>
  );
}

function NodeInspector({
  node,
  edges,
  label,
  event,
  onEdge,
}: {
  node: GNode;
  edges: GEdge[];
  label: (id: string) => string;
  event: GEvent;
  onEdge: (e: GEdge) => void;
}) {
  const incoming = edges.filter((e) => e.to === node.id);
  const outgoing = edges.filter((e) => e.from === node.id);
  const explain =
    node.kind === "Event"
      ? "Root of the scenario; weight fixed at 1.00."
      : node.kind === "Channel"
        ? "Weight = pathway magnitude: modelled pressure on this transmission channel (0–1)."
        : "Weight = highest modelled impact across channels reaching this place (0–1). It is not a probability or a loss estimate.";
  return (
    <div className="space-y-3 p-3">
      <div>
        <p className="text-[15px] font-semibold leading-snug">{node.label}</p>
        <p className="label mt-1 text-muted-foreground">{node.kind}</p>
        <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{node.description}</p>
      </div>
      <div>
        <Row k="Model weight" v={pct(node.weight)} />
        <Bar value={node.weight} tone={riskColorForScore(node.weight * 100)} height={5} />
        {node.kind !== "Event" && node.kind !== "Channel" && (
          <>
            <Row k="Region" v={node.region ?? "Unavailable"} />
            <Row k="Criticality (registry)" v={pct(node.criticality)} />
          </>
        )}
        <Row k="Confidence" v="Not calculated per node" />
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">{explain}</p>
      {[
        ["Incoming", incoming, (e: GEdge) => label(e.from)],
        ["Outgoing", outgoing, (e: GEdge) => label(e.to)],
      ].map(([title, list, other]) => (
        <div key={title as string}>
          <p className="label text-muted-foreground">
            {title as string} · {(list as GEdge[]).length}
          </p>
          <ul className="mt-1 divide-y divide-border">
            {(list as GEdge[]).map((e, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onEdge(e)}
                  className="w-full py-1.5 text-left text-[12px] hover:text-primary"
                >
                  {e.label} {(other as (e: GEdge) => string)(e)} ·{" "}
                  <span className="num">{e.weight.toFixed(2)}</span>
                </button>
              </li>
            ))}
            {(list as GEdge[]).length === 0 && (
              <li className="py-1.5 text-[12px] text-muted-foreground">None</li>
            )}
          </ul>
        </div>
      ))}
      <Provenance event={event} />
      {node.kind === "Country" || node.kind === "Corridor" ? (
        <Button asChild variant="outline" className="w-full">
          <Link to={`/app/country/${node.id}`}>Open place profile</Link>
        </Button>
      ) : node.kind === "Event" ? (
        <Button asChild variant="outline" className="w-full">
          <Link to={`/app/event/${node.id}`}>Open event assumptions</Link>
        </Button>
      ) : null}
    </div>
  );
}

function EdgeInspector({
  edge,
  label,
  event,
}: {
  edge: GEdge;
  label: (id: string) => string;
  event: GEvent;
}) {
  const exposure = edge.label === "exposes";
  return (
    <div className="space-y-3 p-3">
      <p className="text-[14px] font-semibold leading-snug">
        {label(edge.from)} → {label(edge.to)}
      </p>
      <p className="label text-muted-foreground">{edge.label}</p>
      <div>
        <Row k="Link weight" v={pct(edge.weight)} />
        <Row k="Pathway magnitude" v={pct(edge.magnitude)} />
        <Row k="Modelled impact" v={pct(edge.impact)} />
        <Row k="Structural exposure" v={pct(edge.exposure)} />
        <Row k="Direction" v={edge.direction} />
        <Row
          k="Lag (days)"
          v={
            edge.lagDays[0] === edge.lagDays[1]
              ? edge.lagDays[0]
              : `${edge.lagDays[0]}–${edge.lagDays[1]}`
          }
        />
        <Row k="Pathway confidence (model)" v={pct(edge.confidence)} />
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {exposure
          ? `Weight = impact ${pct(edge.impact)} × magnitude ${pct(edge.magnitude)} = ${edge.weight.toFixed(2)}.`
          : `Weight = pathway magnitude ${pct(edge.magnitude)}.`}
      </p>
      <div>
        <p className="label text-muted-foreground">Mechanism</p>
        <p className="mt-1 text-[12px] leading-relaxed">{edge.mechanism}</p>
        {edge.note && <p className="mt-2 text-[12px] leading-relaxed">{edge.note}</p>}
      </div>
      <Provenance event={event} />
    </div>
  );
}
