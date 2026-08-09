import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import {
  getLastPushError,
  getPushSupportNote,
  isOneSignalConfigured,
  requestNotificationPermission,
  refreshPushSubscription,
} from '@/services/notificationService';
import { useAuth } from '@/contexts/AuthContext';

const NotificationPrompt = () => {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    if (!('Notification' in window)) return;

    // Already granted — re-link External User Id + keep OneSignal opted in
    if (Notification.permission === 'granted') {
      void refreshPushSubscription(user.uid);
      return;
    }

    if (Notification.permission === 'denied') return;
    if (!isOneSignalConfigured()) return;

    const dismissed = localStorage.getItem('notificationPromptDismissed');
    if (dismissed) {
      const daysSince =
        (Date.now() - new Date(dismissed).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) return;
    }

    const timer = setTimeout(() => setShowPrompt(true), 3000);
    return () => clearTimeout(timer);
  }, [user]);

  const handleEnable = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const subId = await requestNotificationPermission(user.uid);

      if (subId) {
        setShowPrompt(false);
      } else {
        alert(
          getLastPushError() ||
            (!isOneSignalConfigured()
              ? 'Missing VITE_ONESIGNAL_APP_ID in Vercel/build env'
              : `Could not enable push. ${getPushSupportNote()}`),
        );
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error enabling notifications');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem('notificationPromptDismissed', new Date().toISOString());
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
        className="fixed bottom-[max(5.75rem,calc(env(safe-area-inset-bottom,0px)+4.75rem))] left-3 right-3 z-40 md:bottom-6 md:left-auto md:right-6 md:w-80"
      >
        <div className="quiet-ring rounded-2xl border border-hairline bg-background/95 p-4 shadow-lg backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-[1rem] leading-tight">Enable push?</p>
              <p className="mt-1 text-[0.75rem] text-muted-foreground">
                OneSignal on Android Chrome PWA / installed iOS PWA (16.4+). Not fake timers.
              </p>
            </div>
            <button
              onClick={handleDismiss}
              className="quiet-ring shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              onClick={handleEnable}
              disabled={isLoading}
              className="quiet-ring inline-flex h-9 flex-1 items-center justify-center rounded-full border border-foreground/80 px-4 text-[0.8125rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? 'Enabling…' : 'Enable push'}
            </button>
            <button
              onClick={handleDismiss}
              className="quiet-ring text-[0.8125rem] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Later
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default NotificationPrompt;
