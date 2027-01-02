# GlobalMatrix — Implementation Tracker

Statuses: `NOT STARTED` · `IN PROGRESS` · `BLOCKED` · `IMPLEMENTED` · `VERIFIED`

Rules:

- `IMPLEMENTED` means code exists and local checks ran. It is not `VERIFIED`.
- `VERIFIED` requires evidence for every acceptance criterion, including any criterion that
  depends on an external system (GitHub Actions, the published site, a provider).
- Every entry records what was actually executed. Checks that were not run are listed as such.
- Deployment status is recorded separately; committing is not publishing.

Last updated: 2027-01-02 (UTC).

---

## Task 6 — Repair CI and establish a verified implementation process

**Status: IMPLEMENTED** (not VERIFIED — no GitHub Actions run has been observed after this change)

**Original requirement.** CI fails at ESLint with 594 Prettier errors and 24 warnings; tests,
build and audit are skipped. Reproduce, fix without weakening rules or CI, verify all six stages,
create this tracker.

| #   | Acceptance criterion                        | Result                                                                 |
| --- | ------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | `bun install --frozen-lockfile` passes      | Pass (exit 0)                                                          |
| 2   | `bunx tsc --noEmit` passes                  | Pass (exit 0)                                                          |
| 3   | `bunx eslint .` passes                      | Pass (exit 0) — 0 errors, 23 warnings. Before: 594 errors, 24 warnings |
| 4   | `bunx vitest run` passes                    | Pass — 109 tests in 20 files                                           |
| 5   | `bun run build` passes                      | Pass (exit 0)                                                          |
| 6   | `bun audit --audit-level=critical` passes   | Pass (exit 0). Before: failed, 1 critical advisory in `vite@8.1.5`     |
| 7   | No ESLint rule disabled, no CI step removed | Met — `.github/workflows/ci.yml` unchanged; no rule changed            |
| 8   | Tracker created                             | Met — this file                                                        |
| 9   | A new GitHub Actions run succeeds           | **Not observed.** Cannot be read from the Lovable workspace            |

**Root cause.** All 594 errors were `prettier/prettier` findings in two files that the hosting
platform rewrites whenever the backend changes: `src/integrations/supabase/types.ts` (558) and
`src/integrations/supabase/previewAuthStorage.ts` (36). An earlier formatting pass (`fefe66f`)
was overwritten by the next regeneration, which is why the failure kept returning.

**Fix.**

- `eslint.config.js`, `.prettierignore`: the two platform-generated files and the generated
  `src/routeTree.gen.ts` are excluded from linting/formatting, alongside the existing build-output
  ignores. All rules still apply to every hand-written file. This is a scope decision that
  should be reviewed: the alternative (reformatting generated files) is undone on regeneration.
- `src/components/viz/SignalMatrix.tsx`: `rows` memoised — resolves the one
  `react-hooks/exhaustive-deps` warning (a real re-computation on every render). No logic change.
- `package.json`, `bun.lock`: `vite` 8.1.5 → 8.1.7, the first release that fixes
  GHSA-p4f5-76q4-ffq7 (dev-server advisory). Found only because the audit step could finally run.

**Remaining warnings (23).** All `react-refresh/only-export-components`: a file exports a
component together with helpers/constants. Development-time hot-reload hint only; no effect on the
production build. 7 are in stock `src/components/ui` files. Left unchanged because fixing them
means moving exports between files, which is outside a formatting/CI task.

**Clean-copy reproduction.** After the commit, the saved code was exported to an empty folder and
all six commands were run there with a clean environment: install 0, tsc 0, eslint 0 (0 errors, 23
warnings), vitest 109/109, build 0, audit 0. This is the closest local equivalent of a GitHub run;
it does not replace one (GitHub may use a different Bun version).

**Same risk elsewhere (not changed).** Five more platform-written files in
`src/integrations/supabase/` (`client.ts`, `client.server.ts`, `auth-middleware.ts`,
`auth-attacher.ts`, `cron-auth.ts`) currently pass lint and stay linted. If the platform rewrites
one with different formatting, the same failure can return; the decision to exclude them is left
to the owner.

**Remaining issues.** Dependency audit gate is `critical` only; 30 lower-severity advisories exist
below that gate (including the previously reported high-severity `zod` one).

**External dependencies.** Access to the GitHub Actions page of the linked repository to confirm
criterion 9.

**Deployment status.** Committed. Not published.

---

## Earlier tasks

Statuses below are carried from the reports written at the time; none were re-tested in Task 6
beyond the six pipeline stages above.

| Task | Requirement (short)                    | Status      | Evidence on record                                                | Remaining / external                                                                       |
| ---- | -------------------------------------- | ----------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1    | Complete application audit (read-only) | IMPLEMENTED | Audit report delivered in chat; database state queried            | Tests, build, phone/accessibility and full button sweep were not re-run in that audit      |
| 2    | Startup strategy                       | IMPLEMENTED | `docs/STARTUP_STRATEGY.md`                                        | Market and competitor assumptions unvalidated; needs customer interviews                   |
| 3    | Premium niche homepage                 | IMPLEMENTED | `docs/PREMIUM-HOMEPAGE.md`; browser checks at 1280/951/390 px     | No full accessibility or performance audit; not published                                  |
| 4    | Cinematic creative direction           | IMPLEMENTED | `docs/CREATIVE-DIRECTION.md`; browser checks incl. reduced motion | No full accessibility or performance audit; not published                                  |
| 5    | Production-grade data freshness        | IMPLEMENTED | `docs/TASK-5-DATA-FRESHNESS.md`; 109 tests; browser checks        | Scheduled callbacks unverified after publication; GDELT and ECB provider failures observed |
| 6    | CI repair and tracker                  | IMPLEMENTED | This file                                                         | GitHub Actions run not observed                                                            |

## Open blockers across tasks

| Item                                             | Status      | Needs                                                           |
| ------------------------------------------------ | ----------- | --------------------------------------------------------------- |
| Private key exposed in old GitHub history        | BLOCKED     | Owner must replace the key with the issuing service             |
| Admin account                                    | BLOCKED     | Owner must sign up and confirm `globalmatrix.support@gmail.com` |
| Real payments (UPI)                              | BLOCKED     | Real QR / payment provider details; demo mode until then        |
| Order, alert and deletion emails                 | NOT STARTED | Email sending domain                                            |
| Privacy / Terms business details                 | BLOCKED     | Legal entity name, address, contact                             |
| Content Security Policy                          | NOT STARTED | —                                                               |
| Live event ingestion (beyond 12 scenario events) | NOT STARTED | —                                                               |
| Error tracking / monitoring                      | NOT STARTED | Monitoring account                                              |
