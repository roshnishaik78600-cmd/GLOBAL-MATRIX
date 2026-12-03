import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SCENARIOS } from "@/lib/intel/scenarios";
import { allAssessments } from "@/lib/intel/engine";
import { INDUSTRIES } from "@/lib/intel/industries";
import { NODES } from "@/lib/intel/nodes";
import {
  groupByEvent,
  matchDependencies,
  type DeclaredDependency,
  type DependencyMatch,
} from "@/lib/intel/profile";
import { AFFINITY_BOOST } from "@/lib/intel/exposure";
import { CORPUS_LABEL } from "@/lib/intel/scenarios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CHANNEL_LABEL } from "@/lib/intel/types";
import { profileSchema } from "@/lib/commerce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BusinessSourceContext } from "@/components/viz/BusinessSourceContext";

export const Route = createFileRoute("/app/assess")({
  staticData: { sitemap: false },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app/assess" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app/assess" },
      { name: "robots", content: "noindex" },
      { title: "Exposure Intelligence — GlobalMatrix" },
      {
        name: "description",
        content:
          "Declare your industry and sourcing countries to see which tracked disruptions reach your business.",
      },
      { property: "og:title", content: "Exposure Intelligence — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "A personalised exposure view built only from relationships the model actually tracks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Assess,
});

const PLACES = NODES.filter((n) => n.kind === "economy" || n.kind === "bloc").sort((a, b) =>
  a.label.localeCompare(b.label),
);
const CHOKE = NODES.filter((n) => n.kind === "chokepoint" || n.kind === "corridor");
const empty = {
  company_name: "",
  industry_id: "",
  home_node: "",
  sourcing_nodes: [] as string[],
  products: "",
  concerns: "",
};
const sel = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";

