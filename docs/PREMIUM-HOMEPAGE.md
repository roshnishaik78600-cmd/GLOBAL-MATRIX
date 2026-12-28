# Premium niche homepage

## Delivered

Adapted the eight supplied Lambda source sections and screenshots as composition references: precise ruled navigation, large editorial type, split content bands, selectable capability rows, evidence-first composition, business use cases, a contrasting conversion band and professional footer. No Lambda branding, content, fonts, images, unrelated AI components or global styles were imported.

The homepage now centres the customer's business dependencies. It reuses the real shared WorldMap, EventPreview, seven-stage walkthrough, complete nine-stage ChainExplorer, existing source-health query and shared PricingTeaser. Scenario scores remain modelled; supplier fields remain customer-declared and unverified. No fictitious suppliers, relationships, scores, statistics or testimonials were added.

Removed repeated source displays, decorative capability previews and unrelated empty-page discovery from the homepage only. All existing routes and analytical functionality remain available. Source timing now says last successful refresh rather than incorrectly describing that timestamp as each observation's retrieval time. Source errors remain visible.

## Exact changed files

- `src/pages/Landing.tsx`: rebuilt homepage composition; isolated map failure/retry, local map selection, business-oriented navigation and source provenance.
- `src/components/landing/PremiumBusinessStory.tsx`: new selectable dependency explanation and business-use-case sections; diagrams explicitly represent declared profile structure, not measured relationships.
- `src/components/landing/ReferenceStory.tsx`: updated public navigation, tablet/mobile menu semantics and footer styling hook; existing walkthrough preserved.
- `src/components/viz/WorldMap.tsx`: overlapping event markers now select their host node instead of intercepting selection without action; geometry and calculations unchanged.
- `src/routes/index.tsx`: updated homepage title, description and Open Graph copy; existing canonical and structured data retained.
- `src/styles.css`: new semantic editorial tokens and homepage-scoped typography, width, responsive composition, reduced-motion treatment and shared public-footer rules; prior analytical styles preserved.
- `roadmap.md`: completion and verification record.
- `docs/PREMIUM-HOMEPAGE.md`: this report.

## Verification

- Existing suite: 90 tests passed across 17 test files.
- Production build succeeded.
- Platform typecheck: latest entry reported build OK.
- Changed TypeScript files: ESLint zero errors; two existing Fast Refresh warnings in ReferenceStory and WorldMap.
- Browser: 1280×1800, 951×1000 and 390×1000; no document overflow or page errors. All four dependency controls, map selection and country-profile navigation, business navigation and mobile menus passed.
- Browser: scenario selection, evidence stage and both subscription availability dialogs passed.
- Browser: clicked all 22 unique visible homepage route destinations, confirmed resulting URL and visible heading. Conditional sector/supplier/route dependency links exercised as controls and reused existing destinations; no account writes or payments attempted.

## Limitations

Not published during this task. Source errors depend on actual publisher responses; the displayed GDELT warning is retained rather than disguised. Existing payments remain unavailable/demo-only. No new supplier verification, business risk model or integrations were added. A full accessibility or Lighthouse performance audit was not run. Lambda fidelity is intentionally adapted, not a brand/content clone, per the GlobalMatrix brief.
