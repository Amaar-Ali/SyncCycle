import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  CircleDot,
  Compass,
  Leaf,
  PenLine,
  Sparkle,
  UserRound,
} from "lucide-react";

export const NAV = [
  { to: "/", label: "Today", icon: CircleDot },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/log", label: "Log", icon: PenLine },
  { to: "/insights", label: "Insights", icon: Sparkle },
  { to: "/relief", label: "Relief", icon: Leaf },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/partner", label: "Partner", icon: Compass },
] as const;

function useActive() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
}

export function TopNav() {
  const isActive = useActive();
  return (
    <header className="sticky top-0 z-40 hidden border-b border-hairline bg-background/85 backdrop-blur-xl md:block">
      <div className="mx-auto grid max-w-6xl grid-cols-[auto_1fr] items-center gap-10 px-8 py-5">
        <Link to="/" className="quiet-ring flex min-w-0 items-baseline gap-2 rounded-sm">
          <span className="display text-[1.35rem]">SyncCycle</span>
          <span className="h-1 w-1 shrink-0 rounded-full bg-accent" />
        </Link>
        <nav className="flex items-center justify-end gap-1">
          {NAV.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="quiet-ring group relative rounded-sm px-3 py-2 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-300 hover:text-foreground data-[active=true]:text-foreground"
                data-active={active}
              >
                {item.label}
                <span
                  className="absolute inset-x-3 -bottom-[1.3rem] h-px origin-left scale-x-0 bg-accent transition-transform duration-500 ease-quiet group-data-[active=true]:scale-x-100"
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function MobileNav() {
  const isActive = useActive();
  const items = NAV.filter((n) => n.to !== "/partner");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {items.map((item) => {
          const active = isActive(item.to);
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                data-active={active}
                className="quiet-ring group flex h-16 flex-col items-center justify-center gap-1.5 rounded-md text-muted-foreground transition-colors duration-300 data-[active=true]:text-foreground"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <Icon
                    strokeWidth={1.4}
                    className="h-[1.15rem] w-[1.15rem] transition-transform duration-400 ease-quiet group-data-[active=true]:-translate-y-px"
                  />
                </span>
                <span className="text-[0.625rem] tracking-[0.06em] uppercase">{item.label}</span>
                <span className="h-px w-4 scale-x-0 bg-accent transition-transform duration-400 ease-quiet group-data-[active=true]:scale-x-100" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileHeader() {
  const isActive = useActive();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-hairline bg-background/85 px-5 py-4 backdrop-blur-xl md:hidden">
      <Link to="/" className="display text-[1.15rem]">
        SyncCycle
      </Link>
      <Link
        to="/partner"
        data-active={isActive("/partner")}
        className="quiet-ring rounded-full border border-hairline px-3 py-1.5 text-[0.6875rem] tracking-[0.12em] uppercase text-muted-foreground transition-colors data-[active=true]:border-accent/40 data-[active=true]:text-foreground"
      >
        Partner
      </Link>
    </header>
  );
}
