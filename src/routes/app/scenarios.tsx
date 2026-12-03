import { createFileRoute } from "@tanstack/react-router";
import Scenarios from "@/pages/Scenarios";

export const Route = createFileRoute("/app/scenarios")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app/scenarios" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app/scenarios" },
      { title: "Scenario & Impact Analysis — GlobalMatrix" },
      {
        name: "description",
        content:
          "Explore what-if scenarios for geopolitical and supply-chain shocks, never presented as predictions.",
      },
      { property: "og:title", content: "Scenario & Impact Analysis — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Explore what-if scenarios for geopolitical and supply-chain shocks, never presented as predictions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Scenarios,
});
