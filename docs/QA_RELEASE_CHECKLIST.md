# GlobalMatrix — QA Release Checklist

Run every item on the exact commit being released. Record the result and date; do not copy an
earlier result forward. "Last result" below is from 2027-01-02 (UTC), Task 6 repair pass.

## 1. Pipeline (must all exit 0)

| #   | Command                                           | Last result                              |
| --- | ------------------------------------------------- | ---------------------------------------- |
| 1   | `bun install --frozen-lockfile`                   | Pass                                     |
| 2   | `bunx tsc --noEmit`                               | Pass                                     |
| 3   | `bunx eslint .`                                   | Pass — 0 errors, 23 warnings             |
| 4   | `bunx prettier --check .`                         | Pass                                     |
| 5   | `bunx vitest run`                                 | Pass — 109 tests, 20 files               |
| 6   | `bun run build`                                   | Pass                                     |
| 7   | `bun audit --audit-level=critical`                | Pass                                     |
| 8   | Production dependency scan (all severities)       | Pass — 0 known vulnerabilities           |
| 9   | GitHub Actions run on the release commit is green | **Not observed** — check the Actions tab |

## 2. Pages (desktop 1280, tablet 951, phone 390)

Each page must load with one main heading, no browser errors, no failed requests and no sideways
scrolling.

| Area       | Pages                                                                                                                               | Last result                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Public     | `/`, `/about`, `/contact`, `/methodology`, `/pricing`, `/privacy`, `/terms`, `/research` + 3 articles, `/auth`, `/login`, `/signup` | Pass at all three widths                        |
| Workspace  | `/app` and 24 section pages, 19 country pages, 10 industry pages                                                                    | Pass at all three widths (after E06, E08 fixes) |
| Not found  | `/research/nope`, `/app/country/XX`, `/app/checkout/nope`                                                                           | Pass — each shows a not-found state             |
| Signed out | `/app/my-business`, `/app/billing`, `/app/assess`, `/app/watchlist`, `/app/analyst`, `/app/checkout/analyst`                        | Pass — sign-in prompt, no private data          |
| Admin      | `/admin` as a non-administrator                                                                                                     | Pass — "Not authorized"                         |

## 3. Journeys

| Journey                                                                   | Last result                       |
| ------------------------------------------------------------------------- | --------------------------------- |
| Contact form rejects empty name, invalid email, short message             | Pass                              |
| Paid plan button opens the "not available yet" dialog; no payment taken   | Pass                              |
| Events channel filter shows only matching events                          | Pass                              |
| Five primary navigation destinations open the right page                  | Pass                              |
| My Business restores the saved profile; duplicate dependency is not added | Pass                              |
| Knowledge graph renders                                                   | Pass                              |
| Contact form submission stored                                            | Not run this pass                 |
| Sign-up, sign-in with password, password change, account deletion         | Not run this pass                 |
| Admin console after authenticator code                                    | Not run — no administrator exists |

## 4. Data and security

| Check                                                                                                                                             | Last result                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Signed-out request returns no rows from orders, subscriptions, business profiles, roles, audit logs, inquiries, briefs, watchlist, payment events | Pass                                                           |
| Signed-out request cannot grant itself a role                                                                                                     | Pass — rejected by access policy                               |
| Scheduled refresh endpoint rejects unsigned callers                                                                                               | Pass — 401                                                     |
| Health endpoint                                                                                                                                   | Pass — 200, database ok                                        |
| Platform security scan                                                                                                                            | Pass — no issues                                               |
| Database advisor                                                                                                                                  | 5 warnings, 2 notes — assessed in `KNOWN_ISSUES.md` (K10, K11) |
| GDP growth uses series `NY.GDP.MKTP.KD.ZG` in percent                                                                                             | Pass — covered by unit tests                                   |
| Scenario data labelled as modelled, not reported                                                                                                  | Pass on pages opened; no new audit of every label              |

## 5. Before publishing

- [ ] Section 1 item 9 is green.
- [ ] No open Critical item in `KNOWN_ISSUES.md` (K01 is open).
- [ ] Published site re-checked after publishing (home, sign-in, one workspace page, source health).
