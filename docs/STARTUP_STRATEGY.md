# GlobalMatrix — Startup Product Strategy

Status: strategy only. No code, schema, pricing or customer data changed. Statements about the product reflect the repository as of 4 Dec 2026. Market sizes and competitor details are deliberately omitted where they have not been verified; validate them through customer interviews.

## 1. Executive summary

GlobalMatrix should sell one outcome: **"Know, within minutes, which of _my_ suppliers, products and routes a world event threatens — and what to do about it, with the evidence shown."**

What already exists and is the foundation:

- Account-owned **My Business** profile (operating/sourcing countries, products, suppliers, manufacturing locations, routes/chokepoints) with validation and owner-only access.
- **Exposure Intelligence** (`/app/assess`) with an explainable, per-term exposure calculation and "Calculation unavailable" fallback.
- Propagation views: Supply Chains dependency flow, Impact chain, Knowledge Graph, nine-stage analysis.
- Verified reported data from World Bank, ECB and UN Comtrade with atomic, validated refreshes and provenance; GDELT is connected but currently failing.
- AI risk briefs with server-enforced quotas; demo-only orders/subscriptions; MFA admin console.

The biggest gap: event content is a 12-event **scenario corpus**, not live intelligence. The paid value only becomes real once live events are matched to a customer's declared dependencies. That is the 90-day priority.

## 2. Ideal customer profiles (initial)

Ordered by fit with what exists today:

1. **Indian import/export SMEs (₹10–500 cr revenue)** sourcing from or shipping via China, the Gulf, Red Sea / Suez routes — owners or heads of procurement with no risk team. Pain is acute, budgets fit ₹999–₹4,999/month, and founders can reach them directly.
2. **Freight forwarders and customs brokers** who need to warn many clients about route disruptions — one account, many profiles (future multi-profile need).
3. **Procurement / supply-chain managers at mid-size manufacturers** (electronics, pharma inputs, auto components, textiles) — Business plan buyers.
4. Later: consultancies and enterprise risk teams (Enterprise plan). Not the launch target.

## 3. Customer problems worth paying for

- "An event happened — does it affect _us_?" Answered today by manually reading news; slow and unreliable.
- Surprise delays and cost spikes on specific routes (Hormuz, Bab el-Mandeb, Suez, Taiwan Strait).
- Concentrated sourcing they have never quantified.
- Needing a defensible written brief for management, banks or customers.
- No time or staff to monitor many countries continuously.

## 4. Positioning

**For** import/export and manufacturing businesses **who** depend on a few countries and shipping routes, **GlobalMatrix is** a supply-chain exposure intelligence platform **that** maps world events onto your declared dependencies and explains the impact with sources. **Unlike** news services or general AI chat, every score shows its calculation and every claim is labelled verified, modelled or scenario.

## 5. Core vs secondary

Core (the reason to pay):

1. My Business dependency profile.
2. Event → dependency matching ("what affects me").
3. Explainable exposure score and propagation path.
4. Alerts when exposure changes.
5. Exportable risk brief with evidence and mitigation options.

Secondary (keep, but do not expand now): Countries, Industries, Trade, Markets, World map, Knowledge Graph, Research articles. They support investigation; they are not why customers buy.

Hold: Companies, Policy, Analogues placeholder pages — leave hidden until there is real data.

## 6. Differentiation

- **vs geopolitical news services:** news is generic; GlobalMatrix starts from the customer's own suppliers and routes.
- **vs generic AI tools:** AI answers lack stored provenance and consistent calculations; GlobalMatrix uses one deterministic exposure model, shows each term, and labels evidence status.
- **vs conventional supply-chain dashboards:** these track internal operations (orders, stock); GlobalMatrix covers external geopolitical and macro risk, at an SME price.
  Honesty is itself a differentiator: never present scenarios as live.

## 7. Monetization

Current prices (do not change without a decision): Free Explorer ₹0, Analyst ₹999/month, Business ₹4,999/month, Custom Supply-Chain Risk Brief ₹2,500 one-time.

Proposed limits and upgrade reasons:

| Plan                                                                                                                                                 | For                     | Key limits                                                                                             | Reason to upgrade                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Free Explorer                                                                                                                                        | Evaluation              | 1 profile, limited dependencies, 5 briefs/day, public data views, no alerts                            | Wants alerts on own dependencies       |
| Analyst (₹999)                                                                                                                                       | Individual/owner        | 1 full profile, email alerts, 50 briefs/day, watchlist, brief export                                   | Needs team access or more profiles     |
| Business (₹4,999)                                                                                                                                    | Procurement team        | Multiple profiles/sites, team seats, unlimited briefs, weekly exposure report, priority source refresh | Needs integrations, SSO, custom models |
| Enterprise (custom, proposed)                                                                                                                        | Large firms, forwarders | Many profiles, API/CSV import, SSO, analyst-reviewed briefs, SLA                                       | —                                      |
| The ₹2,500 brief stays a separate one-time product and is the best first-revenue offer: a founder-reviewed report needs no live payments automation. |

Prerequisite: real payment collection (UPI QR or a provider) — currently demo-only.

## 8. Retention workflows

- Weekly "your exposure changed" email report.
- Real-time alerts on events touching declared routes/countries.
- Watchlist and notes on events.
- Saved brief history for management meetings.
- Keeping the dependency profile current (supplier changes) — the profile becomes their system of record.

## 9. Go-to-market

Launch market: **Indian importers/exporters exposed to Red Sea / Gulf / China routes.**

1. Founder-led sales: contact 30–50 owners/procurement heads (LinkedIn, export councils, trade associations, local chambers). Goal: 10 interviews, 5 free profiles set up with them.
2. Sell the ₹2,500 Risk Brief manually to the first customers; use their feedback to shape the product.
3. Publish one honest weekly route-risk note (Research section + LinkedIn), each linking to a free profile signup.
4. Partner with 1–2 freight forwarders to offer GlobalMatrix to their clients.
5. Paid ads only after live payments and measurable conversion.
   Success metric for 90 days: paying customers and weekly active profiles, not page views.

## 10. Trust framework

Use four labels everywhere, already partly in place:

- **VERIFIED · REPORTED** — stored observation from a named source (World Bank, ECB, UN Comtrade) with observation date and retrieval time.
- **MODELLED** — output of the exposure model; show formula, inputs, model version.
- **ASSUMPTION** — customer-declared or default parameter (e.g. dependency shares); show who set it.
- **SCENARIO / DEMO** — synthetic events; never used in live alerts or paid briefs without clear labels.
  Failed sources show "unavailable", never substituted data.

## 11. 90-day roadmap (prioritized)

Days 0–30 — Make it sellable

1. Replace leaked key; create the admin account (MFA).
2. Fix CI (lint) so every change is checked.
3. Real payment collection (UPI QR with manual admin approval) — keeps server-side unlocking.
4. Privacy/Terms with real business details; transactional email domain.
5. Fix or replace the GDELT news connection.

Days 31–60 — Make it personal 6. Live event ingestion stored with provenance, separate from the scenario corpus. 7. Match live events to My Business dependencies ("affects you" feed). 8. Email alerts + weekly exposure report (Analyst+). 9. Brief export (PDF) with evidence and mitigation options.

Days 61–90 — Make it sticky and scalable 10. Multiple profiles and team seats (Business). 11. CSV import of suppliers. 12. Usage analytics: activation (profile complete), alerts opened, briefs created. 13. Review with first customers; decide on Enterprise offer.

Explicitly not now: chatbots, extra dashboards, company-level data without a source, new scoring models.
