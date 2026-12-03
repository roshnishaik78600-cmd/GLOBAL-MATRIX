import { createFileRoute } from "@tanstack/react-router";
import Trade from "@/pages/Trade";

export const Route = createFileRoute("/app/trade")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app/trade" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app/trade" },
      { title: "Trade Intelligence — GlobalMatrix" },
      {
        name: "description",
        content:
          "Compare historical UN Comtrade exports, imports and balances, World Bank trade openness and separately labelled scenario pressure.",
      },
      { property: "og:title", content: "Trade Intelligence — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Compare historical UN Comtrade exports, imports and balances, World Bank trade openness and separately labelled scenario pressure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Trade,
});
