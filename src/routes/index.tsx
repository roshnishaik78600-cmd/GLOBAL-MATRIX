import { createFileRoute } from "@tanstack/react-router";
import Landing from "@/pages/Landing";
import earth from "@/assets/earth-cinematic.webp.asset.json";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://globalmatrix.dev/#organization",
              name: "GlobalMatrix",
              url: "https://globalmatrix.dev",
            },
            {
              "@type": "WebSite",
              "@id": "https://globalmatrix.dev/#website",
              name: "GlobalMatrix",
              url: "https://globalmatrix.dev",
              publisher: { "@id": "https://globalmatrix.dev/#organization" },
            },
            {
              "@type": "SoftwareApplication",
              name: "GlobalMatrix",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url: "https://globalmatrix.dev",
              description:
                "Demo event exploration and attributed economic observations for supply-chain exposure research. Paid subscriptions are not currently available.",
            },
          ],
        }),
      },
    ],
    links: [{ rel: "canonical", href: "https://globalmatrix.dev" }],
    meta: [
      { property: "og:url", content: "https://globalmatrix.dev" },
      { title: "GlobalMatrix — Geopolitical & Supply-Chain Intelligence" },
      {
        name: "description",
        content:
          "Understand geopolitical and supply-chain exposure in your business context. Explore modelled event pathways, attributed economic observations and your declared dependencies.",
      },
      {
        property: "og:title",
        content: "GlobalMatrix — Geopolitical & Supply-Chain Intelligence",
      },
      {
        property: "og:description",
        content:
          "Connect global developments to your business dependencies. Explore attributed economic observations and clearly labelled scenario analysis.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `https://globalmatrix.dev${earth.url}` },
      { name: "twitter:image", content: `https://globalmatrix.dev${earth.url}` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});
