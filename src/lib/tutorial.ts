import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  Compass,
  Palette,
  PenLine,
  Share2,
  Sparkle,
  UserRound,
} from 'lucide-react';

/** Bump when first-run tutorial content meaningfully changes. */
export const TUTORIAL_VERSION = 1;

/** Bump when shipping a “what’s new” welcome-back changelog. */
export const WHATS_NEW_VERSION = 1;

/** Show welcome-back if last active older than this (days). */
export const RETURN_AFTER_DAYS = 21;

export type TutorialKind = 'first' | 'return';

export interface TutorialScreen {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  icon: LucideIcon;
  wash?: 'coral' | 'blush' | 'lavender';
}

export const FIRST_RUN_SCREENS: TutorialScreen[] = [
  {
    id: 'welcome',
    eyebrow: 'Welcome',
    title: 'SyncCycle, quietly yours',
    body: 'Track your cycle with soft clarity — log what matters, see patterns, keep privacy in your hands.',
    icon: Sparkle,
    wash: 'coral',
  },
  {
    id: 'log',
    eyebrow: 'Daily log',
    title: 'Log your day — mark first day',
    body: 'Flow, mood, and symptoms in one calm log. Mark “first day of cycle” when a new period starts so predictions stay honest.',
    icon: PenLine,
    wash: 'blush',
  },
  {
    id: 'calendar-insights',
    eyebrow: 'Calendar & Insights',
    title: 'See your rhythm',
    body: 'Calendar shows logged days at a glance. Insights estimates phases and next period from your history — not guesses from thin air.',
    icon: CalendarDays,
    wash: 'lavender',
  },
  {
    id: 'new-here-relief',
    eyebrow: 'Learn & soothe',
    title: 'New Here mode & Relief',
    body: 'New Here softens Home with education and a gentler log. Relief suggests comfort ideas by how you feel. Toggle anytime — a soft wipe covers the switch.',
    icon: Compass,
    wash: 'coral',
  },
  {
    id: 'profile',
    eyebrow: 'You decide',
    title: 'Profile & privacy',
    body: 'Reminders, appearance, App Lock, share defaults, and data export live in Profile. Your logs stay yours.',
    icon: UserRound,
    wash: 'blush',
  },
];

export const RETURN_SCREENS: TutorialScreen[] = [
  {
    id: 'welcome-back',
    eyebrow: 'Welcome back',
    title: 'Good to see you again',
    body: 'A few calmer tools have landed since you were last here. Here’s what’s new — skip anytime.',
    icon: Sparkle,
    wash: 'coral',
  },
  {
    id: 'new-here-cycles',
    eyebrow: 'Tracking+',
    title: 'New Here & My Cycles',
    body: 'New Here is an education-first Home with the same logs. My Cycles (under Insights) walks your logged cycle history.',
    icon: Compass,
    wash: 'blush',
  },
  {
    id: 'share-lock',
    eyebrow: 'Share & security',
    title: 'Share Cycle & App Lock',
    body: 'Share Cycle builds a privacy-aware snapshot you control. App Lock adds a PIN (and biometric when available) before the app opens.',
    icon: Share2,
    wash: 'lavender',
  },
  {
    id: 'theme-chat',
    eyebrow: 'Polish',
    title: 'Themes & chat access',
    body: 'Light, dark, or system themes in Appearance. Live chat appears only when an admin grants access — it never blocks the rest of the app.',
    icon: Palette,
    wash: 'coral',
  },
];

export function daysSinceIso(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return (Date.now() - t) / (1000 * 60 * 60 * 24);
}

/** Most recent ISO among candidates — for “last active” gap checks. */
export function mostRecentIso(
  ...isos: Array<string | null | undefined>
): string | null {
  let best: number | null = null;
  for (const iso of isos) {
    if (!iso) continue;
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) continue;
    if (best == null || t > best) best = t;
  }
  return best == null ? null : new Date(best).toISOString();
}

export type TutorialDecision =
  | { kind: TutorialKind }
  /** Existing active users who never had this system — persist versions, no UI. */
  | { kind: null; silentAck: true }
  | { kind: null; silentAck?: false };

/**
 * First-run only for brand-new accounts (no prior lastLogin / lastActive).
 * Existing users: welcome-back when stale (RETURN_AFTER_DAYS) or whatsNew bumps;
 * otherwise silently acknowledge so we don’t spam a full tour.
 */
export function resolveTutorialKind(opts: {
  tutorialVersionSeen: number;
  whatsNewVersionSeen: number;
  previousLastLogin: string | null;
}): TutorialDecision {
  const daysAway = daysSinceIso(opts.previousLastLogin);
  const stale = daysAway != null && daysAway >= RETURN_AFTER_DAYS;
  const hasWhatsNew = opts.whatsNewVersionSeen < WHATS_NEW_VERSION;
  const isBrandNew = !opts.previousLastLogin;

  if (opts.tutorialVersionSeen < TUTORIAL_VERSION) {
    if (isBrandNew) return { kind: 'first' };
    if (stale || hasWhatsNew) return { kind: 'return' };
    return { kind: null, silentAck: true };
  }

  if (hasWhatsNew || stale) return { kind: 'return' };
  return { kind: null };
}
