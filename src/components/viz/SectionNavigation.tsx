import { Link, useLocation } from "@/lib/router-shim";
import { navigationGroup } from "@/components/viz/navigation";
import { cn } from "@/lib/utils";

/** Contextual tools belong to the active product destination, not the primary rail. */
export function SectionNavigation() {
  const { pathname } = useLocation();
  const group = navigationGroup(pathname);
  return (
    <div className="min-w-0 shrink-0 border-b border-border bg-background">
      <nav
        aria-label={`${group.label} views`}
        className="flex min-w-0 items-center gap-1 overflow-x-auto px-4 py-2 lg:px-8"
      >
        {[group.primary, ...group.items].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: true }}
            aria-current={pathname === item.to ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-md px-3 py-2 text-xs transition-colors",
              pathname === item.to
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {item === group.primary
              ? group.id === "exposure"
                ? "Business exposure profile"
                : (item.shortLabel ?? item.label)
              : item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
