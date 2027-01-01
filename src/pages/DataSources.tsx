import { SourcedHeadlines } from "@/components/viz/VerifiedPanels";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useConvex, useQueryState } from "@/lib/backend/shim";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ExternalLink, RefreshCw } from "lucide-react";
import { api } from "@/lib/backend/api";
import { PageFrame } from "@/components/viz/exec/design";
import { SectionTitle } from "@/components/viz/exec/system";
import { Skeleton } from "@/components/viz/core";
import { SOURCE_LIST, formatAsOf } from "@/lib/sources";
import { freshnessOf, type Freshness } from "@/lib/freshness";
import { timestamp } from "@/lib/format";
import { LiveSignal, WebsiteClock } from "@/components/viz/Live";
import { useSourceControl } from "@/hooks/use-verified-data";
import { retrievalStamp } from "@/lib/trade-presentation";
import { localSourceTime } from "@/lib/source-time";
import { POLL } from "@/lib/sources-poll";

/**
 * Data sources and their live status.
 *
 * A monitoring board rather than a table of links: one card per connector,
 * each stating what it is, whether it answered, when the data it is showing
 * describes, when we pulled it, and what it cannot prove. A reader should be
 * able to check the claim "every number here is sourced" without reading a
 * paragraph first.
 *
 * Sources this build has *not* connected are shown on the same board, in the
 * same card design, marked unavailable. Hiding them would imply the capability
 * exists and merely failed; showing them next to the working ones is what makes
 * the register auditable.
 */

/** Display names. The registry keys are lowercase ids; the card shows the name. */
const DISPLAY: Record<string, string> = {
  worldbank: "WORLD BANK",
  comtrade: "UN COMTRADE",
  gdelt: "GDELT",
  ecb: "ECB",
};

/**
 * Sources a reader would reasonably expect a platform of this kind to have, and
 * which are genuinely not connected. Listed with the reason, so an empty panel
 * elsewhere is predictable rather than mysterious.
 */
const NOT_CONNECTED: { id: string; title: string; why: string }[] = [
  {
    id: "imf",
    title: "IMF",
    why: "The IMF's open-data edge rejects requests that do not carry a contact URL, and we will not send a domain we do not control. Balance-of-payments and fiscal positions are therefore not measured, and no figure on this site is drawn from them.",
  },
  {
    id: "prices",
    title: "Equity and commodity prices",
    why: "No licensed price feed is connected. The ECB publishes official euro reference rates and the euro area yield curve instead; those are central-bank reference rates, not market quotes.",
  },
  {
    id: "filings",
    title: "Company filings",
    why: "No structured filing feed is connected, so no company-level claim is made anywhere on the site.",
  },
  {
    id: "corridors",
    title: "Bilateral trade corridors",
    why: "UN Comtrade's public preview tier reports reporter totals, not a full corridor matrix. Only totals are shown.",
  },
  {
    id: "energy",
    title: "EIA, IEA and OPEC energy statistics",
    why: "Each publishes under its own access terms — a key, a licence or a document format this build cannot consume without one. Energy figures on this site are model output from the corpus, never a reported barrel price.",
  },
  {
    id: "search",
    title: "Google Trends search interest",
    why: "There is no officially published Trends API to read from. It is an interest signal rather than a statistic in any case, so it is deliberately absent rather than approximated from media coverage.",
  },
  {
    id: "policy",
    title: "Policy lifecycle registry",
    why: "Policy activity is surfaced through the event corpus rather than a dated legislative tracker.",
  },
];

/** The four labels, defined once so every surface quotes the same wording. */
const KINDS = [
  {
    status: "observed" as const,
    tone: "var(--exec-emerald)",
    body: "Reported by a named public source with its observation period. Failed refreshes retain the last valid reading and its original retrieval date.",
  },
  {
    status: "model" as const,
    tone: "var(--exec-cyan)",
    body: "Computed by GlobalMatrix from observed inputs using a published formula. Deterministic and re-derivable, but it is our arithmetic, not a measurement.",
  },
  {
    status: "scenario" as const,
    tone: "var(--exec-amber)",
    body: "A synthetic, internally-consistent scenario set. Nothing in it is a claim about the world, and it is labelled wherever it appears.",
  },
  {
    status: "unavailable" as const,
    tone: "var(--exec-crimson)",
    body: "No verified reading exists for this field right now. The gap is shown rather than filled with an estimate, a carry-forward, or an interpolation.",
  },
];

