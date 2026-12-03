import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { PageFrame } from "@/components/viz/exec/design";
import { Button } from "@/components/ui/button";
import { Network, User, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/app/business")({
  beforeLoad: () => {
    throw redirect({ to: "/app/my-business", replace: true });
  },
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Business Workspace Redirect — GlobalMatrix" },
      {
        name: "description",
        content:
          "Your business exposure profile, account and billing in GlobalMatrix supply-chain risk intelligence.",
      },
      { property: "og:title", content: "Business Workspace Redirect — GlobalMatrix" },
      {
        property: "og:description",
        content:
          "Manage your declared dependencies and account without losing access to existing risk analysis.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyBusiness,
});

function MyBusiness() {
  return (
    <PageFrame
      layout="directory"
      eyebrow="My Business"
      title="My Business"
      lede="Your declared dependencies and account."
    >
      <section className="grid min-w-0 grid-cols-1 gap-8 md:grid-cols-2">
        <div className="min-w-0 border-t border-border py-6">
          <Network className="size-6 text-primary" />
          <h2 className="mt-4 text-xl font-semibold">Business exposure profile</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Industry, sourcing countries and shipping dependencies.
          </p>
          <Button asChild variant="default" className="mt-5">
            <Link to="/app/assess">
              Open exposure profile <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>
        <div className="min-w-0 border-t border-border py-6">
          <User className="size-6 text-primary" />
          <h2 className="mt-4 text-xl font-semibold">Account & billing</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Account settings, orders and current plan. Payments remain in demo mode.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/app/billing">
              Open account <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </PageFrame>
  );
}
