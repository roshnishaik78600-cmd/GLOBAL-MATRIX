import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { riskColorForScore } from "@/lib/intel/visual";
import { Button } from "@/components/ui/button";
import { Maximize2, Minus, Plus } from "lucide-react";

export interface CanvasNode {
  id: string;
  label: string;
  kind: string;
  weight: number;
}
export interface CanvasEdge {
  from: string;
  to: string;
  weight: number;
  label: string;
}
export type GraphSelection = { type: "node"; id: string } | { type: "edge"; index: number } | null;

const ORDER = ["Event", "Channel", "Country", "Corridor", "Industry"];
const ROW = 64;
const COL = 300;

/** Split a label into at most `max` lines of ~`width` chars without cutting words. */
export function wrapLabel(label: string, width = 22, max = 2): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > width && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = `${kept[max - 1]}…`;
    return kept;
  }
  return lines;
}

export function ImpactGraphCanvas({
  nodes,
  edges,
  selection,
  onSelect,
  highlight,
}: {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  selection: GraphSelection;
  onSelect: (s: GraphSelection) => void;
  highlight: Set<string> | null;
}) {
  const placed = useMemo(() => {
    const cols = ORDER.map((k) => nodes.filter((n) => n.kind === k)).filter((l) => l.length);
    const maxRows = Math.max(1, ...cols.map((c) => c.length));
    const height = maxRows * ROW + 40;
    const out = new Map<string, CanvasNode & { x: number; y: number }>();
    cols.forEach((list, ci) => {
      const offset = (height - list.length * ROW) / 2;
      list.forEach((n, i) =>
        out.set(n.id, { ...n, x: 90 + ci * COL, y: offset + i * ROW + ROW / 2 }),
      );
    });
    return { map: out, width: Math.max(1, cols.length - 1) * COL + 300, height };
  }, [nodes]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ x: 0, y: 0, k: 1 });
  const tRef = useRef(t);
  tRef.current = t;

  const fit = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const k = Math.min(w / placed.width, h / placed.height, 1.4);
    setT({ k, x: (w - placed.width * k) / 2, y: (h - placed.height * k) / 2 });
  }, [placed]);

  useEffect(() => {
    fit();
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  const zoomAt = (factor: number, px: number, py: number) =>
    setT((cur) => {
      const k = Math.min(4, Math.max(0.2, cur.k * factor));
      const r = k / cur.k;
      return { k, x: px - (px - cur.x) * r, y: py - (py - cur.y) * r };
    });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-dy * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const centerZoom = (f: number) => {
    const el = wrapRef.current;
    if (el) zoomAt(f, el.clientWidth / 2, el.clientHeight / 2);
  };

  const selNode = selection?.type === "node" ? selection.id : null;
  const maxEdge = Math.max(...edges.map((e) => e.weight), 0.0001);
  const lit = (id: string) => !highlight || highlight.has(id);

  return (
    <div className="relative">
      <div
        ref={wrapRef}
        className="h-[460px] w-full cursor-grab touch-none overflow-hidden active:cursor-grabbing md:h-[600px]"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || e.buttons === 0) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 4) return;
          d.moved = true;
          d.x = e.clientX;
          d.y = e.clientY;
          setT((cur) => ({ ...cur, x: cur.x + dx, y: cur.y + dy }));
        }}
        onPointerUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
      >
        <svg
          className="h-full w-full"
          role="group"
          aria-label={`Impact graph with ${nodes.length} nodes and ${edges.length} edges`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !drag.current?.moved) onSelect(null);
          }}
        >
          <g transform={`translate(${t.x} ${t.y}) scale(${t.k})`}>
            {edges.map((e, i) => {
              const a = placed.map.get(e.from);
              const b = placed.map.get(e.to);
              if (!a || !b) return null;
              const active = selection?.type === "edge" && selection.index === i;
              const touches = selNode && (e.from === selNode || e.to === selNode);
              const dim = (selNode && !touches) || !lit(e.from) || !lit(e.to);
              const d = `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;
              return (
                <g
                  key={i}
                  className="cursor-pointer"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (!drag.current?.moved) onSelect({ type: "edge", index: i });
                  }}
                >
                  <title>
                    {a.label} {e.label} {b.label} · weight {e.weight.toFixed(2)}
                  </title>
                  <path d={d} stroke="transparent" strokeWidth={12} fill="none" />
                  <path
                    d={d}
                    fill="none"
                    stroke={active ? "var(--primary)" : "var(--foreground)"}
                    strokeOpacity={active ? 1 : dim ? 0.08 : 0.42}
                    strokeWidth={0.6 + (e.weight / maxEdge) * 3}
                  />
                </g>
              );
            })}
            {[...placed.map.values()].map((n) => {
              const r = 5 + n.weight * 9;
              const active = selNode === n.id;
              const connected =
                selNode &&
                edges.some(
                  (e) =>
                    (e.from === selNode && e.to === n.id) || (e.to === selNode && e.from === n.id),
                );
              const dim = (selNode && !active && !connected) || !lit(n.id);
              const lines = wrapLabel(n.label);
              return (
                <g
                  key={n.id}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-pressed={active}
                  aria-label={`${n.label}, ${n.kind}, model weight ${(n.weight * 100).toFixed(0)} of 100`}
                  opacity={dim ? 0.3 : 1}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (!drag.current?.moved) onSelect({ type: "node", id: n.id });
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelect({ type: "node", id: n.id });
                    }
                  }}
                >
                  <title>
                    {n.label} · {n.kind} · weight {n.weight.toFixed(2)}
                  </title>
                  <circle cx={n.x} cy={n.y} r={r + 8} fill="transparent" />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={r}
                    fill="var(--background)"
                    stroke={active ? "var(--primary)" : riskColorForScore(n.weight * 100)}
                    strokeWidth={active ? 3 : 1.5}
                  />
                  <text
                    x={n.x + r + 6}
                    y={n.y - ((lines.length - 1) * 13) / 2 + 4}
                    fill={active ? "var(--foreground)" : "var(--muted-foreground)"}
                    style={{ fontSize: 12, fontWeight: active ? 600 : 400 }}
                  >
                    {lines.map((l, i) => (
                      <tspan key={i} x={n.x + r + 6} dy={i === 0 ? 0 : 13}>
                        {l}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="absolute right-2 top-2 flex flex-col gap-1">
        <Button size="icon" variant="outline" aria-label="Zoom in" onClick={() => centerZoom(1.25)}>
          <Plus className="size-4" />
        </Button>
        <Button size="icon" variant="outline" aria-label="Zoom out" onClick={() => centerZoom(0.8)}>
          <Minus className="size-4" />
        </Button>
        <Button size="icon" variant="outline" aria-label="Fit graph to view" onClick={fit}>
          <Maximize2 className="size-4" />
        </Button>
      </div>
      <p className="label pointer-events-none absolute bottom-2 left-3 text-muted-foreground">
        Drag to pan · scroll to zoom · click a node or link
      </p>
    </div>
  );
}
