/**
 * OneSignal Web SDK v16 (react-onesignal) — free-tier web push.
 * Replaces Firebase Cloud Messaging / Cloud Functions for reminders.
 */
import OneSignal from 'react-onesignal';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';

const APP_ID = (import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined)?.trim() || '';

/**
 * Dedicated OneSignal worker (subdirectory scope) so VitePWA `/sw.js` keeps root scope.
 * Root `/OneSignalSDKWorker.js` + Workbox `importScripts` OneSignal remain as fallbacks on disk.
 * Docs: https://documentation.onesignal.com/docs/onesignal-service-worker
 */
const SERVICE_WORKER_PATH = 'onesignal/OneSignalSDKWorker.js';
const SERVICE_WORKER_PARAM = { scope: '/onesignal/' } as const;

let initPromise: Promise<boolean> | null = null;
let initialized = false;
/** Last human-readable subscribe/init error for UI toasts */
let lastPushError: string | null = null;

export function isOneSignalConfigured(): boolean {
  return APP_ID.length > 0;
}

export function getLastPushError(): string | null {
  return lastPushError;
}

export function getPushSupportNote(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  if (isIOS) {
    return 'iOS: push only works when SyncCycle is added to Home Screen (Safari PWA, iOS 16.4+).';
  }
  return 'Works best on Android Chrome PWA / installed desktop Chromium. Safari desktop is limited.';
}

function logOs(...args: unknown[]) {
  console.info('[OneSignal]', ...args);
}

function logOsErr(...args: unknown[]) {
  console.error('[OneSignal]', ...args);
}

async function waitForOptIn(timeoutMs = 12000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      if (OneSignal.User.PushSubscription.optedIn && OneSignal.User.PushSubscription.id) {
        return true;
      }
      if (OneSignal.User.PushSubscription.optedIn) {
        // id can lag a tick after optedIn
        await new Promise((r) => setTimeout(r, 200));
        if (OneSignal.User.PushSubscription.optedIn) return true;
      }
    } catch {
      /* SDK not ready */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  try {
    return !!OneSignal.User.PushSubscription.optedIn;
  } catch {
    return false;
  }
}

export async function initializeOneSignal(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!isOneSignalConfigured()) {
    lastPushError = 'Missing VITE_ONESIGNAL_APP_ID in build env';
    console.warn('[OneSignal] Missing VITE_ONESIGNAL_APP_ID — push disabled');
    return false;
  }
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      if (!OneSignal.Notifications.isPushSupported()) {
        lastPushError = 'Push not supported in this browser';
        console.warn('[OneSignal] push not supported in this browser');
        return false;
      }

      try {
        OneSignal.Debug.setLogLevel('warn');
      } catch {
        /* optional */
      }

      await OneSignal.init({
        appId: APP_ID,
        allowLocalhostAsSecureOrigin: true,
        serviceWorkerPath: SERVICE_WORKER_PATH,
        serviceWorkerParam: SERVICE_WORKER_PARAM,
        // App prompts via NotificationSettings / NotificationPrompt — not auto-slidedown
        autoRegister: false,
        autoResubscribe: true,
        welcomeNotification: { disable: true },
      });

      initialized = true;
      logOs('init ok', {
        appIdPrefix: `${APP_ID.slice(0, 8)}…`,
        sw: SERVICE_WORKER_PATH,
        scope: SERVICE_WORKER_PARAM.scope,
        permission: OneSignal.Notifications.permissionNative,
      });
      return true;
    } catch (error) {
      lastPushError = error instanceof Error ? error.message : String(error);
      logOsErr('init failed:', error);
      initPromise = null;
      return false;
    }
  })();

  return initPromise;
}

/** Link Firebase Auth uid as OneSignal External User Id (Audience → External ID). */
export async function linkExternalUserId(uid: string): Promise<void> {
  const ok = await initializeOneSignal();
  if (!ok || !uid) return;
  try {
    await OneSignal.login(uid);
    logOs('login external id', uid.slice(0, 8) + '…');
  } catch (error) {
    logOsErr('login failed:', error);
  }
}

export async function unlinkExternalUserId(): Promise<void> {
  if (!initialized) return;
  try {
    await OneSignal.logout();
  } catch (error) {
    console.warn('[OneSignal] logout failed:', error);
  }
}

export function isPushOptedIn(): boolean {
  if (!initialized) return false;
  try {
    return !!OneSignal.User.PushSubscription.optedIn;
  } catch {
    return false;
  }
}

/** OneSignal subscription id when opted in; null otherwise. */
export function getPushSubscriptionId(): string | null {
  if (!initialized || !isPushOptedIn()) return null;
  try {
    return OneSignal.User.PushSubscription.id || 'onesignal-subscribed';
  } catch {
    return 'onesignal-subscribed';
  }
}

export function getNativePermission(): NotificationPermission {
  if (typeof Notification === 'undefined') return 'default';
  if (initialized) {
    try {
      return OneSignal.Notifications.permissionNative;
    } catch {
      /* fall through */
    }
  }
  return Notification.permission;
}

/**
 * Prompt + subscribe. Links External User Id to Firebase uid.
 * Returns true when opted in (or already subscribed).
 */
