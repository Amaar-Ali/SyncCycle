import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  loadLocalPreferences,
  loadUserPreferences,
  patchPreferences,
} from '@/utils/preferences';

const LEGACY_KEY = 'synccycle_new_here';

/**
 * New Here mode — localStorage + users/{uid}.preferences.newHereMode.
 * Shares the same periodEntries as Standard; only UI density/home changes.
 */
export function useNewHereMode() {
  const { user } = useAuth();
  const [newHereMode, setNewHereMode] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) {
      setNewHereMode(false);
      setReady(true);
      return;
    }

    let cancelled = false;
    const local = loadLocalPreferences(user.uid);
    let initial = local.newHereMode;
    try {
      const legacy = localStorage.getItem(`${LEGACY_KEY}_${user.uid}`);
      if (legacy === '1' || legacy === 'true') initial = true;
    } catch {
      /* private mode */
    }
    setNewHereMode(!!initial);
    setReady(true);

    loadUserPreferences(user.uid).then((prefs) => {
      if (!cancelled) setNewHereMode(!!prefs.newHereMode);
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setMode = useCallback(
    async (next: boolean) => {
      setNewHereMode(next);
      if (!user) return;
      try {
        localStorage.setItem(`${LEGACY_KEY}_${user.uid}`, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      await patchPreferences(user.uid, { newHereMode: next });
    },
    [user],
  );

  return { newHereMode, setMode, ready };
}