/** One row of `observations.sourceHealth`. */
type Health = {
  sourceId: string;
  ok: boolean;
  status: string;
  referencePeriods?: string[];
  /** Timestamp of the most recent attempt, successful or not. */
  retrievedAt: number;
  asOf: string;
  lastSuccessAt: number;
  lastAttemptAt: number;
  publishedAt?: number;
  nextAttemptAt: number;
  consecutiveFailures: number;
  readingCount: number;
  cadence: string;
  problem?: string;
};

/**
 * Ask every connected source for a run, once.
 *
 * Each request goes through the same governor the cron schedule uses, so a
 * healthy source is re-asked and a struggling one politely refuses. The count
 * of refusals is reported rather than swallowed: a button that appears to do
 * nothing is indistinguishable from a broken button.
 */
function RefreshAllButton() {
  const [asked, setAsked] = useState<{ refused: number; failed: number; total: number } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const convex = useConvex();
  const queryClient = useQueryClient();

  const onClick = async () => {
    setBusy(true);
    // Four explicit calls rather than a loop over the registry: these are
    // four different functions with four different argument shapes, and
    // reaching them through a map would hide that behind a lookup table.
    const results = await Promise.all(
      [
        convex.action(api.sources.refreshMacro, { force: true }),
        convex.action(api.sources.refreshTrade, { force: true }),
        convex.action(api.sources.refreshAttention, { force: true }),
        convex.action(api.sources.refreshEcb, { force: true }),
      ].map((p) => p.catch(() => undefined)),
    );
    setBusy(false);
    void queryClient.invalidateQueries({
      predicate: (q) => String(q.queryKey[0] ?? "").startsWith("observations."),
    });
    setAsked({
      refused: results.filter((r) => r?.skipped !== undefined).length,
      failed: results.filter((r) => !r || (typeof r.failed === "number" && r.failed > 0)).length,
      total: results.length,
    });
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        type="button"
        onClick={() => void onClick()}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--exec-hairline-strong)] px-3.5 py-2 text-[13px] font-medium text-[var(--exec-ink)] transition-colors hover:border-[var(--exec-cyan)] disabled:opacity-50"
      >
        <RefreshCw className={busy ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
        Re-fetch from all connected sources
      </Button>
      {asked ? (
        <span className="exec-label text-[var(--exec-ink-dim)]">
          {asked.failed
            ? `${asked.failed} FAILED OR PARTIAL · STORED READINGS RETAINED`
            : asked.refused === 0
              ? `${asked.total} SOURCES ASKED`
              : `${asked.total - asked.refused} ASKED · ${asked.refused} HELD BY THEIR OWN SCHEDULE`}
        </span>
      ) : null}
    </div>
  );
}

