import { createFileRoute } from "@tanstack/react-router";
import Markets from "@/pages/Markets";

export const Route = createFileRoute("/app/markets")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app/markets" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app/markets" },
      { title: "Markets — GlobalMatrix" },
      {
        name: "description",
        content:
          "Official ECB exchange rates and euro yields, reported World Bank GDP growth, measured news attention and scenario finance pressure, with source dates and availability.",
      },
      { property: "og:title", content: "Markets — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Official ECB exchange rates and euro yields, reported World Bank GDP growth, measured news attention and scenario finance pressure, with source dates and availability.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Markets,
});
