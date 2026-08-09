import { useEffect, useState, type ReactNode } from 'react';
import { Fingerprint, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SoftCard, PillButton } from '@/components/layout-primitives';
import { SyncCycleLogo } from '@/components/SyncCycleLogo';
import {
  authenticateBiometric,
  isSessionUnlocked,
  unlockSession,
  verifyPin,
  isPlatformAuthenticatorAvailable,
  getStoredCredentialId,
} from '@/utils/appLock';
import { loadUserPreferences } from '@/utils/preferences';

export default function AppLockGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [bioOn, setBioOn] = useState(false);
  const [bioOk, setBioOk] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) {
        setChecking(false);
        setLocked(false);
        return;
      }
      const prefs = await loadUserPreferences(user.uid);
      if (cancelled) return;
      const enabled = prefs.appLock.enabled && !!prefs.appLock.pinHash;
      setPinHash(prefs.appLock.pinHash);
      setBioOn(prefs.appLock.biometricEnabled);
      const platform = await isPlatformAuthenticatorAvailable();
      setBioOk(platform && !!getStoredCredentialId(user.uid));
      if (enabled && !isSessionUnlocked()) {
        setLocked(true);
      } else {
        setLocked(false);
      }
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const unlock = () => {
    unlockSession(30);
    setLocked(false);
    setPin('');
    setError('');
  };

  const tryPin = async () => {
    const ok = await verifyPin(pin, pinHash);
    if (ok) unlock();
    else setError('Wrong PIN');
  };

  const tryBio = async () => {
    if (!user) return;
    const ok = await authenticateBiometric(user.uid);
    if (ok) unlock();
    else setError('Biometric failed — use PIN');
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-5 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!locked) return <>{children}</>;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
      <SyncCycleLogo size={56} className="mb-4 shadow-card" />
      <h1 className="display text-[2rem]">Locked</h1>
      <p className="mt-2 max-w-xs text-center text-[0.875rem] text-muted-foreground">
        Enter your PIN to open SyncCycle.
      </p>
      <SoftCard className="mt-6 w-full max-w-sm space-y-3">
        <div className="flex items-center gap-2 text-[0.75rem] font-bold text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> App Lock
        </div>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 8));
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void tryPin();
          }}
          placeholder="PIN"
          className="h-12 w-full rounded-2xl border border-border bg-surface px-4 text-center text-lg tracking-[0.3em]"
        />
        {error ? <p className="text-center text-[0.75rem] font-semibold text-destructive">{error}</p> : null}
        <PillButton className="w-full" onClick={tryPin}>
          Unlock
        </PillButton>
        {bioOn && bioOk ? (
          <button
            type="button"
            onClick={tryBio}
            className="quiet-ring flex w-full items-center justify-center gap-2 rounded-full py-3 text-[0.8125rem] font-bold text-lavender"
          >
            <Fingerprint className="h-4 w-4" /> Use biometric
          </button>
        ) : null}
      </SoftCard>
    </div>
  );
}
