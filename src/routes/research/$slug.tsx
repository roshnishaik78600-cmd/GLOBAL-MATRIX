import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getResearch, RESEARCH } from "@/lib/research";
import { INDUSTRIES } from "@/lib/intel/industries";

const BASE = "https://globalmatrix.dev";

export const Route = createFileRoute("/research/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const article = getResearch(params.slug);
    if (!article) throw notFound();
    return { slug: article.slug };
  },
  head: ({ params, loaderData }) => {
    const a = loaderData ? getResearch(loaderData.slug) : undefined;
    if (!a)
      return {
        meta: [
          { title: "Research not found — GlobalMatrix" },
          { name: "robots", content: "noindex" },
        ],
      };
    const url = `${BASE}/research/${params.slug}`;
    return {
      links: [{ rel: "canonical", href: url }],
      meta: [
        { title: `${a.title} | GlobalMatrix` },
        { name: "description", content: a.description },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.description },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Article",
                headline: a.title,
                description: a.description,
                url,
                publisher: { "@id": `${BASE}/#organization` },
                isPartOf: { "@id": `${BASE}/#website` },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: BASE },
                  { "@type": "ListItem", position: 2, name: "Research", item: `${BASE}/research` },
                  { "@type": "ListItem", position: 3, name: a.title, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: ResearchArticlePage,
});

function ResearchArticlePage() {
  const { slug } = Route.useLoaderData();
  const a = getResearch(slug)!;
  const others = RESEARCH.filter((r) => r.slug !== slug);
  return (
    <main className="gm-public-info gm-width px-6 py-16">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/">GlobalMatrix</Link> / <Link to="/research">Research</Link>
      </nav>
      <article className="mt-6 max-w-3xl">
        <p className="text-xs uppercase tracking-wider text-primary">{a.kind}</p>
        <h1 className="mt-2 text-4xl font-medium">{a.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{a.description}</p>
        {a.sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-2xl font-medium">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p.slice(0, 32)} className="mt-3 text-muted-foreground">
                {p}
              </p>
            ))}
          </section>
        ))}
        {slug === "sector-dependency-research" && (
          <section className="mt-8 overflow-x-auto">
            <h2 className="text-2xl font-medium">Modelled sector dependencies</h2>
            <table className="mt-4 w-full text-sm">
              <caption className="sr-only">
                Modelled fragility, substitution time and chokepoint routes by sector
              </caption>
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4 text-right">Fragility</th>
                  <th className="py-2 pr-4 text-right">Substitution (months)</th>
                  <th className="py-2">Routes</th>
                </tr>
              </thead>
              <tbody>
                {[...INDUSTRIES]
                  .sort((x, y) => y.fragility - x.fragility)
                  .map((i) => (
                    <tr key={i.id} className="border-t border-border">
                      <td className="py-2 pr-4">
                        <Link to="/app/industry/$industryId" params={{ industryId: i.id }}>
                          {i.label}
                        </Link>
                      </td>
                      <td className="py-2 pr-4 text-right font-mono">
                        {Math.round(i.fragility * 100)}
                      </td>
                      <td className="py-2 pr-4 text-right font-mono">{i.substitutionMonths}</td>
                      <td className="py-2 text-muted-foreground">
                        {i.routes.map((r) => r.nodeId).join(", ")}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">
              MODELLED · scenario corpus assumptions, not reported statistics.
            </p>
          </section>
        )}
        <section className="mt-10 rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-medium">Use this in GlobalMatrix</h2>
          <ul className="mt-3 space-y-2">
            {a.related.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-primary">
                  {l.label} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <aside className="mt-12">
        <h2 className="text-lg font-medium">More research</h2>
        <ul className="mt-3 space-y-2">
          {others.map((r) => (
            <li key={r.slug}>
              <Link to="/research/$slug" params={{ slug: r.slug }}>
                {r.title}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
