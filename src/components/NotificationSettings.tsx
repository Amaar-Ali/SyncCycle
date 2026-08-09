import React, { useState, useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import {
  getLastPushError,
  getPushSupportNote,
  getPushStatusSummary,
  isOneSignalConfigured,
  requestNotificationPermission,
  sendLocalTestNotification,
  getNotificationSettings,
  saveNotificationSettings,
  unsubscribeFromPushNotifications,
  type NotificationSettings as PushSettings,
} from '@/services/notificationService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Page, PageHeader, PillButton, SoftCard } from '@/components/layout-primitives';

const NotificationSettings = ({ onBack }: { onBack?: () => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');
  const [optedIn, setOptedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState({
    waterReminders: true,
    logReminders: true,
    selfCareReminders: true,
    cycleReminders: true,
    foregroundTimers: false,
  });

  const refreshStatus = () => {
    const s = getPushStatusSummary();
    setPermissionStatus(s.permission);
    setOptedIn(s.optedIn);
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  useEffect(() => {
    if (!user) return;
    getNotificationSettings(user.uid).then((s) => {
      setSettings({
        waterReminders: s.waterReminders,
        logReminders: s.logReminders,
        selfCareReminders: s.selfCareReminders,
        cycleReminders: s.periodReminders || s.ovulationReminders,
        foregroundTimers: !!s.foregroundTimers,
      });
      refreshStatus();
    });
  }, [user]);

  const handleEnableNotifications = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const subId = await requestNotificationPermission(user.uid);
      refreshStatus();
      if (subId) {
        await saveNotificationSettings(user.uid, {
          enabled: true,
          waterReminders: settings.waterReminders,
          logReminders: settings.logReminders,
          selfCareReminders: settings.selfCareReminders,
          periodReminders: settings.cycleReminders,
          ovulationReminders: settings.cycleReminders,
          foregroundTimers: settings.foregroundTimers,
        });
        toast({
          title: 'Push enabled',
          description:
            'OneSignal subscribed. Schedule reminders in OneSignal Dashboard / Journeys using your tags.',
        });
      } else {
        toast({
          title: 'Could not enable push',
          description:
            getLastPushError() ||
            (!isOneSignalConfigured()
              ? 'Missing VITE_ONESIGNAL_APP_ID in Vercel/build env'
              : getPushSupportNote()),
          variant: 'destructive',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await unsubscribeFromPushNotifications(user.uid);
      await saveNotificationSettings(user.uid, { enabled: false });
      refreshStatus();
      toast({ title: 'Push disabled', description: 'Opted out of OneSignal push on this device.' });
    } finally {
      setBusy(false);
    }
  };

  const handleLocalTest = () => {
    const ok = sendLocalTestNotification();
    toast({
      title: ok ? 'Local test shown' : 'Notifications not enabled',
      description: ok
        ? 'Foreground-only browser Notification API — not closed-app OneSignal push.'
        : 'Enable push permission first.',
      variant: ok ? 'default' : 'destructive',
    });
  };

  const persist = async (next: typeof settings) => {
    setSettings(next);
    if (!user) return;
    const payload: Partial<PushSettings> = {
      enabled: true,
      waterReminders: next.waterReminders,
      logReminders: next.logReminders,
      selfCareReminders: next.selfCareReminders,
      periodReminders: next.cycleReminders,
      ovulationReminders: next.cycleReminders,
      foregroundTimers: next.foregroundTimers,
    };
    try {
      await saveNotificationSettings(user.uid, payload);
      toast({
        title: 'Settings updated',
        description: 'Prefs saved + synced as OneSignal tags for segments.',
      });
    } catch {
      toast({
        title: 'Save failed',
        description: 'Could not write notification settings.',
        variant: 'destructive',
      });
    }
  };

  const toggleSetting = (key: keyof typeof settings) => {
    void persist({ ...settings, [key]: !settings[key] });
  };

  const notSupported = !('Notification' in window);

  const REMINDER_TYPES = [
    [
      'waterReminders',
      'Hydration',
      'Tag: water_reminders — segment in OneSignal Dashboard.',
    ],
    [
      'logReminders',
      'Log reminders',
      'Tag: log_reminders — daily logging nudges via OneSignal.',
    ],
    [
      'selfCareReminders',
      'Self-care / phase check-ins',
      'Tag: selfcare_reminders.',
    ],
    [
      'cycleReminders',
      'Cycle reminders',
      'Tag: cycle_reminders — period / ovulation segments.',
    ],
    [
      'foregroundTimers',
      'Foreground timers (optional)',
      'Honest fallback: only while the app/tab is open. Not real background push.',
    ],
  ] as const;

  return (
    <Page className="max-w-2xl">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> Profile
        </button>
      ) : null}
      <PageHeader
        eyebrow="Reminders"
        title="Stay gently informed"
        lede="OneSignal free web push. No Firebase Blaze. Timers optional and foreground-only."
      />

      <SoftCard className="rise mb-5 !bg-peach-soft/70 border-transparent">
        <p className="text-[0.8125rem] font-bold">How push works</p>
        <p className="mt-1.5 text-[0.75rem] leading-relaxed text-muted-foreground">
          {getPushSupportNote()} Reminder delivery: OneSignal Dashboard, Journeys, or REST API
          (free tier). App syncs preference tags (`water_reminders`, `log_reminders`,
          `selfcare_reminders`, `cycle_reminders`). Firebase Cloud Functions are not required for
          push.
        </p>
      </SoftCard>

      <section className="rise flex items-center justify-between gap-6 border-y border-hairline py-5">
        <div className="min-w-0">
          <p className="text-[0.9375rem]">Browser push</p>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            {notSupported && 'Your browser does not support notifications.'}
            {!notSupported &&
              permissionStatus === 'granted' &&
              (optedIn
                ? 'Permission granted — OneSignal subscribed.'
                : 'Permission granted — tap Enable to finish OneSignal subscribe.')}
            {!notSupported &&
              permissionStatus === 'denied' &&
              'Notifications are blocked — reset in browser settings.'}
            {!notSupported &&
              permissionStatus === 'default' &&
              'Notifications are not enabled yet.'}
          </p>
        </div>
        {!notSupported && permissionStatus !== 'denied' ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <PillButton
              onClick={handleEnableNotifications}
              disabled={busy}
              className="h-9 px-5 text-[0.8125rem]"
            >
              {busy ? 'Working…' : optedIn ? 'Refresh' : 'Enable push'}
            </PillButton>
            {optedIn ? (
              <button
                type="button"
                onClick={handleDisable}
                disabled={busy}
                className="quiet-ring text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
              >
                Disable
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {permissionStatus === 'granted' ? (
        <>
          <section className="mt-12">
            <p className="eyebrow mb-4">Reminder types</p>
            <ul>
              {REMINDER_TYPES.map(([key, title, note]) => (
                <li
                  key={key}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-hairline py-5"
                >
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem]">{title}</span>
                    <span className="mt-1 block text-[0.75rem] text-muted-foreground">{note}</span>
                  </span>
                  <Switch checked={settings[key]} onCheckedChange={() => toggleSetting(key)} />
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleLocalTest}
              className="quiet-ring text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline"
            >
              Local notification test (foreground only)
            </button>
          </section>
        </>
      ) : null}

      <p className="mt-14 max-w-md text-[0.8125rem] leading-relaxed text-muted-foreground">
        Set <code className="text-[0.75rem]">VITE_ONESIGNAL_APP_ID</code> from OneSignal → Settings →
        Keys & IDs. Web settings: <strong>Custom Code</strong>. Site URL must include
        sync-cycle.vercel.app (and studycbse.vercel.app if used). SW path in app:
        <code className="text-[0.75rem]">/onesignal/OneSignalSDKWorker.js</code>.
        Site URL must match this site exactly. Send tests from Dashboard → Messages → New Push.
      </p>
    </Page>
  );
};

export default NotificationSettings;
