import { useEffect, useState } from 'react';
import { ChevronLeft, Fingerprint, KeyRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import {
  hashPin,
  isPlatformAuthenticatorAvailable,
  registerBiometric,
  lockSession,
} from '@/utils/appLock';
import { loadUserPreferences, patchPreferences } from '@/utils/preferences';
import { AppLockSettings as AppLockType } from '@/types/preferences';
import { cn } from '@/lib/utils';

interface Props {
  onBack: () => void;
}

export default function AppLockSettings({ onBack }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [lock, setLock] = useState<AppLockType | null>(null);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadUserPreferences(user.uid).then((p) => setLock(p.appLock));
    isPlatformAuthenticatorAvailable().then(setBioAvailable);
  }, [user]);

  const persist = async (next: AppLockType) => {
    if (!user) return;
    setSaving(true);
    try {
      await patchPreferences(user.uid, { appLock: next });
      setLock(next);
      toast({ title: 'App Lock updated' });
    } catch {
      toast({ title: 'Could not save', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const enableWithPin = async () => {
    if (pin.length < 4 || pin.length > 8 || !/^\d+$/.test(pin)) {
      toast({
        title: 'Invalid PIN',
        description: 'Use 4–8 digits.',
        variant: 'destructive',
      });
      return;
    }
    if (pin !== pin2) {
      toast({ title: 'PINs do not match', variant: 'destructive' });
      return;
    }
    const pinHash = await hashPin(pin);
    await persist({
      enabled: true,
      pinHash,
      biometricEnabled: lock?.biometricEnabled || false,
      unlockedUntil: null,
    });
    setPin('');
    setPin2('');
  };

  const disable = async () => {
    await persist({
      enabled: false,
      pinHash: null,
      biometricEnabled: false,
      unlockedUntil: null,
    });
    lockSession();
  };

  const toggleBio = async () => {
    if (!user || !lock?.enabled) return;
    if (!lock.biometricEnabled) {
      const ok = await registerBiometric(user.uid);
      if (!ok) {
        toast({
          title: 'Biometric unavailable',
          description: 'PIN still works. Platform authenticator not available here.',
        });
        return;
      }
      await persist({ ...lock, biometricEnabled: true });
    } else {
      await persist({ ...lock, biometricEnabled: false });
    }
  };

  if (!lock) {
    return (
      <Page>
        <p className="text-muted-foreground">Loading…</p>
      </Page>
    );
  }

  return (
    <Page>
      <button
        type="button"
        onClick={onBack}
        className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Profile
      </button>
      <PageHeader
        eyebrow="App Lock"
        title="Keep the app private"
        lede="PIN is hashed on-device. Biometrics only where the browser supports them."
      />

      <SoftCard className="rise mb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-primary" />
            <div>
              <p className="font-bold">Lock enabled</p>
              <p className="text-[0.75rem] text-muted-foreground">
                {lock.enabled ? 'Required after idle / reload' : 'Off'}
              </p>
            </div>
          </div>
          {lock.enabled ? (
            <button
              type="button"
              onClick={disable}
              disabled={saving}
              className="text-[0.75rem] font-bold text-destructive"
            >
              Turn off
            </button>
          ) : null}
        </div>
      </SoftCard>

      {!lock.enabled ? (
        <SoftCard className="rise mb-4 space-y-3">
          <p className="text-[0.9rem] font-bold">Set PIN</p>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            placeholder="4–8 digits"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            className="h-12 w-full rounded-2xl border border-border bg-surface px-4 text-[0.9rem]"
          />
          <input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            placeholder="Confirm PIN"
            value={pin2}
            onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 8))}
            className="h-12 w-full rounded-2xl border border-border bg-surface px-4 text-[0.9rem]"
          />
          <PillButton disabled={saving} onClick={enableWithPin} className="w-full">
            Enable App Lock
          </PillButton>
        </SoftCard>
      ) : (
        <SoftCard className="rise mb-4">
          <button
            type="button"
            onClick={toggleBio}
            disabled={!bioAvailable || saving}
            className="flex w-full items-center justify-between gap-3 text-left disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <Fingerprint className="h-5 w-5 text-lavender" />
              <div>
                <p className="font-bold">Biometric unlock</p>
                <p className="text-[0.75rem] text-muted-foreground">
                  {bioAvailable
                    ? lock.biometricEnabled
                      ? 'On — falls back to PIN'
                      : 'Available on this device'
                    : 'Not supported here — PIN only'}
                </p>
              </div>
            </div>
            <span
              className={cn(
                'relative h-7 w-12 rounded-full',
                lock.biometricEnabled ? 'bg-primary' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all',
                  lock.biometricEnabled ? 'left-5' : 'left-0.5',
                )}
              />
            </span>
          </button>
        </SoftCard>
      )}
    </Page>
  );
}
