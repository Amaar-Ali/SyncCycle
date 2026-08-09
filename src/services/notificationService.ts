/**
 * Reminder prefs + optional foreground timers.
 * Real closed-app push = OneSignal (see oneSignalService). Not Firebase Cloud Functions.
 */
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  ensureOneSignalForUser,
  getLastPushError,
  getNativePermission,
  getPushSubscriptionId,
  getPushSupportNote,
  isOneSignalConfigured,
  isPushOptedIn,
  optOutOfPush,
  subscribeUserToPush,
  syncReminderTags,
} from './oneSignalService';

export { getLastPushError, getPushSupportNote, isOneSignalConfigured };

export interface NotificationSettings {
  enabled: boolean;
  waterReminders: boolean;
  waterInterval: number; // minutes
  logReminders: boolean;
  logReminderTime: string; // HH:MM
  selfCareReminders: boolean;
  selfCareInterval: number; // hours
  periodReminders: boolean;
  ovulationReminders: boolean;
  /** Optional foreground-only timer fallback (honest: needs app open / awake) */
  foregroundTimers: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  waterReminders: true,
  waterInterval: 120,
  logReminders: true,
  logReminderTime: '20:00',
  selfCareReminders: true,
  selfCareInterval: 4,
  periodReminders: true,
  ovulationReminders: true,
  foregroundTimers: false,
};

/** Request permission + OneSignal subscribe; link External User Id = Firebase uid. */
export const requestNotificationPermission = async (
  userId: string,
): Promise<string | null> => {
  try {
    if (typeof window === 'undefined') return null;
    if (!('Notification' in window)) {
      console.warn('Notifications API not available');
      return null;
    }
    if (!isOneSignalConfigured()) {
      console.error('Missing VITE_ONESIGNAL_APP_ID — set it in .env.local');
      return null;
    }

    const ok = await subscribeUserToPush(userId);
    if (!ok) {
      console.error('[OneSignal] subscribe failed:', getLastPushError());
      return null;
    }
    return getPushSubscriptionId() || 'onesignal-subscribed';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return null;
  }
};

export const subscribeToPushNotifications = async (
  userId: string,
  _email?: string,
): Promise<boolean> => {
  const id = await requestNotificationPermission(userId);
  return !!id;
};

export const unsubscribeFromPushNotifications = async (userId: string): Promise<void> => {
  await optOutOfPush(userId);
  stopForegroundTimerFallback();
};

/** No-op kept for old imports — FCM foreground listener removed (OneSignal handles display). */
export const setupForegroundMessageListener = (
  _callback: (payload: unknown) => void,
) => {
  return () => undefined;
};

export const saveNotificationSettings = async (
  userId: string,
  settings: Partial<NotificationSettings>,
): Promise<void> => {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  await updateDoc(doc(db, 'users', userId), {
    notificationSettings: merged,
    notificationSettingsUpdated: new Date().toISOString(),
    notificationsEnabled: !!merged.enabled,
  });

  await syncReminderTags({
    enabled: merged.enabled,
    waterReminders: merged.waterReminders,
    logReminders: merged.logReminders,
    selfCareReminders: merged.selfCareReminders,
    periodReminders: merged.periodReminders,
    ovulationReminders: merged.ovulationReminders,
  });

  if (merged.foregroundTimers && merged.enabled) {
    startForegroundTimerFallback(merged);
  } else {
    stopForegroundTimerFallback();
  }
};

export const getNotificationSettings = async (
  userId: string,
): Promise<NotificationSettings> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    const data = userDoc.data();
    return {
      ...DEFAULT_SETTINGS,
      ...(data?.notificationSettings || {}),
    };
  } catch (error) {
    console.error('Error getting notification settings:', error);
    return DEFAULT_SETTINGS;
  }
};

/**
 * @deprecated FCM Cloud Functions test — Blaze not required; use OneSignal Dashboard → Messages → New Push.
 */
export const sendTestPushViaFunctions = async (): Promise<{
  ok: boolean;
  message: string;
}> => {
  return {
    ok: false,
    message:
      'FCM Cloud Functions push is deprecated. Send a test from OneSignal Dashboard (Audience → subscribed users / External ID).',
  };
};

/** Local Notification API smoke test (not server push — honest label in UI). */
export const sendLocalTestNotification = (): boolean => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }
  new Notification('SyncCycle local test', {
    body: 'Foreground-only browser Notification API test — not OneSignal closed-app push.',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'local-test',
  });
  return true;
};

