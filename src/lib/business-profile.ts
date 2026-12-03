import { z } from "zod";
import countries from "world-countries";
import { INDUSTRIES } from "@/lib/intel/industries";
import { NODES } from "@/lib/intel/nodes";

export const COUNTRY_OPTIONS = countries
  .map((c) => ({ id: c.cca2, label: c.name.common }))
  .sort((a, b) => a.label.localeCompare(b.label));
export const ROUTE_OPTIONS = NODES.filter(
  (n) => n.kind === "chokepoint" || n.kind === "corridor",
).map((n) => ({ id: n.id, label: n.label }));
const entry = z
  .string()
  .trim()
  .min(1, "Enter a dependency name")
  .max(150, "Keep each entry under 150 characters");
const list = z
  .array(entry)
  .max(50)
  .superRefine((items, ctx) => {
    if (new Set(items.map((i) => i.toLowerCase())).size !== items.length)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Remove duplicate entries" });
  });
const country = z
  .string()
  .refine(
    (id) => COUNTRY_OPTIONS.some((c) => c.id === id) || id === "EU",
    "Choose a valid country",
  );
const countryList = z
  .array(country)
  .max(20)
  .superRefine((items, ctx) => {
    if (new Set(items).size !== items.length)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Remove duplicate countries" });
  });
export const businessProfileSchema = z
  .object({
    company_name: z.string().trim().min(1, "Enter your business name").max(150),
    industry_id: z
      .string()
      .refine((id) => INDUSTRIES.some((i) => i.id === id), "Choose an industry"),
    operating_countries: countryList.refine(
      (items) => items.length > 0,
      "Add at least one operating country",
    ),
    sourcing_countries: countryList,
    product_entries: list.refine(
      (items) => items.join("\n").length <= 1000,
      "Keep products and materials under 1,000 characters in total",
    ),
    suppliers: list,
    manufacturing_locations: list,
    transport_routes: list,
  })
  .strict();
export type BusinessProfile = z.infer<typeof businessProfileSchema>;
export const EMPTY_BUSINESS_PROFILE: BusinessProfile = {
  company_name: "",
  industry_id: "",
  operating_countries: [],
  sourcing_countries: [],
  product_entries: [],
  suppliers: [],
  manufacturing_locations: [],
  transport_routes: [],
};
export function profileCompletion(profile: BusinessProfile) {
  const fields = [
    Boolean(profile.company_name.trim()),
    Boolean(profile.industry_id),
    profile.operating_countries.length > 0,
    profile.sourcing_countries.length > 0,
    profile.product_entries.length > 0,
  ];
  return {
    completed: fields.filter(Boolean).length,
    total: fields.length,
    percent: fields.filter(Boolean).length * 20,
  };
}
export function countryLabel(id: string) {
  return id === "EU" ? "European Union" : (COUNTRY_OPTIONS.find((c) => c.id === id)?.label ?? id);
}
export function profileStorage(profile: BusinessProfile) {
  const routeIds = profile.transport_routes.flatMap((label) => {
    const route = ROUTE_OPTIONS.find((r) => r.label.toLowerCase() === label.toLowerCase());
    return route ? [route.id] : [];
  });
  return {
    ...profile,
    home_node: profile.operating_countries[0] ?? "",
    sourcing_nodes: [...new Set([...profile.sourcing_countries, ...routeIds])],
    products: profile.product_entries.join("\n"),
  };
}
