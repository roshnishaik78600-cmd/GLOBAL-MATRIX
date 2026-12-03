<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep all UI colors in semantic global tokens; legacy cyan token names map to the current action accent so existing visualizations stay consistent.
- Reserve AI brief quotas through the service-only atomic database function before generation; map an unlimited allowance to its zero sentinel while keeping per-user interval locking, so concurrent requests cannot bypass allowances or abuse protection.
- Keep the homepage map interactive and reuse the shared WorldMap rather than introducing a second geography renderer.
- Use one navigation inventory for five primary destinations on the expandable desktop spine and mobile bar; map existing analytical/detail routes to contextual section views and keep unavailable placeholder routes out of discovery without deleting them. Retain one shell scroll viewport so navigation does not obscure content.

- Reference storytelling lives in ReferenceStory; IntelligenceExperience owns the scroll-linked visual hero and selectable capability core because marketing interactions must stay separate from analytical data logic. The original nine-stage analysis and WorldMap remain available to preserve analytical workflows.

- Compose PageFrame with explicit workspace, report, directory, laboratory, register or notebook layouts; reports use a section index and full-width ordered bands rather than a uniform KPI grid.
- PageFrame accepts a route-scoped className for overrides; directory BodyGrid uses one full-width track for every rendered section, including custom components, to prevent one-cell collapse. Other analytical layouts require explicit custom-component spans.
- SupplyDependencyFlow renders declared chokepoint-to-industry dependencies separately from dashed shared-event economy coupling; never infer industry-to-economy routes from co-exposure.
- TradeDashboard keeps Comtrade merchandise totals separate from World Bank goods-and-services trade/GDP; WorldMap's opt-in reportedMetric mode uses a quantitative scale and ignores shared risk layers to avoid mislabelling observations.
- Render the shared public footer once in the root outside application/admin paths; factual public information pages share PublicInfo so identity, data and billing disclosures remain consistent.
- EventPreview reads the existing event-chain queries; the signature graph leads its page, with local keyboard-selectable nodes and relationship context derived from the same graph edges, so selecting a node does not obscure the network with a global drawer.
- Share PricingPlans and RiskBriefPanel between public pricing displays, reading billing constants and gating paid choices with an availability dialog, so presentation cannot imply a live subscription or diverge across pages.
- Public source status uses a sanitized database summary; raw runs/locks require MFA admin access, so provider diagnostics and scheduling are not publicly exposed.
- Reserve source refreshes atomically and public inquiries through service-only database claims; validate inquiry input on both sides and store interest without implying payment or email delivery.
- Route access, manual source actions and scheduled callbacks through one source coordinator; validate reading schemas before service-only atomic cache replacement, retaining failed datasets and original dates. Cache readers recheck stored observations without polling providers or feeding scenario scores with unrelated reported data.
- Bound legacy initial query reads to three seconds and expose terminal failures to retry boundaries; never substitute demonstration data for failed source reads.
- Use query-state reads for shared source-health indicators and source-register panels, so a connector failure does not replace unrelated application content with a global error screen.
- Markets composes explicit full-width analytical regions; validate GDP growth against the World Bank series ID and percentage units without fraction scaling, keep topic attention separate, and distinguish per-reading retrieval from source-wide successful refresh so the display cannot misrepresent evidence.
- My Business manages the existing account-owned business_profiles row through shared validated authenticated functions; preserve legacy assessment fields alongside additive dependency lists so existing calculations continue without a second profile or scoring model. BusinessSourceContext matches reported observations only to declared economies.
