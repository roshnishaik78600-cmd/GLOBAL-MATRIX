import { createFileRoute, Link } from "@tanstack/react-router";
import { RESEARCH } from "@/lib/research";

const URL = "https://globalmatrix.dev/research";
const DESC =
  "Explainers and research notes on supply-chain exposure, sector dependencies and how verified data differs from scenario models.";

export const Route = createFileRoute("/research/")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: URL }],
    meta: [
      { title: "Research — Supply-Chain Exposure | GlobalMatrix" },
      { name: "description", content: DESC },
      { property: "og:title", content: "GlobalMatrix Research" },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://globalmatrix.dev" },
            { "@type": "ListItem", position: 2, name: "Research", item: URL },
          ],
        }),
      },
    ],
  }),
  component: ResearchIndex,
});

function ResearchIndex() {
  return (
    <main className="gm-public-info gm-width px-6 py-16">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/">GlobalMatrix</Link> / Research
      </nav>
      <h1 className="mt-6 text-4xl font-medium">Research</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{DESC}</p>
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {RESEARCH.map((r) => (
          <li key={r.slug} className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs uppercase tracking-wider text-primary">{r.kind}</p>
            <h2 className="mt-2 text-xl font-medium">
              <Link to="/research/$slug" params={{ slug: r.slug }}>
                {r.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