export function getPushStatusSummary(): {
  permission: NotificationPermission;
  optedIn: boolean;
  configured: boolean;
} {
  return {
    permission: getNativePermission(),
    optedIn: isPushOptedIn(),
    configured: isOneSignalConfigured(),
  };
}

/** Quiet re-link after login when permission already granted. */
export async function refreshPushSubscription(userId: string): Promise<void> {
  await ensureOneSignalForUser(userId);
}

// --- Optional foreground-only timer fallback (labeled honestly in UI) ---
let notificationCheckInterval: ReturnType<typeof setInterval> | null = null;

export const startForegroundTimerFallback = (settings: NotificationSettings) => {
  stopForegroundTimerFallback();
  if (!settings.enabled || !settings.foregroundTimers) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  notificationCheckInterval = setInterval(() => {
    checkForegroundReminders(settings);
  }, 60 * 1000);
  checkForegroundReminders(settings);
};

/** @deprecated Use startForegroundTimerFallback — name kept for callers */
export const scheduleLocalNotifications = startForegroundTimerFallback;

export const stopForegroundTimerFallback = () => {
  if (notificationCheckInterval) {
    clearInterval(notificationCheckInterval);
    notificationCheckInterval = null;
  }
};

export const stopAllNotifications = stopForegroundTimerFallback;

const checkForegroundReminders = (settings: NotificationSettings) => {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  if (settings.waterReminders) {
    const lastWaterReminder = localStorage.getItem('lastWaterReminder');
    const waterIntervalMs = settings.waterInterval * 60 * 1000;
    if (!lastWaterReminder || Date.now() - parseInt(lastWaterReminder, 10) >= waterIntervalMs) {
      showForegroundNotification('water');
      localStorage.setItem('lastWaterReminder', Date.now().toString());
    }
  }

  if (settings.logReminders && settings.logReminderTime) {
    const [targetHour, targetMinute] = settings.logReminderTime.split(':').map(Number);
    const lastLogReminder = localStorage.getItem('lastLogReminder');
    const today = now.toDateString();
    if (
      currentHour === targetHour &&
      currentMinute === targetMinute &&
      lastLogReminder !== today
    ) {
      showForegroundNotification('log');
      localStorage.setItem('lastLogReminder', today);
    }
  }

  if (settings.selfCareReminders) {
    const lastSelfCareReminder = localStorage.getItem('lastSelfCareReminder');
    const selfCareIntervalMs = settings.selfCareInterval * 60 * 60 * 1000;
    if (
      !lastSelfCareReminder ||
      Date.now() - parseInt(lastSelfCareReminder, 10) >= selfCareIntervalMs
    ) {
      showForegroundNotification('selfcare');
      localStorage.setItem('lastSelfCareReminder', Date.now().toString());
    }
  }
};

const showForegroundNotification = (type: string) => {
  const message = getRandomNotificationMessage(type);
  if (Notification.permission !== 'granted') return;
  new Notification(message.title, {
    body: message.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: type,
  });
};

const getRandomNotificationMessage = (type: string) => {
  const messages = NOTIFICATION_TEMPLATES[type as keyof typeof NOTIFICATION_TEMPLATES];
  if (!messages) return { title: 'Reminder', body: 'Time to check in!' };
  const body = messages.messages[Math.floor(Math.random() * messages.messages.length)];
  return { title: messages.title, body };
};

export const NOTIFICATION_TEMPLATES = {
  water: {
    title: 'Hydration reminder',
    messages: [
      'Time to drink some water. Stay hydrated.',
      'Your body needs water — take a sip.',
      'Hydration check! Have you had water recently?',
      'Keep that water bottle handy.',
    ],
  },
  log: {
    title: 'Daily log reminder',
    messages: [
      'Time to log your symptoms and mood for today!',
      "Don't forget to track your cycle today.",
      'Quick check-in: How are you feeling today?',
      'Log your daily symptoms to track patterns.',
    ],
  },
  selfcare: {
    title: 'Self-care reminder',
    messages: [
      'Take a moment to breathe and relax.',
      'Remember to stretch and move around.',
      'Time for a self-care break — you deserve it.',
      'Check in with yourself — how are you feeling?',
    ],
  },
  period: {
    title: 'Period reminder',
    messages: [
      'Your period is expected to start in 3 days',
      'Your period is expected to start tomorrow',
      'Your period is expected to start today',
    ],
  },
  ovulation: {
    title: 'Ovulation window',
    messages: [
      "You're entering your fertile window",
      'Ovulation is expected in the next few days',
      "You're in your ovulation phase",
    ],
  },
};
