import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  DEFAULT_PREFERENCES,
  UserPreferences,
  ThemePreference,
  AppLockSettings,
} from '@/types/preferences';

const localKey = (uid: string) => `synccycle_prefs_${uid}`;

export function mergePreferences(partial?: Partial<UserPreferences> | null): UserPreferences {
  if (!partial) {
    return {
      ...DEFAULT_PREFERENCES,
      appLock: { ...DEFAULT_PREFERENCES.appLock },
      reminders: { ...DEFAULT_PREFERENCES.reminders },
      shareDefaults: { ...DEFAULT_PREFERENCES.shareDefaults },
    };
  }
  const legacyOnboarded = partial.onboardingCompleted === true;
  const tutorialVersionSeen =
    typeof partial.tutorialVersionSeen === 'number'
      ? partial.tutorialVersionSeen
      : legacyOnboarded
        ? 1
        : DEFAULT_PREFERENCES.tutorialVersionSeen;
  const whatsNewVersionSeen =
    typeof partial.whatsNewVersionSeen === 'number'
      ? partial.whatsNewVersionSeen
      : DEFAULT_PREFERENCES.whatsNewVersionSeen;

  return {
    theme: partial.theme ?? DEFAULT_PREFERENCES.theme,
    newHereMode: partial.newHereMode ?? DEFAULT_PREFERENCES.newHereMode,
    tutorialVersionSeen,
    whatsNewVersionSeen,
    lastActiveAt: partial.lastActiveAt,
    onboardingCompleted: partial.onboardingCompleted ?? legacyOnboarded,
    appLock: { ...DEFAULT_PREFERENCES.appLock, ...partial.appLock },
    reminders: { ...DEFAULT_PREFERENCES.reminders, ...partial.reminders },
    shareDefaults: { ...DEFAULT_PREFERENCES.shareDefaults, ...partial.shareDefaults },
    updatedAt: partial.updatedAt,
  };
}

export function loadLocalPreferences(uid: string): UserPreferences {
  try {
    const raw = localStorage.getItem(localKey(uid));
    if (!raw) return mergePreferences(null);
    return mergePreferences(JSON.parse(raw));
  } catch {
    return mergePreferences(null);
  }
}

export function saveLocalPreferences(uid: string, prefs: UserPreferences) {
  localStorage.setItem(localKey(uid), JSON.stringify(prefs));
}

/** Load from users/{uid}.preferences, fall back to local + legacy notificationSettings. */
export async function loadUserPreferences(uid: string): Promise<UserPreferences> {
  const local = loadLocalPreferences(uid);
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    const fromUser = userSnap.exists() ? (userSnap.data()?.preferences as Partial<UserPreferences> | undefined) : undefined;

    let fromNotif: Partial<UserPreferences['reminders']> | undefined;
    try {
      const notifSnap = await getDoc(doc(db, 'notificationSettings', uid));
      if (notifSnap.exists()) {
        const d = notifSnap.data();
        fromNotif = {
          period: d.period,
          hydration: d.hydration,
          mood: d.mood,
          symptoms: d.symptoms,
          connections: d.connections,
          frequency: d.frequency,
          quietHours: d.quietHours,
          browserNotifications: d.browserNotifications,
          log: d.log ?? d.mood,
          cycle: d.cycle ?? d.period,
          selfCare: d.selfCare,
        };
      }
    } catch {
      /* permission / offline */
    }

    const merged = mergePreferences({
      ...local,
      ...fromUser,
      reminders: {
        ...local.reminders,
        ...fromNotif,
        ...fromUser?.reminders,
      },
      appLock: {
        ...local.appLock,
        ...fromUser?.appLock,
      },
    });
    saveLocalPreferences(uid, merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: UserPreferences,
): Promise<void> {
  const next = { ...prefs, updatedAt: new Date().toISOString() };
  saveLocalPreferences(uid, next);
  try {
    await setDoc(
      doc(db, 'users', uid),
      { preferences: next },
      { merge: true },
    );
  } catch (e) {
    console.warn('Cloud preferences sync limited; saved locally.', e);
  }
  // Keep notificationSettings in sync for existing reminder services
  try {
    await setDoc(
      doc(db, 'notificationSettings', uid),
      {
        ...next.reminders,
        period: next.reminders.period,
        hydration: next.reminders.hydration ?? false,
      },
      { merge: true },
    );
  } catch {
    /* optional */
  }
}

export async function patchPreferences(
  uid: string,
  patch: Partial<UserPreferences>,
): Promise<UserPreferences> {
  const current = await loadUserPreferences(uid);
  const next = mergePreferences({
    ...current,
    ...patch,
    appLock: { ...current.appLock, ...patch.appLock },
    reminders: { ...current.reminders, ...patch.reminders },
    shareDefaults: { ...current.shareDefaults, ...patch.shareDefaults },
  });
  await saveUserPreferences(uid, next);
  return next;
}

/** Device-level key for FOUC / pre-auth paint. Prefer light when unset. */
export const THEME_STORAGE_KEY = 'synccycle_theme';

export function applyThemeClass(theme: ThemePreference) {
  const root = document.documentElement;
  const wantDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', wantDark);
  root.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode */
  }
}

export function applyAppLockLocal(uid: string, appLock: AppLockSettings) {
  const prefs = loadLocalPreferences(uid);
  prefs.appLock = appLock;
  saveLocalPreferences(uid, prefs);
}