export default function DataSources() {
  const query = useQueryState(api.observations.sourceHealth);
  const health = query.data;

  return (
    <PageFrame
      layout="register"
      eyebrow="Sources"
      title="Data sources"
      lede="Every connector, the period its data describes, when we pulled it, and what it cannot prove."
    >
      <div className="lg:col-span-12">
        <WebsiteClock />
      </div>
      {/* --------------------------------------------------- MONITORING BOARD -- */}
      <div className="lg:col-span-12">
        <div className="gm-source-register grid grid-cols-1 gap-0">
          {query.error && health === undefined ? (
            <div role="alert" className="border-t border-border py-6">
              <p className="text-sm text-muted-foreground">
                Source status could not be loaded. Your existing readings have not been changed.
              </p>
              <Button variant="outline" className="mt-4" onClick={() => void query.refetch()}>
                Retry <RefreshCw aria-hidden />
              </Button>
            </div>
          ) : health === undefined ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-lg" />
            ))
          ) : (
            SOURCE_LIST.map((source, i) => (
              <SourceCard
                key={source.id}
                name={DISPLAY[source.id] ?? source.label}
                source={source}
                row={health.find((h) => h.sourceId === source.id)}
                index={i}
              />
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-12">
        <SourcedHeadlines />
      </div>

      {/* The four labels, before anything the reader has to interpret. */}
      <div className="lg:col-span-12">
        <div className="card flex min-w-0 flex-col">
          <SectionTitle meta="four kinds of number">How to read a figure</SectionTitle>
          <ul className="grid grid-cols-1 divide-y divide-[var(--exec-hairline)] md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4">
            {KINDS.map((row) => (
              <li key={row.status} className="flex flex-col gap-2 p-4">
                <span
                  className="flex items-center gap-2 text-[14px] font-semibold"
                  style={{ color: row.tone }}
                >
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: row.tone }}
                    aria-hidden
                  />
                  {KINDS_LABEL[row.status]}
                </span>
                <p className="text-[13px] leading-relaxed text-[var(--exec-ink-dim)]">{row.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ------------------------------------------------------- NOT CONNECTED -- */}
      <div className="lg:col-span-12">
        <div className="card flex min-w-0 flex-col">
          <SectionTitle meta="stated rather than hidden">Not connected</SectionTitle>
          <ul className="grid grid-cols-1 divide-y divide-[var(--exec-hairline)] md:grid-cols-2 md:divide-x md:divide-y-0">
            {NOT_CONNECTED.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 p-4">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2 shrink-0 rounded-full bg-[var(--exec-crimson)]"
                    aria-hidden
                  />
                  <span className="text-[14px] font-semibold text-[var(--exec-ink)]">
                    {row.title}
                  </span>
                  <span
                    className="chip ml-auto shrink-0 text-[var(--exec-crimson)]"
                    title="No connector exists for this source in this build"
                  >
                    UNAVAILABLE
                  </span>
                </span>
                <p className="text-[13px] leading-relaxed text-[var(--exec-ink-dim)]">{row.why}</p>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--exec-hairline)] px-4 py-3">
            <RefreshAllButton />
            <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-[var(--exec-ink-dim)]">
              Website entry checks for due updates; scheduled checks provide a fallback. Check
              intervals are not publication frequencies. Annual statistics remain historical; failed
              providers keep their last valid readings and are retried with backoff.
            </p>
          </div>
        </div>
      </div>
    </PageFrame>
  );
}

/* ------------------------------------------------------------------ parts -- */

const KINDS_LABEL: Record<string, string> = {
  observed: "OBSERVED",
  model: "MODEL OUTPUT",
  scenario: "SCENARIO",
  unavailable: "DATA UNAVAILABLE",
};

/**
 * One connector, as a monitoring card.
 *
 * The status is one of five words a reader can act on — verified, delayed,
 * historical, unavailable, never contacted — derived from what the connector
 * actually last returned. The connector's own error string is deliberately never
 * printed: it is a transport message written for a machine, and on this page it
 * would read as the platform having failed rather than one feed being
 * rate-limited.
 */
function SourceCard({
  name,
  source,
  row,
  index,
}: {
  name: string;
  source: (typeof SOURCE_LIST)[number];
  row: Health | undefined;
  index: number;
}) {
  const control = useSourceControl(source.id);
  const neverContacted = row === undefined || row.retrievedAt === 0;
  // A source is only unavailable when it has *never* produced a reading. A
  // connector that is being throttled right now but succeeded yesterday still
  // has a real observation, and hiding it would throw away the last verified
  // data the product has on a feed that is only temporarily unreachable.
  const hasReading = !neverContacted && row.lastSuccessAt > 0 && row.asOf !== "";
  const throttled = hasReading && !row.ok;
  const periods = row?.referencePeriods ?? [];
  const periodRange =
    periods.length > 1
      ? `${formatAsOf(periods[0] ?? "")} – ${formatAsOf(periods[periods.length - 1] ?? "")}`
      : formatAsOf(periods[0] ?? row?.asOf ?? "");

  const status: Freshness = hasReading
    ? row.status === "stale"
      ? "delayed"
      : freshnessOf(row.lastSuccessAt, source.id)
    : "unavailable";

  const word = neverContacted
    ? "NEVER CONTACTED"
    : control.refreshing
      ? "REFRESHING"
      : !hasReading
        ? "UNAVAILABLE"
        : status === "live"
          ? "VERIFIED"
          : status === "recent"
            ? "VERIFIED"
            : status === "delayed"
              ? "DELAYED"
              : status === "historical"
                ? "HISTORICAL"
                : "UNAVAILABLE";

  const tone =
    word === "VERIFIED"
      ? "var(--exec-emerald)"
      : word === "DELAYED"
        ? "var(--exec-amber)"
        : word === "HISTORICAL"
          ? "var(--exec-ink-dim)"
          : "var(--exec-crimson)";

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.2) }}
      className="gm-source-entry grid min-w-0 gap-5 border-t border-border py-7 md:grid-cols-2"
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <h2 className="min-w-0 flex-1 text-[15px] font-semibold tracking-[0.04em] text-[var(--exec-ink)]">
          {name}
        </h2>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold tracking-[0.08em]"
          style={{ color: tone }}
          title={STATUS_HELP[word]}
        >
          <span
            className={`size-2 shrink-0 rounded-full ${status === "live" ? "live-dot" : ""}`}
            style={{ background: tone }}
            aria-hidden
          />
          {word}
        </span>
      </div>

      {/* SOURCE → RETRIEVED → OBSERVATION, the two timestamps kept apart.
          A source can be fetched at 14:20 and describe 2026-07-13; collapsing
          those into one number would make a lagging feed look current. */}
      {/* The live line: source, real last-verified time, health, cadence, and
          this source's own refresh and pause controls. */}
      <LiveSignal
        sourceId={source.id}
        lastVerifiedAt={row?.lastSuccessAt ?? 0}
        lastAttemptAt={row?.lastAttemptAt ?? 0}
        publishedAt={row?.publishedAt}
        problem={control.problem ?? row?.problem}
        nextAttemptAt={control.nextAttemptAt ?? row?.nextAttemptAt}
        cadence={row?.cadence ?? source.dataType}
        refreshing={control.refreshing}
        paused={control.paused}
        onRefresh={() => void control.refresh()}
        onTogglePause={() => control.setPaused(!control.paused)}
        skipped={control.skipped}
        retryInMs={control.retryInMs}
        className="rounded-sm border border-[var(--exec-hairline)] px-2.5 py-2"
      />

      <dl className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Refresh freshness</dt>
          <dd className="text-right text-xs text-muted-foreground">
            {!hasReading
              ? "No valid dataset"
              : row.status === "stale" ||
                  Date.now() - row.lastSuccessAt >= (POLL[source.id]?.minIntervalMs ?? Infinity)
                ? "Due for a check · cached data"
                : "Within check interval"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Verified datasets</dt>
          <dd className="exec-num text-sm">{row?.readingCount ?? 0}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Observation period</dt>
          <dd className="exec-num min-w-0 break-words text-right text-[13px] text-[var(--exec-ink)]">
            {hasReading
              ? (source.id === "gdelt" ? "News indexed " : "Reference period ") +
                (periodRange || "Date unavailable")
              : "—"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Last verified fetch</dt>
          <dd
            title={hasReading ? retrievalStamp(row.lastSuccessAt) : undefined}
            className="exec-num min-w-0 break-words text-right text-[13px] text-[var(--exec-ink)]"
          >
            {hasReading ? localSourceTime(row.lastSuccessAt) : "No successful fetch"}
          </dd>
        </div>
        {/* Attempted and verified are deliberately two rows. A source that was
            attempted at 16:10 and last verified at 09:00 is a different
            situation from one that has never been reachable, and one timestamp
            cannot express both. */}
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Last attempt</dt>
          <dd
            title={row?.lastAttemptAt ? retrievalStamp(row.lastAttemptAt) : undefined}
            className="exec-num min-w-0 break-words text-right text-[13px] text-[var(--exec-ink-dim)]"
          >
            {row && row.lastAttemptAt > 0
              ? localSourceTime(row.lastAttemptAt)
              : "Not yet attempted"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Next eligible check</dt>
          <dd className="text-right text-xs text-muted-foreground">
            {(control.nextAttemptAt ?? row?.nextAttemptAt)
              ? localSourceTime(control.nextAttemptAt ?? row?.nextAttemptAt ?? 0)
              : "Determined by server governor on request"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Data type</dt>
          <dd className="min-w-0 truncate text-right text-[12px] text-[var(--exec-ink-dim)]">
            {source.dataType}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="exec-label shrink-0">Provenance</dt>
          <dd className="min-w-0 truncate text-right text-[12px] text-[var(--exec-ink-dim)]">
            {PROVENANCE[source.id] ?? "Official statistical publisher"}
          </dd>
        </div>
      </dl>

      {/* The one thing a reader needs that the fields above do not carry: is
          what is on screen the newest thing we have, or the newest thing we
          have *from the last time the connector answered*. */}
      {throttled ? (
        <p className="border border-[color-mix(in_srgb,var(--exec-amber)_35%,transparent)] bg-[color-mix(in_srgb,var(--exec-amber)_8%,transparent)] px-3 py-2 text-[12px] leading-relaxed text-[var(--exec-ink)]">
          <span className="font-semibold text-[var(--exec-amber)]">DELAYED</span> — the latest fetch
          attempt did not return a reading. The figures shown are the last verified ones from{" "}
          {formatAsOf(row.asOf) || "an earlier run"} and are kept rather than discarded.
        </p>
      ) : (
        <p className="text-[13px] leading-relaxed text-[var(--exec-ink-dim)]">
          {hasReading
            ? `Fetched ${timestamp(row.lastSuccessAt)} from ${source.publisher}.`
            : word === "NEVER CONTACTED"
              ? "The connector has not been called yet. It reports here as soon as it is."
              : "The connector is not returning a usable reading. The last attempt is recorded on the server."}
        </p>
      )}

      <p className="mt-auto border-t border-[var(--exec-hairline)] pt-3 text-[12px] leading-relaxed text-[var(--exec-ink-dim)]">
        <span className="text-[var(--exec-ink-dim)]">Limits —</span> {source.limits}
      </p>

      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-[13px] text-[var(--exec-cyan)] transition-opacity hover:opacity-80"
      >
        {source.publisher}
        <ExternalLink className="size-3.5 shrink-0" aria-hidden />
      </a>
    </motion.article>
  );
}

/**
 * How far a figure can be trusted once it has been retrieved.
 *
 * One line per source, because "RELIABILITY" without a reason is a vibe. The
 * distinction that matters to a reader is the one between a statistical agency
 * that publishes its own national accounts and a media index that measures how
 * much writing there was.
 */
const PROVENANCE: Record<string, string> = {
  worldbank: "High — official national accounts",
  comtrade: "High — official reporter submissions",
  gdelt: "Medium — derived media index, not events",
  ecb: "High — central bank reference fixing",
};

/** One line of plain language per status word, on the card's tooltip. */
const STATUS_HELP: Record<string, string> = {
  VERIFIED:
    "Reporting inside its own refresh window. The reading shown is the last one it returned.",
  DELAYED:
    "Reporting, but the last successful fetch is older than its refresh window, or the most recent attempt failed. The reading may be out of date.",
  HISTORICAL:
    "Last reporting long enough ago that it is a historical record rather than a current one.",
  UNAVAILABLE:
    "No usable reading has ever been stored. The figure is withheld rather than estimated.",
  "NEVER CONTACTED": "This connector has not been called yet.",
};