export async function subscribeUserToPush(userId: string): Promise<boolean> {
  lastPushError = null;
  if (!userId) {
    lastPushError = 'Not signed in';
    return false;
  }
  if (!isOneSignalConfigured()) {
    lastPushError = 'Missing VITE_ONESIGNAL_APP_ID in build env';
    logOsErr(lastPushError);
    return false;
  }

  const ok = await initializeOneSignal();
  if (!ok) {
    lastPushError = lastPushError || 'OneSignal init failed';
    return false;
  }

  try {
    await OneSignal.login(userId);

    if (OneSignal.User.PushSubscription.optedIn && OneSignal.User.PushSubscription.id) {
      logOs('already subscribed', OneSignal.User.PushSubscription.id);
      await markLinked(userId);
      return true;
    }

    const permissionBefore = OneSignal.Notifications.permissionNative;
    logOs('subscribe start', { permissionBefore, optedIn: OneSignal.User.PushSubscription.optedIn });

    if (permissionBefore === 'denied') {
      lastPushError =
        'Notification permission blocked. Reset site permissions in the browser, then try again.';
      logOsErr(lastPushError);
      return false;
    }

    // Native permission (v16). May already be granted from a prior visit.
    let granted = permissionBefore === 'granted';
    if (!granted) {
      granted = await OneSignal.Notifications.requestPermission();
      logOs('requestPermission result', granted, OneSignal.Notifications.permissionNative);
    }

    if (!granted && OneSignal.Notifications.permissionNative !== 'granted') {
      // Soft fallback: OneSignal slidedown when native stayed default
      if (OneSignal.Notifications.permissionNative === 'default') {
        try {
          await OneSignal.Slidedown.promptPush();
          await waitForOptIn(8000);
        } catch (e) {
          logOs('slidedown skipped/failed', e);
        }
      }
    }

    if (OneSignal.Notifications.permissionNative === 'denied') {
      lastPushError =
        'Notification permission denied. Allow notifications for this site, then Enable push again.';
      logOsErr(lastPushError);
      return false;
    }

    if (!OneSignal.User.PushSubscription.optedIn) {
      await OneSignal.User.PushSubscription.optIn();
      logOs('optIn called');
    }

    const optedIn = await waitForOptIn();
    const subId = OneSignal.User.PushSubscription.id;
    logOs('subscribe result', {
      optedIn,
      subId,
      permission: OneSignal.Notifications.permissionNative,
      token: OneSignal.User.PushSubscription.token ? 'present' : 'missing',
    });

    if (!optedIn) {
      lastPushError =
        OneSignal.Notifications.permissionNative !== 'granted'
          ? 'Permission not granted — cannot subscribe.'
          : 'Permission granted but OneSignal subscription not created. Check site URL in OneSignal Web settings matches this domain.';
      logOsErr(lastPushError);
      return false;
    }

    await markLinked(userId);
    return true;
  } catch (error) {
    lastPushError = error instanceof Error ? error.message : String(error);
    logOsErr('subscribe failed:', error);
    return false;
  }
}

async function markLinked(userId: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId), {
    oneSignalLinked: true,
    notificationsEnabled: true,
    pushProvider: 'onesignal',
    lastPushSubscribeAt: new Date().toISOString(),
  }).catch((e) => console.warn('[OneSignal] Could not mark oneSignalLinked on user:', e));
}

export async function optOutOfPush(userId?: string): Promise<void> {
  const ok = await initializeOneSignal();
  if (!ok) return;
  try {
    await OneSignal.User.PushSubscription.optOut();
    if (userId) {
      await updateDoc(doc(db, 'users', userId), {
        notificationsEnabled: false,
        lastPushOptOutAt: new Date().toISOString(),
      }).catch(() => undefined);
    }
  } catch (error) {
    console.warn('[OneSignal] optOut failed:', error);
  }
}

/** Tags for OneSignal Dashboard / Journeys segments (free tier). Values must be strings. */
export type ReminderTagInput = {
  enabled?: boolean;
  waterReminders?: boolean;
  logReminders?: boolean;
  selfCareReminders?: boolean;
  periodReminders?: boolean;
  ovulationReminders?: boolean;
  frequency?: string;
};

export async function syncReminderTags(tags: ReminderTagInput): Promise<void> {
  const ok = await initializeOneSignal();
  if (!ok) return;
  try {
    const payload: Record<string, string> = {};
    if (tags.enabled !== undefined) {
      payload.notifications_enabled = tags.enabled ? 'true' : 'false';
    }
    if (tags.waterReminders !== undefined) {
      payload.water_reminders = tags.waterReminders ? 'true' : 'false';
    }
    if (tags.logReminders !== undefined) {
      payload.log_reminders = tags.logReminders ? 'true' : 'false';
    }
    if (tags.selfCareReminders !== undefined) {
      payload.selfcare_reminders = tags.selfCareReminders ? 'true' : 'false';
    }
    if (tags.periodReminders !== undefined || tags.ovulationReminders !== undefined) {
      const cycle = !!tags.periodReminders || !!tags.ovulationReminders;
      payload.cycle_reminders = cycle ? 'true' : 'false';
    }
    if (tags.frequency) {
      payload.reminder_frequency = String(tags.frequency);
    }
    if (Object.keys(payload).length) {
      OneSignal.User.addTags(payload);
    }
  } catch (error) {
    console.warn('[OneSignal] addTags failed:', error);
  }
}

/** After auth: init + external id; quietly keep subscription if already granted. */
export async function ensureOneSignalForUser(userId: string): Promise<void> {
  if (!userId || !isOneSignalConfigured()) return;
  const ok = await initializeOneSignal();
  if (!ok) return;
  await linkExternalUserId(userId);
  if (getNativePermission() === 'granted' && !isPushOptedIn()) {
    try {
      await OneSignal.User.PushSubscription.optIn();
      await waitForOptIn(5000);
      logOs('re-optIn after grant', {
        optedIn: OneSignal.User.PushSubscription.optedIn,
        subId: OneSignal.User.PushSubscription.id,
      });
    } catch (e) {
      logOsErr('quiet optIn failed:', e);
    }
  }
}
