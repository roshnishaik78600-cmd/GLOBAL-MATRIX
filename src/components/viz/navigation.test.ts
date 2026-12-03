import { describe, expect, it } from "vitest";
import { MOBILE_NAV, PRIMARY_NAV, NAV_GROUPS, navigationGroup } from "./navigation";

describe("business product navigation", () => {
  it("has exactly the five requested destinations on desktop and mobile", () => {
    expect(PRIMARY_NAV.map((i) => i.label)).toEqual([
      "Intelligence Overview",
      "Exposure Intelligence",
      "Risk Monitoring",
      "Scenario & Impact Analysis",
      "My Business",
    ]);
    expect(MOBILE_NAV.map((i) => i.to)).toEqual(PRIMARY_NAV.map((i) => i.to));
    expect(new Set(PRIMARY_NAV.map((i) => i.to)).size).toBe(5);
  });
  it("retains working analytical routes as contextual views with no duplicate entries", () => {
    const routes = NAV_GROUPS.flatMap((g) => [g.primary.to, ...g.items.map((i) => i.to)]);
    for (const route of [
      "/app/countries",
      "/app/industries",
      "/app/trade",
      "/app/markets",
      "/app/supply",
      "/app/watchlist",
      "/app/graph",
    ])
      expect(routes).toContain(route);
    expect(new Set(routes).size).toBe(routes.length);
    expect(routes).not.toContain("/app/companies");
    expect(routes).not.toContain("/app/policy");
    expect(routes).not.toContain("/app/analogues");
  });
  it("keeps investigation detail routes under the correct product destination", () => {
    expect(navigationGroup("/app/my-business").primary.to).toBe("/app/my-business");
    expect(navigationGroup("/app/business").id).toBe("business");
    expect(navigationGroup("/app/country/IN").id).toBe("exposure");
    expect(navigationGroup("/app/event/MER-4152").id).toBe("monitoring");
    expect(navigationGroup("/app/report/MER-4152").id).toBe("analysis");
    expect(navigationGroup("/app/checkout/analyst").id).toBe("business");
  });
});
