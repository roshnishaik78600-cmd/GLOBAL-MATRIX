import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ChokepointRow } from "@/lib/backend/api";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-shim";
import { pct } from "@/lib/format";
import { cn } from "@/lib/utils";

type Connection = { from: string; to: string; shared?: boolean };

export function SupplyDependencyFlow({
  row,
  onIndustry,
  onInspect,
}: {
  row: ChokepointRow;
  onIndustry: (id: string) => void;
  onInspect: (id: string) => void;
}) {
  const [selected, setSelected] = useState("root");
  const [showAllEconomies, setShowAllEconomies] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<{ connection: Connection; d: string }[]>([]);
  const connections: Connection[] = row.industries.flatMap((i) => [
    { from: "root", to: `dep-${i.id}` },
    { from: `dep-${i.id}`, to: `industry-${i.id}` },
  ]);
  connections.push(
    ...row.exposed.map((e) => ({ from: "root", to: `economy-${e.nodeId}`, shared: true })),
  );
  const industry = row.industries.find(
    (i) => selected === `dep-${i.id}` || selected === `industry-${i.id}`,
  );
  const economy = row.exposed.find((e) => selected === `economy-${e.nodeId}`);
  const related = new Set([selected, "root"]);
  if (industry) {
    related.add(`dep-${industry.id}`);
    related.add(`industry-${industry.id}`);
  }
  if (selected === "root")
    connections.forEach((c) => {
      related.add(c.from);
      related.add(c.to);
    });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const nodes = new Map(
        Array.from(element.querySelectorAll<HTMLElement>("[data-flow-node]")).map((node) => [
          node.dataset["flowNode"],
          node.getBoundingClientRect(),
        ]),
      );
      const edges: Connection[] = row.industries.flatMap((i) => [
        { from: "root", to: `dep-${i.id}` },
        { from: `dep-${i.id}`, to: `industry-${i.id}` },
      ]);
      edges.push(
        ...row.exposed.map((e) => ({ from: "root", to: `economy-${e.nodeId}`, shared: true })),
      );
      setPaths(
        edges.flatMap((connection) => {
          const a = nodes.get(connection.from),
            b = nodes.get(connection.to);
          if (!a || !b) return [];
          const horizontal = b.left > a.right;
          const x1 = (horizontal ? a.right : a.left + a.width / 2) - bounds.left;
          const y1 = (horizontal ? a.top + a.height / 2 : a.bottom) - bounds.top;
          const x2 = (horizontal ? b.left : b.left + b.width / 2) - bounds.left;
          const y2 = (horizontal ? b.top + b.height / 2 : b.top) - bounds.top;
          return [
            {
              connection,
              d: horizontal
                ? `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`
                : `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`,
            },
          ];
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, [row, showAllEconomies]);

  const node = (id: string, title: string, note: string, value?: string) => (
    <Button
      variant="outline"
      data-flow-node={id}
      aria-pressed={selected === id}
      onClick={() => setSelected(id)}
      className={cn(
        "relative z-10 h-auto w-full min-w-0 flex-col items-start gap-2 whitespace-normal rounded-md p-3 text-left",
        related.has(id) ? "border-primary bg-card" : "border-border bg-background opacity-45",
      )}
    >
      <span className="w-full text-sm font-semibold">{title}</span>
      <span className="text-xs font-normal leading-relaxed text-muted-foreground">{note}</span>
      {value && <span className="font-mono text-sm text-primary">{value}</span>}
    </Button>
  );

  return (
    <>
      <div
        ref={container}
        className="relative grid grid-cols-1 items-start gap-8 p-4 lg:grid-cols-4 lg:gap-10 lg:p-6"
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {paths.map(({ connection: c, d }) => (
            <path
              key={`${c.from}-${c.to}`}
              d={d}
              fill="none"
              stroke={related.has(c.from) && related.has(c.to) ? "var(--primary)" : "var(--border)"}
              strokeWidth={related.has(c.to) ? 2 : 1}
              strokeDasharray={c.shared ? "4 5" : undefined}
            />
          ))}
        </svg>
        <div className="relative min-w-0 space-y-3">
          <h3 className="bg-background text-xs font-medium text-muted-foreground">
            01 / Chokepoint
          </h3>
          {node(
            "root",
            row.label,
            row.region,
            `${pct(row.load)} load · ${pct(row.criticality)} criticality`,
          )}
        </div>
        <div className="relative min-w-0 space-y-3">
          <h3 className="bg-background text-xs font-medium text-muted-foreground">
            02 / Direct dependencies
          </h3>
          {row.industries.map((i) => (
            <div key={i.id}>
              {node(
                `dep-${i.id}`,
                i.role === "input" ? "Input dependency" : "Transit dependency",
                i.note,
                i.role === "input"
                  ? `${pct(i.share)} declared input share`
                  : "Route share not declared",
              )}
            </div>
          ))}
          {!row.industries.length && (
            <p className="text-sm text-muted-foreground">No declared dependencies.</p>
          )}
        </div>
        <div className="relative min-w-0 space-y-3">
          <h3 className="bg-background text-xs font-medium text-muted-foreground">
            03 / Affected industries
          </h3>
          {row.industries.map((i) => (
            <div key={i.id}>
              {node(
                `industry-${i.id}`,
                i.label,
                "Whole-sector modelled exposure",
                pct(i.sectorLoad),
              )}
            </div>
          ))}
        </div>
        <div className="relative min-w-0 space-y-3">
          <h3 className="bg-background text-xs font-medium text-muted-foreground">
            04 / Downstream exposure
          </h3>
          <p className="relative z-10 bg-background text-xs leading-relaxed text-muted-foreground">
            Dashed links: economies sharing this chokepoint’s events, not industry-to-country supply
            routes.
          </p>
          {(showAllEconomies ? row.exposed : row.exposed.slice(0, 3)).map((e) => (
            <div key={e.nodeId}>
              {node(
                `economy-${e.nodeId}`,
                e.label,
                `Shared-event coupling ${e.coupling.toFixed(2)}`,
                `${pct(e.load)} economy load`,
              )}
            </div>
          ))}
          {row.exposed.length > 3 && (
            <Button
              variant="ghost"
              className="relative z-10 h-auto w-full whitespace-normal bg-background text-xs"
              onClick={() => setShowAllEconomies((v) => !v)}
            >
              {showAllEconomies
                ? "Show top 3 economies"
                : `View all ${row.exposed.length} economies`}
            </Button>
          )}
          {!row.exposed.length && (
            <p className="text-sm text-muted-foreground">No shared-event exposure resolved.</p>
          )}
        </div>
      </div>
      <div
        className="grid min-w-0 gap-4 border-t border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
        aria-live="polite"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold">{industry?.label ?? economy?.label ?? row.label}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {industry
              ? `${industry.note} ${industry.role === "input" ? `Declared input share: ${pct(industry.share)}.` : "Declared route; no transit share supplied."} Sector load ${pct(industry.sectorLoad)} covers all contributing scenario events, not only this chokepoint.`
              : economy
                ? `Shared-event coupling: ${economy.coupling.toFixed(2)}. Economy load: ${pct(economy.load)}. This is common event exposure, not observed shipping or proven downstream causation.`
                : `${row.industries.length} declared sector dependencies · ${row.exposed.length} economies share scenario events. Structural criticality ${pct(row.criticality)}; modelled load ${pct(row.load)}.`}
          </p>
        </div>
        {industry ? (
          <Button variant="outline" onClick={() => onIndustry(industry.id)}>
            Sector chain <ArrowUpRight />
          </Button>
        ) : (
          <Button variant="outline" onClick={() => onInspect(economy?.nodeId ?? row.nodeId)}>
            Inspect node <ArrowUpRight />
          </Button>
        )}
      </div>
      <details className="border-t border-border p-4">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
          Model provenance & contributing events
        </summary>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Model output from the demonstration scenario corpus. Solid links reflect the industry
          registry’s declared input or route membership. Exposure values are unchanged. No
          industry-to-economy relationship is inferred.
        </p>
        <ul className="mt-3 space-y-2">
          {row.events.map((e, i) => (
            <li
              key={`${e.eventId}-${e.channel}-${i}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-xs"
            >
              <Link to={`/app/event/${e.eventId}`} className="text-foreground hover:underline">
                {e.title} · {e.channel}
              </Link>
              <span className="font-mono text-muted-foreground">
                {e.weight.toFixed(3)} contribution
              </span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
