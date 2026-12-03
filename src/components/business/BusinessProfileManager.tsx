import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { INDUSTRIES } from "@/lib/intel/industries";
import {
  COUNTRY_OPTIONS,
  ROUTE_OPTIONS,
  EMPTY_BUSINESS_PROFILE,
  businessProfileSchema,
  profileCompletion,
  countryLabel,
  type BusinessProfile,
} from "@/lib/business-profile";
import { getBusinessProfile, saveBusinessProfile } from "@/lib/business-profile.functions";

const selectClass =
  "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground";
type Option = { id: string; label: string };
function DependencyEditor({
  label,
  values,
  onChange,
  options,
  countries = false,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  options?: Option[];
  countries?: boolean;
}) {
  const [entry, setEntry] = useState("");
  const [error, setError] = useState("");
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  function add() {
    const value = entry.trim();
    if (!value) {
      setError("Enter or select an entry first.");
      return;
    }
    if (value.length > 150) {
      setError("Keep entries under 150 characters.");
      return;
    }
    if (values.some((v) => v.toLowerCase() === value.toLowerCase())) {
      setError("Already added.");
      return;
    }
    if (values.length >= (countries ? 20 : 50)) {
      setError("Entry limit reached.");
      return;
    }
    onChange([...values, value]);
    setEntry("");
    setError("");
  }
  return (
    <div className="min-w-0 space-y-3">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex min-w-0 items-center gap-2">
        {countries ? (
          <select
            id={id}
            aria-describedby={error ? `${id}-error` : undefined}
            className={selectClass}
            value={entry}
            onChange={(e) => {
              setEntry(e.target.value);
              setError("");
            }}
          >
            <option value="">Select country</option>
            {(options ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <Input
            id={id}
            value={entry}
            maxLength={150}
            list={options ? `${id}-options` : undefined}
            onChange={(e) => {
              setEntry(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Add ${label.toLowerCase()}`}
          title={`Add ${label.toLowerCase()}`}
          onClick={add}
        >
          <Plus className="size-4" />
        </Button>
      </div>
      {!countries && options && (
        <datalist id={`${id}-options`}>
          {options.map((o) => (
            <option key={o.id} value={o.label} />
          ))}
        </datalist>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="flex min-w-0 flex-wrap gap-2">
        {values.map((value) => (
          <li
            key={value.toLowerCase()}
            className="flex max-w-full items-center gap-2 rounded-md border border-border bg-muted/40 py-1 pl-3 pr-1 text-sm"
          >
            <span className="min-w-0 break-words">{countries ? countryLabel(value) : value}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              aria-label={`Remove ${countries ? countryLabel(value) : value} from ${label.toLowerCase()}`}
              onClick={() => {
                onChange(values.filter((v) => v !== value));
                setError("");
              }}
            >
              <X className="size-3" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function BusinessProfileManager() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p role="status">Loading your account…</p>;
  if (!user)
    return (
      <div className="border-t border-border py-8">
        <p className="mb-4 text-muted-foreground">
          Sign in to manage your private business profile.
        </p>
        <Button asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  return <ProfileLoader key={user.id} userId={user.id} />;
}
function ProfileLoader({ userId }: { userId: string }) {
  const getProfile = useServerFn(getBusinessProfile);
  const query = useQuery({
    queryKey: ["business-profile", userId],
    queryFn: () => getProfile(),
    refetchOnWindowFocus: false,
  });
  if (query.isPending) return <p role="status">Loading your saved dependencies…</p>;
  if (query.isError)
    return (
      <div role="alert" className="space-y-4 border-t border-border py-8">
        <p>Could not load your profile. No saved information has been replaced.</p>
        <Button onClick={() => void query.refetch()} variant="outline">
          Retry
        </Button>
      </div>
    );
  return <ProfileForm userId={userId} initial={query.data} />;
}
function ProfileForm({
  userId,
  initial,
}: {
  userId: string;
  initial: Awaited<ReturnType<typeof getBusinessProfile>>;
}) {
  const [profile, setProfile] = useState<BusinessProfile>(
    initial?.profile ?? EMPTY_BUSINESS_PROFILE,
  );
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const saveProfile = useServerFn(saveBusinessProfile);
  const queryClient = useQueryClient();
  const progress = profileCompletion(profile);
  const dirty =
    JSON.stringify(profile) !== JSON.stringify(saved?.profile ?? EMPTY_BUSINESS_PROFILE);
  function update<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
    setProfile((p) => ({ ...p, [key]: value }));
    setSuccess(false);
    setError("");
  }
  async function save() {
    const parsed = businessProfileSchema.safeParse(profile);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" · "));
      return;
    }
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const result = await saveProfile({ data: parsed.data });
      setSaved(result);
      setProfile(result.profile);
      queryClient.setQueryData(["business-profile", userId], result);
      setSuccess(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Please retry.");
    } finally {
      setSaving(false);
    }
  }
  const summary = [
    ["Operating countries", profile.operating_countries.map(countryLabel)],
    ["Sourcing countries", profile.sourcing_countries.map(countryLabel)],
    ["Products & materials", profile.product_entries],
    ["Suppliers", profile.suppliers],
    ["Manufacturing locations", profile.manufacturing_locations],
    ["Transport routes", profile.transport_routes],
  ] as const;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-6 border-y border-border py-5">
        <div className="w-full max-w-sm">
          <div className="mb-2 flex justify-between gap-4 text-sm">
            <span>Core profile completion</span>
            <strong>
              {progress.percent}% · {progress.completed}/{progress.total}
            </strong>
          </div>
          <Progress value={progress.percent} aria-label="Core profile completion" />
          <p className="mt-2 text-xs text-muted-foreground">
            Business name, industry, operating countries, sourcing countries and products. Optional
            details do not affect completion.
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          {dirty
            ? "Unsaved changes"
            : saved
              ? `Saved ${new Date(saved.updated_at).toLocaleString("en-GB", { timeZone: "UTC" })} UTC`
              : "No saved profile yet"}
        </div>
      </div>
      <nav aria-label="Profile sections" className="flex flex-wrap gap-x-6 gap-y-3 py-5 text-sm">
        <a href="#business-identity" className="text-primary">
          01 · Business
        </a>
        <a href="#business-dependencies" className="text-primary">
          02 · Dependencies
        </a>
        <a href="#business-optional" className="text-primary">
          03 · Optional details
        </a>
        <a href="#business-summary" className="text-primary">
          04 · Summary
        </a>
      </nav>
      <fieldset disabled={saving} className="min-w-0">
        <section id="business-identity" className="scroll-mt-6 border-t border-border py-8">
          <h2 className="mb-6 text-xl font-semibold">Your business</h2>
          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company-name">Business name</Label>
              <Input
                id="company-name"
                autoComplete="organization"
                maxLength={150}
                value={profile.company_name}
                onChange={(e) => update("company_name", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <select
                id="industry"
                className={selectClass}
                value={profile.industry_id}
                onChange={(e) => update("industry_id", e.target.value)}
              >
                <option value="">Select industry</option>
                {INDUSTRIES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
        <section id="business-dependencies" className="scroll-mt-6 border-t border-border py-8">
          <h2 className="mb-6 text-xl font-semibold">Declared dependencies</h2>
          <div className="grid min-w-0 gap-8 md:grid-cols-2">
            <DependencyEditor
              label="Operating countries"
              countries
              options={COUNTRY_OPTIONS}
              values={profile.operating_countries}
              onChange={(v) => update("operating_countries", v)}
            />
            <DependencyEditor
              label="Sourcing countries"
              countries
              options={COUNTRY_OPTIONS}
              values={profile.sourcing_countries}
              onChange={(v) => update("sourcing_countries", v)}
            />
            <div className="md:col-span-2">
              <DependencyEditor
                label="Products, materials or commodities"
                values={profile.product_entries}
                onChange={(v) => update("product_entries", v)}
              />
            </div>
          </div>
        </section>
        <section id="business-optional" className="scroll-mt-6 border-t border-border py-8">
          <h2 className="mb-6 text-xl font-semibold">Optional details</h2>
          <div className="grid min-w-0 gap-8 md:grid-cols-2">
            <DependencyEditor
              label="Known suppliers"
              values={profile.suppliers}
              onChange={(v) => update("suppliers", v)}
            />
            <DependencyEditor
              label="Manufacturing locations"
              values={profile.manufacturing_locations}
              onChange={(v) => update("manufacturing_locations", v)}
            />
            <div className="md:col-span-2">
              <DependencyEditor
                label="Transport routes and chokepoints"
                options={ROUTE_OPTIONS}
                values={profile.transport_routes}
                onChange={(v) => update("transport_routes", v)}
              />
            </div>
          </div>
        </section>
      </fieldset>
      <section id="business-summary" className="scroll-mt-6 border-t border-border py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Dependency summary</h2>
          <span className="text-xs font-medium uppercase text-primary">
            Customer-declared · Not externally verified
          </span>
        </div>
        <dl className="grid min-w-0 gap-x-10 gap-y-5 md:grid-cols-2">
          {summary.map(([label, values]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs uppercase text-muted-foreground">
                {label} · {values.length}
              </dt>
              <dd className="mt-2 break-words text-sm">
                {values.length ? values.join(" · ") : "None declared"}
              </dd>
            </div>
          ))}
        </dl>
        <details className="mt-6 text-xs text-muted-foreground">
          <summary className="cursor-pointer">Analysis coverage</summary>
          <p className="mt-3 max-w-3xl">
            These are your declarations, not verified supplier relationships. Existing exposure
            analysis uses only tracked industry, country and chokepoint identifiers. Custom
            suppliers, products, locations and routes are stored without assigning scores or
            inventing connections.
          </p>
        </details>
      </section>
      <div className="border-t border-border py-6">
        <div aria-live="polite">
          {error && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="mb-4 flex items-center gap-2 text-sm text-foreground">
              <Check className="size-4 text-primary" />
              Profile saved to your account.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={saving || (!dirty && Boolean(saved))}>
            <Save className="size-4" />
            {saving ? "Saving…" : "Save profile"}
          </Button>
          {dirty && saved && (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                setProfile(saved.profile);
                setError("");
                setSuccess(false);
              }}
            >
              Discard changes
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/app/assess">
              Exposure intelligence <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/app/billing">Account & billing</Link>
          </Button>
        </div>
      </div>
    </form>
  );
}
