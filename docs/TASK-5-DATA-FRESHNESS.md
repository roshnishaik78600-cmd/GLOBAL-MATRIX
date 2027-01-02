# Task 5 — data freshness verification

Verified on 1 January 2027. The engine changes are saved in this repository; they are not published. This is not a production-readiness certification.

## Delivered

- Access, route-return, visible-tab restoration, browser focus/reconnect and suspension detection use the existing coordinator and atomic source claims. Browser events are coalesced; ordinary clock ticks do not request publishers.
- Stored observations remain visible immediately. Each source completes and invalidates its own cache queries independently, rather than waiting for every source or resetting unrelated analytical pages.
- Removed the competing panel bootstrap requests. Shared in-progress state prevents duplicate panel refresh requests in one browser; the existing database claim protects across browsers and schedules.
- Manual controls expose transport failures and governor refusal/eligibility times. Refresh-all distinguishes partial failures from successful asks.
- ECB automatic requests are gated against its business-day publication cycle, including DST, TARGET holidays and Easter closures. Existing hourly scheduled callbacks remain configured, but the coordinator avoids unnecessary publisher calls. Manual requests still obey their floor and backoff.
- Economic reference years advance with the calendar. Comtrade checks the newest completed year and then the preceding year when complete validated totals are unavailable; the fallback year is explicit and never invented.
- Trade responses must match the requested period, World partner and TOTAL commodity. GDP series/percentage mapping stays unchanged and is covered by existing tests. Duplicate World Bank rows, impossible/future dates, malformed payloads and synthetic headline provenance are rejected.
- World Bank reference periods are separate from its supplied dataset revision date. GDELT `seendate` is an indexing time, never a publisher publication timestamp, including legacy cached records.
- Source status preserves per-dataset failures even if a different dataset succeeds later. Stored-reading query and governor write failures no longer pass silently.
- Reused the existing sourced-headline panel in `/app/data`; deduplicated original publisher links, indexing dates and explicit non-event/non-severity language. The scenario corpus remains separate.
- Added a separate, second-by-second local website clock to the source register. Shared evidence timestamps use local time after hydration and carry UTC reference tooltips. Source cards show reference-period ranges and wrap timestamps on phones.
- No tables, migrations, RLS policies, customer records, payments or scoring models were changed.

## Database evidence

These are actual retained observation records queried after the browser tests. Times below are UTC on 1 January 2027 unless another date is stated. A successful dataset retrieval is not proof that every dataset from that source succeeded.

| Source      | Last verified dataset retrieval | Reference/index periods                                                     | Outcome this turn                                                                                                                                      |
| ----------- | ------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| World Bank  | 05:41:24.936                    | Annual histories, 2018–2025                                                 | GDP, inflation, trade/GDP and population stored newer readings. GDP growth timed out; its 00:10:23.715 reading was retained, not replaced.             |
| UN Comtrade | 05:41:27.894                    | 2025                                                                        | Manual refresh stored 9 reporter totals. 2026 complete totals were unavailable; fallback to 2025 was recorded explicitly.                              |
| GDELT       | Headlines 05:37:35.763          | Latest headline index time 05:30; attention caches include 26 December 2026 | Real headline records and publisher links verified. Attention refreshes were rate-limited; retained caches remain. No fresh attention success claimed. |
| ECB         | 05:20:18.408                    | FX 31 December 2026; yields 29 December 2026                                | Existing retained readings verified. No new successful ECB retrieval under the revised code was forced or claimed.                                     |

GDELT headline retrievals during this turn began before the indexing-time correction finished; new UI reads explicitly disregard their legacy `published_at` value. No historical rows were rewritten.

At the final lock inspection, World Bank was eligible again at 05:56:24.936, GDELT at 08:40:48.683, Comtrade at 17:41:27.894. ECB's stored cooldown was 08:20:18.408, but the additional business-day gate can defer an automatic request to the next publication check. These are inspected eligibility snapshots, not exact future execution promises.

## Cadence and publisher limitations

| Source     | Automatic policy                                                                                                              | Manual floor | Failure backoff                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------- |
| World Bank | 6-hour cooldown; existing schedule every 6 hours                                                                              | 1 hour       | 15 minutes doubling to 12 hours |
| Comtrade   | 12-hour cooldown; existing schedule every 12 hours                                                                            | 1 hour       | 30 minutes doubling to 24 hours |
| GDELT      | 20-minute eligibility; existing schedule every 30 minutes                                                                     | 10 minutes   | 10 minutes doubling to 3 hours  |
| ECB        | Business-day publication check after approximately 16:00 CET/CEST plus a buffer; existing hourly callback and 3-hour cooldown | 30 minutes   | 30 minutes doubling to 12 hours |

