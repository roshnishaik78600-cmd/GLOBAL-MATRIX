/** Public research articles. Written from the project's own model and methodology — no external statistics. */
export interface ResearchSection {
  heading: string;
  body: string[];
}
export type ResearchLink =
  | "/app/my-business"
  | "/app/supply"
  | "/methodology"
  | "/app/industries"
  | "/pricing"
  | "/app/data"
  | "/app/markets";
export interface ResearchArticle {
  slug: string;
  title: string;
  description: string;
  kind: "Explainer" | "Sector research" | "Analytical note";
  sections: ResearchSection[];
  related: { to: ResearchLink; label: string }[];
}

export const RESEARCH: ResearchArticle[] = [
  {
    slug: "supply-chain-exposure-explained",
    title: "Supply-chain exposure, explained",
    description:
      "What business exposure to a geopolitical event actually means: dependencies, transmission channels, chokepoints and substitution time.",
    kind: "Explainer",
    sections: [
      {
        heading: "Exposure is a dependency, not a headline",
        body: [
          "A business is exposed to an event when something it relies on — a sourcing country, a material, a shipping route or a payment channel — sits in the path of that event. Distance from the event matters far less than dependency on what it disrupts.",
          "That is why GlobalMatrix starts from a declared business profile: where you operate, where you source from, which products matter and which routes they travel.",
        ],
      },
      {
        heading: "Transmission channels",
        body: [
          "Shocks travel through distinct channels: trade (tariffs, export controls, shipping), finance (sanctions, payment rails, currency), diplomatic (alignment and retaliation) and physical logistics. The same event can be severe through one channel and negligible through another.",
        ],
      },
      {
        heading: "Chokepoints concentrate risk",
        body: [
          "Straits and canals such as Hormuz, Bab el-Mandeb, Suez, the Taiwan Strait and Malacca carry flows that have few short-term alternatives. A dependency that routes through a chokepoint inherits that concentration.",
        ],
      },
      {
        heading: "Substitution time is the real constraint",
        body: [
          "A price spike can often be absorbed; an input that cannot be replaced inside a planning cycle cannot. Substitution lead time — how many months it takes to qualify an alternative — is usually the most decision-relevant number in an exposure review.",
        ],
      },
      {
        heading: "What GlobalMatrix does and does not claim",
        body: [
          "Event scenarios and exposure scores in GlobalMatrix are modelled, not verified live intelligence. Economic observations from sources such as the World Bank and ECB are attributed and dated. Named supplier data is only what customers declare themselves.",
        ],
      },
    ],
    related: [
      { to: "/app/my-business", label: "Declare your business dependencies" },
      { to: "/app/supply", label: "Compare chokepoints" },
      { to: "/methodology", label: "Read the methodology" },
    ],
  },
  {
    slug: "sector-dependency-research",
    title: "Sector dependency research: where concentration bites",
    description:
      "How the GlobalMatrix sector model describes input concentration, chokepoint routes and substitution lead times across ten industries.",
    kind: "Sector research",
    sections: [
      {
        heading: "Scope and status",
        body: [
          "This note summarises the structural sector model used inside GlobalMatrix. Shares, fragility scores and lead times are modelled assumptions in the scenario corpus, not reported statistics. The table below is generated directly from that model so it stays consistent with the product.",
        ],
      },
      {
        heading: "Reading the table",
        body: [
          "Fragility (0–100) describes single-point-of-failure exposure: how few nodes the sector relies on. Substitution months describes how long qualifying an alternative is assumed to take. High fragility with long substitution time is the combination to watch.",
        ],
      },
    ],
    related: [
      { to: "/app/industries", label: "Explore industries" },
      { to: "/app/supply", label: "See sector exposure rankings" },
      { to: "/pricing", label: "Compare plans" },
    ],
  },
  {
    slug: "verified-observations-vs-scenarios",
    title: "Verified observations versus scenario models",
    description:
      "Why GlobalMatrix separates dated, source-attributed economic readings from modelled event scenarios — and how to read each.",
    kind: "Analytical note",
    sections: [
      {
        heading: "Two kinds of evidence",
        body: [
          "Reported observations are values published by an external source — for example World Bank GDP growth (series NY.GDP.MKTP.KD.ZG), ECB reference rates or UN Comtrade trade totals. Each carries a source, a data period and a retrieval time.",
          "Scenario models describe how a hypothetical or historical event could propagate. They are useful for reasoning, but they are not measurements.",
        ],
      },
      {
        heading: "Three different dates",
        body: [
          "A reading has a data period (the year or day it describes), a retrieval time (when GlobalMatrix fetched it) and a last successful source refresh. Treating a 2024 annual figure retrieved today as 'live' is a common and misleading error; GlobalMatrix labels each date separately.",
        ],
      },
      {
        heading: "Why they are never blended",
        body: [
          "Mixing a reported growth figure into a modelled risk score would make the score look evidenced when it is not. GlobalMatrix keeps the two side by side so you can judge each on its own terms.",
        ],
      },
    ],
    related: [
      { to: "/app/data", label: "Data sources & timing" },
      { to: "/app/markets", label: "View reported market data" },
      { to: "/methodology", label: "Read the methodology" },
    ],
  },
];

export const getResearch = (slug: string) => RESEARCH.find((r) => r.slug === slug);
