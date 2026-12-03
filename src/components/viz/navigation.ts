import {
  Activity,
  Bookmark,
  Boxes,
  Database,
  GitBranch,
  Globe2,
  LayoutGrid,
  Network,
  Radar,
  Route,
  ScrollText,
  Share2,
  TrendingUp,
  User,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  unavailable?: string;
  shortLabel?: string;
}
export interface NavGroup {
  id: string;
  label: string;
  primary: NavItem;
  items: NavItem[];
  prefixes: string[];
}

const OVERVIEW_GROUP: NavGroup = {
  id: "overview",
  label: "Intelligence Overview",
  primary: {
    to: "/app",
    label: "Intelligence Overview",
    shortLabel: "Overview",
    icon: LayoutGrid,
    end: true,
  },
  prefixes: ["/app/data", "/methodology"],
  items: [
    { to: "/app/data", label: "Source health & evidence", icon: Database },
    { to: "/methodology", label: "Methodology", icon: GitBranch },
  ],
};
/** Five product destinations; existing analytical routes stay contextual. */
export const NAV_GROUPS: NavGroup[] = [
  OVERVIEW_GROUP,
  {
    id: "exposure",
    label: "Exposure Intelligence",
    primary: {
      to: "/app/assess",
      label: "Exposure Intelligence",
      shortLabel: "Exposure",
      icon: Network,
    },
    prefixes: [
      "/app/assess",
      "/app/countries",
      "/app/country",
      "/app/industries",
      "/app/industry",
      "/app/supply",
      "/app/trade",
      "/app/markets",
      "/app/world",
    ],
    items: [
      { to: "/app/countries", label: "Countries", icon: Globe2 },
      { to: "/app/industries", label: "Industries", icon: Boxes },
      { to: "/app/supply", label: "Supply chains", icon: Network },
      { to: "/app/trade", label: "Reported trade", icon: Boxes },
      { to: "/app/markets", label: "Rates & economic indicators", icon: TrendingUp },
      { to: "/app/world", label: "Exposure map", icon: Globe2 },
    ],
  },
  {
    id: "monitoring",
    label: "Risk Monitoring",
    primary: {
      to: "/app/events",
      label: "Risk Monitoring",
      shortLabel: "Monitoring",
      icon: Activity,
    },
    prefixes: ["/app/events", "/app/event", "/app/risk", "/app/watchlist"],
    items: [
      { to: "/app/watchlist", label: "Watchlist", icon: Bookmark },
      { to: "/app/risk", label: "Risk comparison", icon: Radar },
    ],
  },
  {
    id: "analysis",
    label: "Scenario & Impact Analysis",
    primary: {
      to: "/app/scenarios",
      label: "Scenario & Impact Analysis",
      shortLabel: "Analysis",
      icon: Route,
    },
    prefixes: ["/app/scenarios", "/app/chain", "/app/graph", "/app/analyst", "/app/report"],
    items: [
      { to: "/app/chain", label: "Impact pathways", icon: Route },
      { to: "/app/graph", label: "Knowledge graph", icon: Share2 },
      { to: "/app/analyst", label: "Existing analyst briefs", icon: ScrollText },
      { to: "/app/report/sample", label: "Sample report", icon: ScrollText },
    ],
  },
  {
    id: "business",
    label: "My Business",
    primary: { to: "/app/my-business", label: "My Business", shortLabel: "Business", icon: User },
    prefixes: ["/app/my-business", "/app/business", "/app/billing", "/app/checkout", "/pricing"],
    items: [
      { to: "/app/billing", label: "Account & billing", icon: User },
      { to: "/pricing", label: "Plans & allowances", icon: ScrollText },
    ],
  },
];
export const PRIMARY_NAV = NAV_GROUPS.map((g) => g.primary);
export const MOBILE_NAV = PRIMARY_NAV;
export function navigationGroup(pathname: string): NavGroup {
  return (
    NAV_GROUPS.find((g) =>
      g.prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)),
    ) ?? OVERVIEW_GROUP
  );
}
export function isPrimaryActive(item: NavItem, pathname: string): boolean {
  return navigationGroup(pathname).primary.to === item.to;
}