These are application ceilings, not guarantees about vendor quotas. HTTP 429 remains a failure and does not erase retained observations. The GDELT transport keeps its existing spacing/retries. No provider rate limits were bypassed. Annual sources remain historical regardless of retrieval freshness; freshness thresholds remain separate from check intervals.

ECB publication timing was checked against its official reference-rate page: https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html . Actual Comtrade response fields were inspected through its existing official preview endpoint. World Bank's direct API probe timed out; successful stored records and the failed GDP-growth run were checked separately.

All four existing managed HTTP schedules are active and target the existing authenticated callback. Unsigned callback access returned 401 in the browser test. Updated callback code returns a failed/partial result instead of an unconditional success. The updated published callback has not been exercised; publishing is still required.

## Checks executed

- Latest platform TypeScript check: **build OK** after the source edits. No `tsc` claim is made.
- `bun run test -- --maxWorkers=2`: **109/109 tests, 20 files passed**.
- Regression coverage: initial access, hidden/visible restoration, page-show/reconnect, suspended clock, listener cleanup, cooldown/manual floor refusal, simultaneous claim prevention, exponential capped backoff, provider/validation/storage failures, last-known-good retention, date validity, reference periods, per-dataset partial failures, source indexing versus publication timestamps, trade-partner validation, year fallback, synthetic-news rejection and current/stale/refreshing/unavailable states.
- `bun run build`: **passed** after the final source changes.
- Changed-file ESLint: **0 errors, 1 existing Fast Refresh warning**.
- Repository `bun run lint`: **failed: 594 Prettier errors, 24 warnings**. Errors are confined to platform-generated `src/integrations/supabase/types.ts` and `src/integrations/supabase/previewAuthStorage.ts`. These managed files were not hand-edited, excluded or exempted; CI rules were not weakened. `.oj-cache` was excluded as required for generated dev bundles, not application code.
- Playwright at 1280×1800 and 390×844, local timezone Asia/Kolkata: advancing separate clock, stored source cards, original headline publisher links/index dates, manual Comtrade refresh/refusal feedback, resume-event source requests, no horizontal overflow, no page exceptions and unsigned callback 401 passed.
- `git diff --check`: passed.

## Remaining limits

- World Bank GDP growth must recover on a permitted retry; last valid data stays visible. GDELT attention must recover within publisher limits; its current backoff is respected.
- Full repository lint remains blocked by formatting in platform-generated files. This task does not claim a green CI pipeline.
- Exact next eligibility is shown after a refresh response when supplied; the existing public summary does not expose private lock scheduling. Unknown timing is explicitly stated, not estimated as a real schedule.
- Publication times are not supplied by these retained per-observation feeds. GDELT indexing time and World Bank revision date are not substitutes.
- No new credentials are required by the four existing keyless connectors. No licensed market-price, vessel-position, port-congestion or satellite feeds were added.
- No full accessibility/performance audit, real-browser OS suspension, long-running published-job soak test or expanded source licensing review was completed. Suspension detection and visibility transitions are covered by regression tests, with resume requests also checked in the running browser.

## Exact changed files

- `eslint.config.js`
- `roadmap.md`
- `docs/TASK-5-DATA-FRESHNESS.md`
- `src/components/viz/EvidenceTime.tsx`
- `src/components/viz/Live.tsx`
- `src/components/viz/Provenance.tsx`
- `src/components/viz/VerifiedPanels.tsx`
- `src/components/viz/exec/MarketsEvidence.tsx`
- `src/components/viz/exec/system.tsx`
- `src/hooks/use-realtime-sync.ts`
- `src/hooks/use-verified-data.ts`
- `src/lib/backend/api.ts`
- `src/lib/backend/server.ts`
- `src/lib/ingestion-validation.ts`
- `src/lib/ingestion-validation.test.ts`
- `src/lib/source-refresh.test.ts`
- `src/lib/source-health.test.ts`
- `src/lib/source-lifecycle.ts`
- `src/lib/source-lifecycle.test.ts`
- `src/lib/source-time.ts`
- `src/lib/source-time.test.ts`
- `src/lib/sources-poll.ts`
- `src/lib/sources.ts`
- `src/pages/DataSources.tsx`
- `src/routes/api/public/jobs/refresh-sources.ts`
