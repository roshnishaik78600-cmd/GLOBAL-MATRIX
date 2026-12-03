import { useState, type ReactNode, useEffect } from "react";
import { Link, useLocation, useNavigate } from "@/lib/router-shim";
import { Bookmark, Search, Menu, X, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CountryDrawer } from "@/components/viz/exec/CountryDrawer";
import { useAuth } from "@/hooks/use-auth";
import { useAuthAction } from "@/hooks/use-auth-action";
import { CommandPalette } from "@/components/intel/CommandPalette";
import { SourceHealthChip } from "@/components/viz/Live";
import { ExplorePanel } from "@/components/viz/NavRail";
import { FocusDrawer } from "@/components/viz/FocusPanel";
import { useFocus } from "@/lib/focus";
import { getNode } from "@/lib/intel/nodes";
import { MOBILE_NAV, isPrimaryActive } from "@/components/viz/navigation";
import { SectionNavigation } from "@/components/viz/SectionNavigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { IntelligenceRail } from "@/components/viz/IntelligenceRail";

/**
 * The application shell.
 *
 *     [ sticky top bar, h-16 ]
 *     [ one scroll viewport      ]
 *
 * Three invariants make the difference between this and a layout that collapses
 * under pressure, and each one is load-bearing rather than decorative:
 *
 * 1. `h-dvh` + `overflow-hidden` on the root, and a single `overflow-y-auto`
 *    viewport. The document itself never scrolls, so a sticky header cannot
 *    detach from its own column, and a page taller than the viewport cannot
 *    push its own footer out of reach.
 * 2. `min-w-0` on the column and on the viewport. A flex item's default
 *    `min-width: auto` is its content's min-content width, so a single wide
 *    table or map propagates upward and refuses to let the column shrink. One
 *    `min-w-0` at the boundary is what stops that reaching the text.
 * 3. The bottom padding on the viewport is sized to the mobile bar's height on
 *    small screens and released above `lg`. A fixed bottom bar that overlays the
 *    content is the single most common way a mobile layout hides its own last
 *    row; here the content is padded out of its way instead.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const { isAuthenticated } = useAuthAction();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { focus, clear } = useFocus();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  // Any surface can raise the command palette without owning it.
  useEffect(() => {
    function onOpenSearch() {
      setSearchOpen(true);
    }
    window.addEventListener("gm:open-search", onOpenSearch);
    return () => window.removeEventListener("gm:open-search", onOpenSearch);
  }, []);

  const signIn = () => navigate(`/login?returnTo=${encodeURIComponent(window.location.pathname)}`);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      {/* Keyboard entry point. Without it a keyboard reader tabs through the
          wordmark, seven primary destinations and every utility control on each
          new page before reaching the content — the header is repeated on every
          route, so its cost is paid again on every navigation. Visually hidden
          until focused, so it costs sighted readers nothing. */}
      <a
        href="#gm-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[var(--exec-ink)] focus:px-3 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-[var(--exec-base)]"
      >
        Skip to content
      </a>
      {/* Top navigation. `shrink-0` so it never takes part in the scroll, and the
          page body below is the one and only scroll container. */}
      <header
        className={cn(
          "gm-workspace-nav sticky top-0 z-30 shrink-0 border-b border-border backdrop-blur-xl",
          scrolled && "is-scrolled",
        )}
      >
        <div className="gm-width grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 2xl:flex lg:px-8">
          {/* Left — the wordmark. */}
          <Link
            to="/app"
            className="flex min-w-0 shrink-0 items-center gap-2.5"
            aria-label="GlobalMatrix, overview"
          >
            <img src="/logo-mark.svg" alt="" aria-hidden className="size-7 shrink-0" />
            <span className="truncate text-[16px] font-semibold text-foreground">GlobalMatrix</span>
          </Link>

          {/* Right — search, alerts, profile. Each is an icon button with a
              tooltip and an accessible name, because the icons are only
              meaningful once you already know the product. */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <IconButton
              label="Search"
              hint="Search countries, events, industries and screens (⌘K)"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="size-4" />
            </IconButton>

            {/* Connector state, in the bar where a reader looks for status.
                Replaces a bell that claimed "Alerts": there is no alert
                delivery in this build, and the bell only re-opened the events
                page that the nav already links. This one says something the
                backend can actually defend — how many sources have a verified
                reading stored, and how many are currently failing — and opens
                the register where each one is explained. */}
            <SourceHealthChip className="hidden 2xl:inline-flex" />

            {isAuthenticated && user ? (
              <div className="hidden lg:block">
                <AccountMenu user={user} onSignOut={handleSignOut} />
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 lg:flex">
                <Button
                  variant="outline"
                  onClick={signIn}
                  className="shrink-0 rounded-lg border border-[var(--exec-hairline-strong)] px-3 py-2 text-[13px] font-medium text-[var(--exec-ink)] transition-colors hover:border-[var(--exec-cyan)]"
                >
                  Sign in
                </Button>
                <Link
                  to="/signup"
                  className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Create account
                </Link>
              </div>
            )}

            {/* The whole directory, one tap away on every viewport. */}
            <Button
              variant="outline"
              onClick={() => setExploreOpen(true)}
              title="Open workspace navigation"
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--exec-hairline)] px-2.5 text-[13px] text-[var(--exec-ink)] transition-colors hover:border-[var(--exec-hairline-strong)] sm:px-3"
            >
              <Menu className="size-4" aria-hidden />
              Workspace
            </Button>
          </div>
        </div>

        {/* The current selection follows you between pages, so drilling in and
            coming back never loses what you were looking at. Part of the normal
            flow rather than fixed, so it can never overlap the page beneath it. */}
        {focus ? (
          <div className="border-t border-[var(--exec-hairline)] bg-[var(--exec-surface)]">
            <div className="gm-width flex min-w-0 items-center gap-2 px-4 py-2 lg:px-8">
              <span className="exec-label shrink-0 text-[var(--exec-cyan)]">Inspecting</span>
              <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--exec-ink)]">
                {focusLabel(focus)}
              </span>
              <Link
                to={focusRoute(focus)}
                className="exec-label shrink-0 text-[var(--exec-ink-dim)] transition-colors hover:text-[var(--exec-ink)]"
              >
                Open profile →
              </Link>
              <button
                type="button"
                onClick={clear}
                title="Clear selection (Esc)"
                aria-label="Clear selection"
                className="flex size-6 shrink-0 items-center justify-center text-[var(--exec-ink-dim)] transition-colors hover:text-[var(--exec-ink)]"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {/* The one scroll container. Everything above is fixed height, so a long
          page scrolls here and nowhere else. `pb-24 lg:pb-0` reserves the space
          the fixed mobile bar occupies rather than letting it cover a row. */}
      <div className="flex min-h-0 min-w-0 flex-1">
        <IntelligenceRail />
        <div
          onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 24)}
          id="gm-content"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-20 focus:outline-none md:pb-0"
        >
          <SectionNavigation />
          {children}
        </div>
      </div>

      {/* Mobile: the same five, as a bar. */}
      <MobileBar />

      <ExplorePanel open={exploreOpen} onClose={() => setExploreOpen(false)} />
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
      {/* Countries get the ten-module board; every other entity keeps the
          six-question drawer. One drawer per kind, not two competing ones. */}
      {focus ? focus.kind === "node" ? <CountryDrawer nodeId={focus.id} /> : <FocusDrawer /> : null}
    </div>
  );
}

