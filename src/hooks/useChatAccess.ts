import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Realtime chat visibility from `users/{uid}.chatAccess`.
 * Missing field => false for regular users. `isAdmin` always grants access.
 * UX gate only — Firestore/RTDB rules should also enforce chatAccess.
 */
export function useChatAccess() {
  const { user, isAdmin } = useAuth();
  const [granted, setGranted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) {
      setGranted(false);
      setReady(true);
      return;
    }

    setReady(false);
    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        const data = snap.data();
        setGranted(!!data?.isAdmin || !!data?.chatAccess);
        setReady(true);
      },
      () => {
        setGranted(false);
        setReady(true);
      }
    );

    return unsubscribe;
  }, [user?.uid]);

  return {
    chatAccess: isAdmin || granted,
    ready,
  };
}
