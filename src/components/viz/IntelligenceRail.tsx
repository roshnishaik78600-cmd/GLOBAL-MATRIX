import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { PRIMARY_NAV, isPrimaryActive } from "@/components/viz/navigation";
import { Link, useLocation } from "@/lib/router-shim";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function IntelligenceRail() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  return (
    <aside
      className={cn(
        "gm-intelligence-rail hidden shrink-0 flex-col border-r border-border bg-sidebar md:flex",
        collapsed ? "w-16" : "w-60",
      )}
      aria-label="Product navigation"
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        {!collapsed && <span className="text-xs font-medium text-muted-foreground">Workspace</span>}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 py-4" aria-label="Primary">
        {PRIMARY_NAV.map((item) => {
          const active = isPrimaryActive(item, pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "gm-rail-link relative flex min-h-12 items-center gap-3 rounded-md px-3 py-3 text-xs transition-colors",
                active
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed && <span className="min-w-0 leading-relaxed">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