/**
 * The compact account control shown when signed in.
 *
 * Initials + display name in the bar; identity details, the watchlist and
 * sign-out in the menu. Deliberately lists only routes that exist — a menu
 * promising Settings or My Exposure before those pages do would be a dead
 * link dressed as a feature.
 */
function AccountMenu({
  user,
  onSignOut,
}: {
  user: { name?: string; email?: string; isAnonymous?: boolean };
  onSignOut: () => void;
}) {
  const displayName =
    user.name?.trim() ||
    (user.isAnonymous ? "Guest" : null) ||
    user.email?.split("@")[0] ||
    "Account";

  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "G";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-9 max-w-[180px] items-center gap-2 rounded-lg border border-[var(--exec-hairline)] px-2 text-[13px] text-[var(--exec-ink-dim)] transition-colors hover:border-[var(--exec-hairline-strong)] hover:text-[var(--exec-ink)]"
          aria-label={`Account menu — ${displayName}`}
        >
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--exec-cyan)]/15 text-[11px] font-semibold text-[var(--exec-cyan)]"
            aria-hidden
          >
            {initials}
          </span>
          <span className="min-w-0 truncate">{displayName}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-60 border-[var(--exec-hairline)] bg-[var(--exec-surface)] text-[var(--exec-ink)]"
      >
        <DropdownMenuLabel className="px-3 py-2">
          <p className="truncate text-[13px] font-medium text-[var(--exec-ink)]">{displayName}</p>
          <p className="truncate text-[12px] font-normal text-[var(--exec-ink-muted)]">
            {user.isAnonymous || !user.email ? "Guest session — no email attached" : user.email}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[var(--exec-hairline)]" />
        <DropdownMenuItem asChild className="cursor-pointer text-[13px]">
          <Link to="/app/watchlist">
            <Bookmark className="size-4 text-[var(--exec-ink-muted)]" aria-hidden />
            Watchlist
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-[var(--exec-hairline)]" />
        <DropdownMenuItem onSelect={onSignOut} className="cursor-pointer text-[13px]">
          <LogOut className="size-4 text-[var(--exec-ink-muted)]" aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Icon button with a tooltip and an accessible name, on a bordered well. */
function IconButton({
  label,
  hint,
  onClick,
  children,
}: {
  label: string;
  hint: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={hint}
      aria-label={label}
      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--exec-hairline)] text-[var(--exec-ink-dim)] transition-colors hover:border-[var(--exec-hairline-strong)] hover:text-[var(--exec-ink)]"
    >
      {children}
    </button>
  );
}

/** The same five destinations as the desktop spine, with accessible full names. */
function MobileBar() {
  const { pathname } = useLocation();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-border bg-background md:hidden"
      aria-label="Primary"
    >
      {MOBILE_NAV.map((item) => {
        const active = isPrimaryActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: true }}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5 shrink-0" />
            <span className="max-w-full truncate">{item.shortLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Plain-language name for whatever is currently selected. */
function focusLabel(focus: NonNullable<ReturnType<typeof useFocus>["focus"]>) {
  switch (focus.kind) {
    case "node":
      return getNode(focus.id).label;
    case "event":
      return `Event ${focus.id}`;
    case "industry":
      return focus.id;
    case "channel":
      return `${focus.id} channel`;
  }
}

function focusRoute(focus: NonNullable<ReturnType<typeof useFocus>["focus"]>) {
  switch (focus.kind) {
    case "node":
      return `/app/country/${focus.id}`;
    case "event":
      return `/app/event/${focus.id}`;
    case "industry":
      return `/app/industry/${focus.id}`;
    case "channel":
      return "/app/risk";
  }
}
