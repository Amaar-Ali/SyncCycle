/**
 * Firebase Cloud Functions.
 *
 * Push / reminders: DEPRECATED for this app — OneSignal (free) replaces FCM sending.
 * Keep `syncUserAccessMirrors` if you still deploy functions for RTDB chat rules.
 * Do NOT depend on `sendTestPush` / `sendScheduledReminders` (need Blaze; unused by web app).
 */
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';

admin.initializeApp();

const db = admin.firestore();
const rtdb = admin.database();
/** @deprecated App uses OneSignal for web push — FCM multicast left for legacy only. */
const messaging = admin.messaging();

type ReminderKind = 'water' | 'log' | 'selfcare';

const TEMPLATES: Record<ReminderKind, { title: string; bodies: string[] }> = {
  water: {
    title: 'Hydration reminder',
    bodies: [
      'Time to drink some water. Stay hydrated.',
      'Hydration check — have you had water recently?',
      'Keep that water bottle handy.',
    ],
  },
  log: {
    title: 'Daily log reminder',
    bodies: [
      'Time to log your symptoms and mood for today.',
      "Don't forget to track your cycle today.",
      'Quick check-in: how are you feeling today?',
    ],
  },
  selfcare: {
    title: 'Self-care reminder',
    bodies: [
      'Take a moment to breathe and relax.',
      'Remember to stretch and move around.',
      'Time for a short self-care break.',
    ],
  },
};

function pickBody(kind: ReminderKind): string {
  const list = TEMPLATES[kind].bodies;
  return list[Math.floor(Math.random() * list.length)];
}

function collectTokens(data: admin.firestore.DocumentData | undefined): string[] {
  if (!data) return [];
  const tokens = new Set<string>();
  if (typeof data.fcmToken === 'string' && data.fcmToken) tokens.add(data.fcmToken);
  if (Array.isArray(data.fcmTokens)) {
    for (const t of data.fcmTokens) {
      if (typeof t === 'string' && t) tokens.add(t);
    }
  }
  return [...tokens];
}

async function sendToTokens(
  tokens: string[],
  title: string,
  body: string,
  tag: string,
): Promise<number> {
  if (!tokens.length) return 0;
  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: { tag, url: '/' },
    webpush: {
      notification: {
        title,
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag,
      },
      fcmOptions: { link: '/' },
    },
  });
  return res.successCount;
}

/** Mirror Firestore isAdmin / chatAccess into RTDB for chat rules. */
export const syncUserAccessMirrors = onDocumentWritten('users/{uid}', async (event) => {
  const uid = event.params.uid as string;
  const after = event.data?.after;
  if (!after?.exists) {
    await Promise.all([
      rtdb.ref(`userChatAccess/${uid}`).remove().catch(() => undefined),
      rtdb.ref(`userAdmin/${uid}`).remove().catch(() => undefined),
    ]);
    return;
  }
  const data = after.data() || {};
  const isAdmin = data.isAdmin === true;
  const chatAccess = isAdmin || data.chatAccess === true;
  await Promise.all([
    rtdb.ref(`userAdmin/${uid}`).set(isAdmin),
    rtdb.ref(`userChatAccess/${uid}`).set(chatAccess),
  ]);
});

/**
 * @deprecated Use OneSignal Dashboard test push instead (no Blaze).
 * Callable FCM test — left undeployed / unused by the Vite app.
 */
export const sendTestPush = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }
  const uid = request.auth.uid;
  const snap = await db.doc(`users/${uid}`).get();
  const tokens = collectTokens(snap.data());
  if (!tokens.length) {
    throw new HttpsError(
      'failed-precondition',
      'No FCM token on file. Enable push in the app first (Android Chrome PWA / installed iOS PWA 16.4+).',
    );
  }
  const title = 'SyncCycle test push';
  const body = 'If you see this, real FCM delivery is working.';
  const sent = await sendToTokens(tokens, title, body, 'test');
  return { sent, tokenCount: tokens.length };
});

/**
 * @deprecated Prefer OneSignal Dashboard / Journeys + tags (water_reminders, log_reminders, selfcare_reminders).
 * Scheduled FCM reminders — requires Blaze; unused by the Vite app.
 */
export const sendScheduledReminders = onSchedule('every 15 minutes', async () => {
  const usersSnap = await db
    .collection('users')
    .where('notificationsEnabled', '==', true)
    .get();

  const now = new Date();
  let sent = 0;

  for (const doc of usersSnap.docs) {
    const data = doc.data();
    const tokens = collectTokens(data);
    if (!tokens.length) continue;

    const settings = {
      enabled: true,
      waterReminders: true,
      waterInterval: 120,
      logReminders: true,
      logReminderTime: '20:00',
      selfCareReminders: true,
      selfCareInterval: 4,
      ...(data.notificationSettings || {}),
    };

    if (!settings.enabled) continue;

    const last = (data.fcmReminderState || {}) as Record<string, string | number>;

    // Water
    if (settings.waterReminders) {
      const intervalMs = (Number(settings.waterInterval) || 120) * 60 * 1000;
      const lastAt = Number(last.waterAt || 0);
      if (!lastAt || Date.now() - lastAt >= intervalMs) {
        sent += await sendToTokens(
          tokens,
          TEMPLATES.water.title,
          pickBody('water'),
          'water',
        );
        last.waterAt = Date.now();
      }
    }

    // Daily log at HH:MM (UTC window ±15 min — users should store local prefs carefully)
    if (settings.logReminders && settings.logReminderTime) {
      const [h, m] = String(settings.logReminderTime).split(':').map(Number);
      const minsNow = now.getUTCHours() * 60 + now.getUTCMinutes();
      const minsTarget = (h || 0) * 60 + (m || 0);
      const dayKey = now.toISOString().slice(0, 10);
      if (Math.abs(minsNow - minsTarget) < 15 && last.logDay !== dayKey) {
        sent += await sendToTokens(tokens, TEMPLATES.log.title, pickBody('log'), 'log');
        last.logDay = dayKey;
      }
    }

    // Self-care
    if (settings.selfCareReminders) {
      const intervalMs = (Number(settings.selfCareInterval) || 4) * 60 * 60 * 1000;
      const lastAt = Number(last.selfCareAt || 0);
      if (!lastAt || Date.now() - lastAt >= intervalMs) {
        sent += await sendToTokens(
          tokens,
          TEMPLATES.selfcare.title,
          pickBody('selfcare'),
          'selfcare',
        );
        last.selfCareAt = Date.now();
      }
    }

    await doc.ref.set({ fcmReminderState: last }, { merge: true });
  }

  logger.info(`Scheduled reminders sent: ${sent}`);
});