function Assess() {
  const { user, isLoading } = useAuth();
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<DependencyMatch | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("business_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data)
          setForm({
            company_name: data.company_name ?? "",
            industry_id: data.industry_id,
            home_node: data.home_node,
            sourcing_nodes: data.sourcing_nodes,
            products: data.products ?? "",
            concerns: data.concerns ?? "",
          });
        setLoaded(true);
      });
  }, [user]);

  const matches = useMemo(() => {
    if (!form.industry_id && !form.home_node) return null;
    const deps: DeclaredDependency[] = [
      ...(form.industry_id ? [{ kind: "industry" as const, refId: form.industry_id }] : []),
      ...[form.home_node, ...form.sourcing_nodes]
        .filter(Boolean)
        .map((refId) => ({ kind: "node" as const, refId })),
    ];
    return matchDependencies(deps, allAssessments(SCENARIOS));
  }, [form.industry_id, form.home_node, form.sourcing_nodes]);

  const toggle = (id: string) =>
    setForm((f) => ({
      ...f,
      sourcing_nodes: f.sourcing_nodes.includes(id)
        ? f.sourcing_nodes.filter((x) => x !== id)
        : [...f.sourcing_nodes, id].slice(0, 20),
    }));

  async function save() {
    if (!user) return;
    const p = profileSchema.safeParse({ ...form, company_name: form.company_name || undefined });
    if (!p.success) {
      toast.error(p.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("business_profiles").upsert(
      {
        ...p.data,
        company_name: p.data.company_name ?? null,
        products: p.data.products ?? null,
        concerns: p.data.concerns ?? null,
        user_id: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    setSaving(false);
    if (error) toast.error("Could not save your profile. Please try again.");
    else toast.success("Profile saved");
  }

  return (
    <div className="gm-account-page mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-4xl font-semibold text-foreground">Exposure Intelligence</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Your business dependencies, reported source context and scenario impact.
      </p>
      <nav
        aria-label="Business exposure workflow"
        className="mt-5 grid min-w-0 grid-cols-2 gap-3 border-y border-border py-4 text-xs sm:grid-cols-4"
      >
        <a href="#business-dependencies" className="text-primary">
          01 · Dependencies
        </a>
        <a href="#business-exposure" className="text-primary">
          02 · Scenario exposure
        </a>
        <Link to="/app/chain" className="text-primary">
          03 · Investigate pathways
        </Link>
        <Link to="/app/scenarios" className="text-primary">
          04 · Assess consequences
        </Link>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div id="business-dependencies" className="min-w-0 space-y-6 border-t border-border pt-6">
          <h2 className="text-lg font-semibold">Business exposure profile</h2>
          <Button asChild variant="outline">
            <Link to="/app/my-business">Manage all business dependencies</Link>
          </Button>
          <div className="space-y-1.5">
            <Label>Company name (optional)</Label>
            <Input
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Industry</Label>
            <select
              className={sel}
              value={form.industry_id}
              onChange={(e) => setForm({ ...form, industry_id: e.target.value })}
            >
              <option value="">Choose…</option>
              {INDUSTRIES.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Country of operation</Label>
            <select
              className={sel}
              value={form.home_node}
              onChange={(e) => setForm({ ...form, home_node: e.target.value })}
            >
              <option value="">Choose…</option>
              {PLACES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Sourcing countries & shipping routes</Label>
            <div className="flex flex-wrap gap-1.5">
              {[...PLACES, ...CHOKE]
                .filter((n) => n.id !== form.home_node)
                .map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => toggle(n.id)}
                    aria-pressed={form.sourcing_nodes.includes(n.id)}
                    className={`rounded border px-2 py-1 text-xs ${form.sourcing_nodes.includes(n.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
                  >
                    {n.label}
                  </button>
                ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Key products, commodities or components</Label>
            <Textarea
              rows={2}
              value={form.products}
              onChange={(e) => setForm({ ...form, products: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Concerns & monitoring priorities</Label>
            <Textarea
              rows={2}
              value={form.concerns}
              onChange={(e) => setForm({ ...form, concerns: e.target.value })}
            />
          </div>
          {isLoading ? null : user ? (
            <Button onClick={save} disabled={saving || (!loaded && !!user)}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>{" "}
              to save this profile and revisit it.
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">
            Products and concerns are stored for your reference and for tailored reports; the model
            does not score free text.
          </p>
        </div>

        <div id="business-exposure" className="min-w-0">
          <h2 className="mb-4 text-lg font-semibold">Scenario exposure · modelled</h2>
          {!matches ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Choose an industry or country to see your exposure.
            </div>
          ) : matches.length === 0 ? (
            <div className="rounded-lg border border-border p-8 text-sm text-muted-foreground">
              No tracked event currently reaches what you declared. That is a finding, not a
              guarantee — coverage is limited to the corpus.
            </div>
          ) : (
            <div className="space-y-4">
              {matches.map((m) => {
                const key = `${m.kind}:${m.refId}`;
                const groups = groupByEvent(m.contributions);
                const open = !!expanded[key];
                const shown = open ? groups : groups.slice(0, 4);
                return (
                  <div key={key} className="rounded-lg border border-border bg-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <p className="font-semibold text-foreground">
                        {m.label}{" "}
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          {m.kind === "industry"
                            ? "your industry"
                            : m.refId === form.home_node
                              ? "where you operate"
                              : "you source from"}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setDetail(m)}
                        className="font-mono text-sm text-foreground underline decoration-dotted underline-offset-4 hover:text-primary"
                        aria-label={`Explain ${Math.round(m.load * 100)}% exposure for ${m.label}`}
                      >
                        {Math.round(m.load * 100)}%
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Modelled exposure from {groups.length} unique event
                      {groups.length === 1 ? "" : "s"} ·{" "}
                      {m.kind === "node"
                        ? "direct pathway in the event data"
                        : "inferred via the industry's producers, inputs and routes"}
                    </p>
                    {groups.length > 4 && (
                      <p className="mt-3 text-[11px] uppercase tracking-wide text-muted-foreground">
                        {open
                          ? `All ${groups.length} events`
                          : `Preview · top 4 of ${groups.length} events`}
                      </p>
                    )}
                    <ul className="mt-2 space-y-1.5">
                      {shown.map((g) => (
                        <li key={g.eventId} className="grid min-w-0 grid-cols-1 gap-1 text-sm">
                          <Link
                            to="/app/report/$eventId"
                            params={{ eventId: g.eventId }}
                            className="min-w-0 text-foreground hover:text-primary"
                          >
                            {g.title}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {g.channels
                              .map((ch) => {
                                const t = g.terms.filter((x) => x.channel === ch);
                                const lo = Math.min(...t.map((x) => x.lagDays[0]));
                                const hi = Math.max(...t.map((x) => x.lagDays[1]));
                                return `${CHANNEL_LABEL[ch]} · ${lo}–${hi}d`;
                              })
                              .join(" / ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {groups.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setExpanded((x) => ({ ...x, [key]: !open }))}
                        className="mt-3 text-xs text-primary hover:underline"
                        aria-expanded={open}
                      >
                        {open ? "Show preview only" : `View all ${groups.length} events`}
                      </button>
                    )}
                    <div className="mt-4 border-t border-border pt-3 text-xs">
                      {m.kind === "industry" ? (
                        <Link
                          to="/app/industry/$industryId"
                          params={{ industryId: m.refId }}
                          className="text-primary hover:underline"
                        >
                          Investigate sector dependencies →
                        </Link>
                      ) : (
                        <Link
                          to="/app/country/$nodeId"
                          params={{ nodeId: m.refId }}
                          className="text-primary hover:underline"
                        >
                          Investigate economy exposure →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {form.home_node || form.sourcing_nodes.length ? (
        <BusinessSourceContext nodes={[form.home_node, ...form.sourcing_nodes].filter(Boolean)} />
      ) : null}
      <ExposureDetail match={detail} onClose={() => setDetail(null)} />
    </div>
  );
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function ExposureDetail({
  match,
  onClose,
}: {
  match: DependencyMatch | null;
  onClose: () => void;
}) {
  const groups = match ? groupByEvent(match.contributions) : [];
  const raw = groups.reduce((s, g) => s + g.contribution, 0);
  const verified = !!match && Math.abs(Math.min(1, raw / match.ceiling) - match.load) < 1e-9;
  const dates = groups
    .map((g) => SCENARIOS.find((sc) => sc.id === g.eventId)?.detectedAt)
    .filter((d): d is string => !!d && !Number.isNaN(Date.parse(d)))
    .sort();
  return (
    <Dialog open={!!match} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        {match && (
          <>
            <DialogHeader>
              <DialogTitle>
                {match.label} · {Math.round(match.load * 100)}% modelled exposure
              </DialogTitle>
              <DialogDescription>
                Modelled from demonstration scenarios — not observed causation.
              </DialogDescription>
            </DialogHeader>
            {!verified ? (
              <p className="text-sm text-muted-foreground">Calculation unavailable</p>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="rounded border border-border p-3 font-mono text-xs text-muted-foreground">
                  <p>
                    term = impact × {match.kind === "industry" ? "structural share" : "share (1)"} ×
                    magnitude × confidence × affinity ({AFFINITY_BOOST} if channel matches, else 1)
                  </p>
                  <p className="mt-1">
                    exposure = min(1, Σ terms ÷ {match.ceiling}) = min(1, {raw.toFixed(3)} ÷{" "}
                    {match.ceiling}) = {pct(match.load)}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <dt className="text-muted-foreground">Model version</dt>
                  <dd>{CORPUS_LABEL}</dd>
                  <dt className="text-muted-foreground">Time period</dt>
                  <dd>
                    {dates.length
                      ? `${dates[0]!.slice(0, 10)} → ${dates[dates.length - 1]!.slice(0, 10)} (scenario detection dates)`
                      : "Unavailable"}
                  </dd>
                  <dt className="text-muted-foreground">Unique events</dt>
                  <dd>{groups.length}</dd>
                  <dt className="text-muted-foreground">By channel</dt>
                  <dd>
                    {match.byChannel
                      .filter((c) => c.load > 0)
                      .map((c) => `${CHANNEL_LABEL[c.channel]} ${pct(c.load)}`)
                      .join(" · ") || "None"}
                  </dd>
                </dl>
                <div>
                  <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                    Contributing events
                  </p>
                  <ul className="space-y-3">
                    {groups.map((g) => (
                      <li key={g.eventId} className="border-t border-border pt-2">
                        <div className="flex justify-between gap-3">
                          <span className="font-medium text-foreground">{g.title}</span>
                          <span className="shrink-0 font-mono text-xs">
                            {g.contribution.toFixed(3)} ({pct(g.contribution / match.ceiling)})
                          </span>
                        </div>
                        <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-muted-foreground">
                          {g.terms.map((t, i) => (
                            <li key={i}>
                              {CHANNEL_LABEL[t.channel]} via {t.viaNodeLabel}: {t.impact} ×{" "}
                              {t.share} × {t.magnitude} × {t.confidence} × {t.affinity} ={" "}
                              {t.contribution.toFixed(3)}
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
