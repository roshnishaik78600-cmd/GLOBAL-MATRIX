import { useState } from "react";
import { Link } from "@/lib/router-shim";
import { ArrowUpRight, Building2, Globe2, Package, Route } from "lucide-react";
import { Button } from "@/components/ui/button";

const DEPENDENCIES = [
  {
    title: "Countries",
    icon: Globe2,
    detail:
      "Where you operate. Where you source. Separate your operating footprint from the economies supplying your inputs.",
    field: "OPERATING COUNTRIES / SOURCING COUNTRIES",
    to: "/app/countries",
    action: "Investigate country exposure",
  },
  {
    title: "Suppliers",
    icon: Building2,
    detail:
      "Record known suppliers and manufacturing locations. These are your declarations—not independently verified supplier intelligence.",
    field: "KNOWN SUPPLIERS / MANUFACTURING LOCATIONS",
    to: "/app/my-business",
    action: "Manage declared suppliers",
  },
  {
    title: "Products & materials",
    icon: Package,
    detail:
      "Identify the products, materials and commodities important to your operations. Explore sector context without claiming a measured product-level score.",
    field: "PRODUCTS / MATERIALS / INDUSTRY",
    to: "/app/industries",
    action: "Explore sector dependencies",
  },
  {
    title: "Routes & chokepoints",
    icon: Route,
    detail:
      "Declare important transport dependencies. Investigate structural chokepoints and modelled sector exposure without inventing bilateral shipping flows.",
    field: "TRANSPORT ROUTES / CHOKEPOINTS",
    to: "/app/supply",
    action: "Investigate supply routes",
  },
];

export function DependencyStory() {
  const [active, setActive] = useState(0);
  const selected = DEPENDENCIES[active]!;
  return (
    <section
      id="dependencies"
      className="gm-premium-dependencies gm-premium-width"
      aria-labelledby="dependencies-title"
    >
      <div className="gm-premium-section-heading">
        <p className="gm-premium-kicker">03 / YOUR DEPENDENCY LANDSCAPE</p>
        <h2 id="dependencies-title">
          Not every business
          <br />
          faces the same risk.
        </h2>
        <p>
          Start with what your company actually depends on. Build a customer-declared profile, then
          investigate the relevant context.
        </p>
      </div>
      <div className="gm-premium-dependency-layout">
        <div className="gm-premium-dependency-list" aria-label="Business dependency categories">
          {DEPENDENCIES.map((item, index) => (
            <button
              type="button"
              key={item.title}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
            >
              <span className="gm-premium-index">0{index + 1} /</span>
              <span>{item.title}</span>
              <span aria-hidden="true">{active === index ? "−" : "+"}</span>
            </button>
          ))}
        </div>
        <div className="gm-premium-dependency-detail" aria-live="polite">
          <div
            className="gm-premium-dependency-diagram"
            aria-label="Illustrative profile structure, not measured exposure"
          >
            <div className="gm-premium-company">
              <Building2 size={24} />
              <span>Your business</span>
              <small>CUSTOMER-DECLARED</small>
            </div>
            <div className="gm-premium-diagram-line" />
            <div className="gm-premium-declared-field">
              <selected.icon size={27} />
              <strong>{selected.title}</strong>
              <small>ADDED BY YOU · NOT EXTERNALLY VERIFIED</small>
            </div>
          </div>
          <p className="gm-premium-kicker">{selected.field}</p>
          <p>{selected.detail}</p>
          <Button asChild variant="outline">
            <Link to={selected.to}>
              {selected.action} <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
      <div className="gm-premium-profile-link">
        <span>One private profile. Editable dependencies. No invented exposure values.</span>
        <Link to="/app/my-business">
          Create or edit your business profile <ArrowUpRight size={16} />
        </Link>
      </div>
    </section>
  );
}

export function BusinessUseCases() {
  return (
    <section
      id="use-cases"
      className="gm-premium-use-cases gm-premium-width"
      aria-labelledby="use-cases-title"
    >
      <div className="gm-premium-section-heading">
        <p className="gm-premium-kicker">05 / DESIGNED FOR BUSINESS DECISIONS</p>
        <h2 id="use-cases-title">
          Better questions.
          <br />
          More informed decisions.
        </h2>
        <p>
          Research workflows for importers, procurement teams and manufacturers. Context for
          investigation—not a guarantee of outcomes.
        </p>
      </div>
      <div className="gm-premium-use-grid">
        {[
          {
            title: "Procurement & sourcing",
            question: "Where do our dependencies concentrate?",
            detail: "Compare declared sourcing economies with country and industry exposure.",
            to: "/app/assess",
            action: "Review exposure",
          },
          {
            title: "Trade & logistics",
            question: "Which chokepoints should we investigate?",
            detail:
              "Compare critical routes alongside reported trade observations and their limitations.",
            to: "/app/supply",
            action: "Investigate chokepoints",
          },
          {
            title: "Business risk teams",
            question: "How could a disruption propagate?",
            detail:
              "Inspect scenario relationships, evidence and uncertainty in the existing impact graph.",
            to: "/app/graph",
            action: "Open the impact graph",
          },
        ].map((item, i) => (
          <article key={item.title}>
            <span className="gm-premium-index">
              0{i + 1} / {item.title}
            </span>
            <h3>{item.question}</h3>
            <p>{item.detail}</p>
            <Link to={item.to}>
              {item.action}
              <ArrowUpRight size={17} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
