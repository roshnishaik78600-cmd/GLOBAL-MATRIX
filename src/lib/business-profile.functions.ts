import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  businessProfileSchema,
  profileStorage,
  ROUTE_OPTIONS,
  type BusinessProfile,
} from "./business-profile";

export const getBusinessProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("business_profiles")
      .select(
        "company_name,industry_id,home_node,sourcing_nodes,products,operating_countries,product_entries,suppliers,manufacturing_locations,transport_routes,updated_at",
      )
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Could not load your business profile. Please retry.");
    if (!data) return null;
    const legacyRoutes = data.sourcing_nodes.flatMap((id) => {
      const route = ROUTE_OPTIONS.find((r) => r.id === id);
      return route ? [route.label] : [];
    });
    const profile: BusinessProfile = {
      company_name: data.company_name ?? "",
      industry_id: data.industry_id,
      operating_countries: [
        ...new Set([data.home_node, ...data.operating_countries].filter(Boolean)),
      ],
      sourcing_countries: data.sourcing_nodes.filter(
        (id) => !ROUTE_OPTIONS.some((r) => r.id === id),
      ),
      product_entries:
        data.products !== data.product_entries.join("\n")
          ? [
              ...new Set(
                (data.products ?? "")
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              ),
            ]
          : data.product_entries,
      suppliers: data.suppliers,
      manufacturing_locations: data.manufacturing_locations,
      transport_routes: [...new Set([...data.transport_routes, ...legacyRoutes])],
    };
    return { profile, updated_at: data.updated_at };
  });
export const saveBusinessProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => businessProfileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { sourcing_countries: _sourcingCountries, ...stored } = profileStorage(data);
    const { data: saved, error } = await context.supabase
      .from("business_profiles")
      .upsert(
        { ...stored, user_id: context.userId, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      )
      .select("updated_at")
      .single();
    if (error)
      throw new Error(
        "Could not save your business profile. Your changes are still here; please retry.",
      );
    return { profile: data, updated_at: saved.updated_at };
  });
