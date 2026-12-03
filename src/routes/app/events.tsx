import { createFileRoute } from "@tanstack/react-router";
import Detection from "@/pages/Detection";

export const Route = createFileRoute("/app/events")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app/events" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app/events" },
      { title: "Risk Monitoring — GlobalMatrix" },
      {
        name: "description",
        content:
          "Monitor scenario supply-chain risks and your watchlist with modelled pressure and contributing evidence, distinct from verified news.",
      },
      { property: "og:title", content: "Risk Monitoring — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Monitor scenario supply-chain risks and your watchlist with modelled pressure and contributing evidence, distinct from verified news.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detection,
});
