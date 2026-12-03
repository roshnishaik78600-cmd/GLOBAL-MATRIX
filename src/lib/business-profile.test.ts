import { describe, expect, it } from "vitest";
import {
  businessProfileSchema,
  EMPTY_BUSINESS_PROFILE,
  profileCompletion,
  profileStorage,
  ROUTE_OPTIONS,
} from "./business-profile";
import { INDUSTRIES } from "./intel/industries";
const profile = {
  ...EMPTY_BUSINESS_PROFILE,
  company_name: "Test account business",
  industry_id: INDUSTRIES[0]?.id ?? "",
  operating_countries: ["IN"],
  sourcing_countries: ["CN"],
  product_entries: ["Copper"],
};
describe("business dependency profile", () => {
  it("rejects duplicate dependencies regardless of case or surrounding spaces", () => {
    expect(
      businessProfileSchema.safeParse({ ...profile, suppliers: ["Acme", " acme "] }).success,
    ).toBe(false);
  });
  it("rejects duplicate countries", () => {
    expect(
      businessProfileSchema.safeParse({ ...profile, operating_countries: ["IN", "IN"] }).success,
    ).toBe(false);
  });
  it("requires a business name, industry and operating country", () => {
    for (const change of [
      { company_name: "" },
      { industry_id: "unknown" },
      { operating_countries: [] },
    ])
      expect(businessProfileSchema.safeParse({ ...profile, ...change }).success).toBe(false);
  });
  it("keeps optional suppliers, locations and routes optional", () => {
    expect(businessProfileSchema.safeParse(profile).success).toBe(true);
  });
  it("measures declared core completeness, not exposure", () => {
    expect(profileCompletion(EMPTY_BUSINESS_PROFILE).percent).toBe(0);
    expect(profileCompletion(profile).percent).toBe(100);
    expect(profileCompletion({ ...profile, sourcing_countries: [] }).percent).toBe(80);
  });
  it("preserves existing assessment fields without inventing custom route relationships", () => {
    const route = ROUTE_OPTIONS[0];
    if (!route) throw new Error("Expected existing route");
    const stored = profileStorage({
      ...profile,
      transport_routes: [route.label, "Customer's own route"],
    });
    expect(stored.home_node).toBe("IN");
    expect(stored.sourcing_nodes).toEqual(["CN", route.id]);
    expect(stored.products).toBe("Copper");
    expect(stored.transport_routes).toContain("Customer's own route");
  });
  it("rejects unauthorized ownership fields in submitted input", () => {
    expect(businessProfileSchema.safeParse({ ...profile, user_id: "another-user" }).success).toBe(
      false,
    );
  });
});
