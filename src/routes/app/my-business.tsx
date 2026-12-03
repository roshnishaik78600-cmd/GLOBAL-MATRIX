import { createFileRoute } from "@tanstack/react-router";
import { PageFrame } from "@/components/viz/exec/design";
import { BusinessProfileManager } from "@/components/business/BusinessProfileManager";

export const Route = createFileRoute("/app/my-business")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My Business Supply-Chain Profile — GlobalMatrix" },
      {
        name: "description",
        content:
          "Manage your private business profile and customer-declared supply-chain dependencies in GlobalMatrix.",
      },
      { property: "og:title", content: "My Business Supply-Chain Profile — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Your company, operating countries, sourcing, materials, suppliers and transport dependencies in one account-owned profile.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <PageFrame
      layout="directory"
      eyebrow="My Business"
      title="My Business"
      lede="Your company. Your declared supply-chain dependencies."
    >
      <BusinessProfileManager />
    </PageFrame>
  ),
});
