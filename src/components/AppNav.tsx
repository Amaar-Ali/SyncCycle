import { useState } from 'react';
import {
  CalendarDays,
  CircleDot,
  CircleHelp,
  Compass,
  Ellipsis,
  Leaf,
  List,
  LogOut,
  PenLine,
  Settings,
  Sparkle,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SyncCycleLogo } from '@/components/SyncCycleLogo';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export type AppTab =
  | 'today'
  | 'calendar'
  | 'log'
  | 'entries'
  | 'predictions'
  | 'relief'
  | 'profile'
  | 'notifications'
  | 'admin'
  | 'my-cycles'
  | 'understanding'
  | 'share-cycle'
  | 'data-privacy'
  | 'app-lock'
  | 'appearance'
  | 'help';

const INSIGHTS_NESTED = new Set(['predictions', 'my-cycles', 'understanding', 'share-cycle']);
const PROFILE_NESTED = new Set([
  'profile',
  'notifications',
  'data-privacy',
  'app-lock',
  'appearance',
  'help',
  'relief',
]);

function navActive(activeTab: string, id: AppTab) {
  if (id === 'predictions') return INSIGHTS_NESTED.has(activeTab);
  if (id === 'profile') return PROFILE_NESTED.has(activeTab) && activeTab !== 'relief';
  return activeTab === id;
}

const CORE_NAV: { id: AppTab; label: string; icon: typeof CircleDot }[] = [
  { id: 'today', label: 'Home', icon: CircleDot },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'log', label: 'Log', icon: PenLine },
  { id: 'predictions', label: 'Insights', icon: Sparkle },
];

const DESKTOP_EXTRA: { id: AppTab; label: string; icon: typeof CircleDot }[] = [
  { id: 'relief', label: 'Relief', icon: Leaf },
  { id: 'entries', label: 'Entries', icon: List },
];

const PROFILE_NAV = { id: 'profile' as AppTab, label: 'Profile', icon: UserRound };

const MORE_TABS: AppTab[] = [
  'relief',
  'entries',
  'notifications',
  'admin',
  'data-privacy',
  'app-lock',
  'appearance',
  'help',
];

interface AppNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function TopNav({ activeTab, onTabChange }: AppNavProps) {
  const { isAdmin, logout, user } = useAuth();
  // Profile always last (before Users for admins)
  const items = [
    ...CORE_NAV,
    ...DESKTOP_EXTRA,
    PROFILE_NAV,
    ...(isAdmin ? [{ id: 'admin' as AppTab, label: 'Users', icon: Compass }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 hidden border-b border-hairline/80 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:block">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 lg:gap-6">
        <button
          type="button"
          onClick={() => onTabChange('today')}
          className="quiet-ring flex shrink-0 items-center gap-2"
        >
          <SyncCycleLogo size={36} className="shadow-card" />
          <span className="hidden text-lg font-extrabold tracking-tight lg:inline">SyncCycle</span>
        </button>
        <nav className="flex min-w-0 flex-1 items-center justify-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-0.5 rounded-full bg-card p-1 shadow-card sm:gap-1">
            {items.map((item) => {
              const active = navActive(activeTab, item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    'quiet-ring shrink-0 rounded-full px-2.5 py-2 text-[0.75rem] font-semibold transition-all sm:px-3 sm:text-[0.8125rem] lg:px-3.5',
                    active
                      ? 'bg-charcoal text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-[8rem] truncate text-[0.75rem] font-medium text-muted-foreground xl:inline">
            {user?.displayName || user?.email}
          </span>
          <button
            type="button"
            onClick={() => logout()}
            className="quiet-ring flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileNav({ activeTab, onTabChange }: AppNavProps) {
  const { isAdmin } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_TABS.includes(activeTab as AppTab);

  // Home / Calendar / Log / Insights / More / Profile — Profile last
  const bottomItems: (
    | { kind: 'tab'; id: AppTab; label: string; icon: typeof CircleDot }
    | { kind: 'more'; label: string; icon: typeof CircleDot }
  )[] = [
    ...CORE_NAV.map((item) => ({ kind: 'tab' as const, ...item })),
    { kind: 'more', label: 'More', icon: Ellipsis },
    { kind: 'tab', ...PROFILE_NAV },
  ];

  const moreItems: {
    id: AppTab;
    label: string;
    icon: typeof CircleDot;
    adminOnly?: boolean;
  }[] = [
    { id: 'relief', label: 'Relief', icon: Leaf },
    { id: 'entries', label: 'Entries', icon: List },
    { id: 'notifications', label: 'Reminders', icon: Settings },
    { id: 'help', label: 'Help', icon: CircleHelp },
    { id: 'admin', label: 'Users', icon: Compass, adminOnly: true },
  ];

  const go = (tab: AppTab) => {
    onTabChange(tab);
    setMoreOpen(false);
  };

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <ul className="flex w-full max-w-md items-stretch gap-0.5 rounded-[1.75rem] border border-white/10 bg-nav/80 p-1.5 shadow-float backdrop-blur-xl supports-[backdrop-filter]:bg-nav/70">
          {bottomItems.map((item) => {
            const active =
              item.kind === 'tab' ? navActive(activeTab, item.id) : moreActive;
            const Icon = item.icon;
            return (
              <li key={item.kind === 'tab' ? item.id : 'more'} className="flex-1">
                <button
                  type="button"
                  onClick={() => {
                    if (item.kind === 'more') setMoreOpen(true);
                    else onTabChange(item.id);
                  }}
                  className={cn(
                    'quiet-ring flex h-[3.25rem] w-full flex-col items-center justify-center gap-0.5 rounded-[1.25rem] transition-all duration-200 ease-out active:scale-95',
                    active
                      ? 'bg-white/15 text-white'
                      : 'text-white/45 hover:bg-white/10 hover:text-white/80 hover:scale-[1.03]',
                  )}
                  aria-label={item.label}
                >
                  <Icon
                    strokeWidth={active ? 2.2 : 1.6}
                    className={cn('h-[1.15rem] w-[1.15rem]', active && 'text-primary')}
                  />
                  <span className="text-[0.55rem] font-bold tracking-wide">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-[1.75rem] border-hairline/80 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 md:hidden"
        >
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="text-base font-extrabold tracking-tight">More</SheetTitle>
            <SheetDescription className="text-[0.8125rem]">
              Relief, entries, and account tools.
            </SheetDescription>
          </SheetHeader>
          <ul className="grid gap-1.5">
            {moreItems
              .filter((item) => !item.adminOnly || isAdmin)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => go(item.id)}
                      className={cn(
                        'quiet-ring flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold shadow-card',
                    active
                      ? 'bg-charcoal text-white'
                      : 'bg-card text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full',
                      active ? 'bg-white/15' : 'bg-muted text-muted-foreground',
                    )}
                  >
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      {item.label}
                    </button>
                  </li>
                );
              })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function MobileHeader({ onTabChange }: AppNavProps) {
  const { logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-background/85 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl md:hidden">
      <button
        type="button"
        onClick={() => onTabChange('today')}
        className="quiet-ring flex items-center gap-2"
      >
        <SyncCycleLogo size={32} />
        <span className="text-base font-extrabold tracking-tight">SyncCycle</span>
      </button>
      <button
        type="button"
        onClick={() => logout()}
        className="quiet-ring flex h-9 w-9 items-center justify-center rounded-full bg-card text-muted-foreground shadow-card"
        aria-label="Sign out"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </header>
  );
}
