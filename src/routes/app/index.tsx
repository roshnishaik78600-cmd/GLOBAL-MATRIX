import { createFileRoute } from "@tanstack/react-router";
import Overview from "@/pages/Overview";

export const Route = createFileRoute("/app/")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://globalmatrix.dev/app" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev/app" },
      { title: "Intelligence Overview — GlobalMatrix" },
      {
        name: "description",
        content:
          "Business supply-chain exposure, verified source context and clearly labelled scenario risks.",
      },
      { property: "og:title", content: "Intelligence Overview — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Business supply-chain exposure, verified source context and clearly labelled scenario risks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});
