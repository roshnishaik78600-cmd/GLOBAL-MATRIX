# Automatic verified-data freshness

## Implemented

Website entry now calls `refreshOnAccess`, which checks the existing stored observations and attempts on the server. Due sources go through `coordinateSourceRefresh`, the same coordinator used by manual actions and scheduled callbacks. Per-source database claims prevent concurrent provider runs, enforce cooldowns and backoff, and recover abandoned claims. The oldest retained dataset is considered for due checks, rather than allowing a newer sibling dataset to hide an older one.

Successful data is schema-checked before a service-only database function atomically replaces its cached dataset. Invalid data, provider failure or failed storage leaves the previous dataset intact and does not report a successful refresh. Reading identifiers, finite numbers, expected macro series/units, periods, source provenance and duplicate keys are checked. Comtrade no longer adds duplicate total rows or invents a missing import/export value as zero. World Bank checks the response indicator ID and rejects unfinished pagination. Empty numeric strings are not converted to zero.

Transient JSON transport failures receive one bounded retry; GDELT retains bounded throttling retries and spacing. Database locks, not server-memory flags, govern concurrent source refreshes. Run expiry budgets account for bounded retries.

After refresh actions, observation queries are invalidated. Mounted observation views also re-read the database cache every minute to pick up other visitors' or scheduled ingestion. This does not poll external providers every minute. Scenario calculations remain separate: no unrelated reported data is substituted into the synthetic scenario risk model.

## Connected sources and actual checks

- **World Bank:** official keyless annual macro series. Real refresh verified in this task: five datasets stored successfully at 2026-12-03 13:15:58 UTC, then read back in source register and Markets on desktop/phone. Annual values are historical reported observations, not live economic measurements.
- **ECB:** official keyless daily euro reference FX and euro-area yields. Existing successful datasets were present. Real refresh in this task failed with provider HTTP errors; all four old datasets retained their original timestamps. Concurrent request was rejected as in-flight. Do not call this a successful current refresh.
- **UN Comtrade:** public preview annual merchandise reporter totals; existing successful cache verified. Latest recorded attempt failed; no real successful new refresh was verified in this task. Preview remains abbreviated and does not establish bilateral routes.
- **GDELT:** implemented attention/headline integration and existing successful cache verified. Latest attempts failed and access test was rejected by cooldown. No successful new GDELT refresh verified in this task. Media attention is not proof of an event.
- Additional government, regulatory, sanctions, licensed prices and company feeds were **not** connected. They require selecting concrete authorized endpoints, checking terms and implementing source-specific validation; none are implied by this work.

Existing managed schedules preserved:

- GDELT every 30 minutes; access cooldown 20 minutes.
- ECB hourly at minute 20; successful-run cooldown 3 hours.
- World Bank every 6 hours at minute 10.
- Comtrade every 12 hours at minute 40.
  These are check schedules, not publishers' release frequencies. They still target the published site; the refactored callback becomes live only after publishing.

## Files changed

- `src/lib/backend/server.ts`: shared coordinator, access check, atomic writes, response validation, retry and connector corrections.
- `src/lib/ingestion-validation.ts`: new shared reading validation.
- `src/lib/ingestion-validation.test.ts`: invalid payload, units, period, provenance and duplicates tests.
- `src/lib/source-refresh.test.ts`: coordinator success, concurrent requests, stale access decision, retry, provider failure, invalid response and failed write tests.
- `src/lib/source-freshness.ts`, `src/lib/source-freshness.test.ts`: boundary and source deduplication.
- `src/lib/sources-poll.ts`: truthful check labels and safer maximum-run budgets.
- `src/hooks/use-verified-data.ts`: server-owned entry check and refresh read-back invalidation.
- `src/lib/backend/shim.ts`: minute-level cache re-read for observation queries only.
- `src/pages/DataSources.tsx`: freshness state, full UTC retrieval/attempt timestamps and corrected disclosures.
- `src/routes/api/public/jobs/refresh-sources.ts`: authenticated callback calls the shared helper rather than server-function RPC stubs; validates source input.
- `AGENTS.md`, `roadmap.md`: architecture rule/task result.
- `drizzle/migrations/0014_atomic_verified_observation_replace.sql`: transactional service-only replacement function.
- Generated database types, migration journal and snapshot updated by the migration tool.

## Tests and remaining limitations

88 tests passed; changed files passed lint; compilation reports build OK. Real World Bank success/read-back and real ECB failure/cache preservation/concurrent claim rejection were verified. Invalid payload, missing Comtrade values, transient retries and storage failure were tested with explicitly isolated test responses, not inserted into customer data. Desktop and 390px phone source register/Markets checks passed; transient source-status reads required retry during browser checks.

Not claimed: new real-time event detection, externally verified company relationships, source-driven recomputation of scenario scores, new provider connections or guaranteed provider uptime. Public diagnostics remain sanitized; raw logs and locks remain private. Partial provider successes retain older sibling datasets with their original per-reading dates, rather than discarding the cache.
