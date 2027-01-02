# Business-focused navigation

## Primary destinations

| Destination                | Route            | Existing experience reused                                                                                                    |
| -------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Intelligence Overview      | `/app`           | `Overview`; existing map, scenario metrics and source context retained; primary action opens the business profile             |
| Exposure Intelligence      | `/app/assess`    | Existing assessment, saved `business_profiles`, dependency matching, unique-event grouping and calculation detail dialog      |
| Risk Monitoring            | `/app/events`    | `Detection`; existing event filters, watchlist filter, event map and inspection                                               |
| Scenario & Impact Analysis | `/app/scenarios` | `Scenarios`; existing scenario builder and engine outputs                                                                     |
| My Business                | `/app/business`  | New lightweight directory linking existing assessment and `/app/billing`; no duplicated profile, billing or entitlement logic |

## Existing routes moved into contextual navigation (URLs unchanged)

- Overview: `/app/data`, `/methodology`.
- Exposure: `/app/countries`, `/app/industries`, `/app/supply`, `/app/trade`, `/app/markets`, `/app/world`.
- Monitoring: `/app/watchlist`, `/app/risk`; `/app/event/$eventId` remains under monitoring.
- Analysis: `/app/chain`, `/app/graph`, `/app/analyst`, `/app/report/sample`; event reports remain under analysis.
- Business: `/app/billing`, `/pricing`, and existing checkout routes.
- Country and industry detail URLs remain under Exposure Intelligence.
- `/app/companies`, `/app/policy`, `/app/analogues` retain their existing files and URLs but are removed from menu and search discovery because they are unavailable placeholders. No data or working pages were deleted.

## Components modified or added

Modified:

- `src/components/viz/navigation.ts`: one five-destination inventory, contextual route ownership and active section resolution.
- `src/components/viz/IntelligenceRail.tsx`: five primary links only; expandable desktop spine.
- `src/components/viz/Shell.tsx`: remove competing top-navigation list, same five mobile destinations, contextual section navigation, workspace menu; mount inspectors only for an actual selection.
- `src/components/viz/NavRail.tsx`: five workspace destinations with collapsible related views, no unavailable placeholders.
- `src/components/intel/CommandPalette.tsx`: use shared navigation inventory, remove unavailable fake screen suggestions; read search data only when search is open.
- `src/pages/Overview.tsx`, `src/pages/Detection.tsx`, `src/pages/Scenarios.tsx`: destination names and focused framing, existing analytical functionality retained.
- `src/routes/app/assess.tsx`: connected dependency → scenario exposure → investigation → consequences navigation, contextual country/sector links, reported source context; existing save/calculation code retained.
- `src/routes/app/index.tsx`, `src/routes/app/events.tsx`, `src/routes/app/scenarios.tsx`: accurate page metadata.

Added:

- `src/components/viz/SectionNavigation.tsx`: section-scoped contextual links for every retained analytical page.
- `src/components/viz/BusinessSourceContext.tsx`: existing World Bank GDP and Comtrade observations matched only to explicitly declared economies, never company-specific or live claims.
- `src/routes/app/business.tsx`: account/profile directory.
- `src/components/viz/navigation.test.ts`: five-destination, deduplication, preservation and route-ownership checks.

Documentation: `AGENTS.md`, `roadmap.md`, this report. The route tree regenerated automatically for `/app/business`; it was not edited manually.

## Verification and limitations

- Desktop 1440px, laptop 951px, phone 390px: all five primary destinations navigated successfully, no browser page errors or document overflow.
- Signed-in test business profile: selected Semiconductors and India, saved, reloaded and confirmed India read back on all three sizes.
- Matching reported India GDP/trade context rendered; unavailable source reads remain explicit rather than replaced with scenario data.
- No new chatbot, market feed, paid subscription activation or company intelligence source added.
- No redundant analytical engine or dashboard created. Existing analytical pages remain contextual rather than removed.
- Existing scenario analysis is not automatically reparameterized to a business profile; the change connects its existing routes without inventing that integration.
