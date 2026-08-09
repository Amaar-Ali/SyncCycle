import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { SoftCard, PillButton } from '@/components/layout-primitives';
import { SyncCycleLogo } from '@/components/SyncCycleLogo';
import { cn } from '@/lib/utils';
import { loadUserPreferences, patchPreferences } from '@/utils/preferences';
import {
  FIRST_RUN_SCREENS,
  RETURN_SCREENS,
  TUTORIAL_VERSION,
  WHATS_NEW_VERSION,
  mostRecentIso,
  resolveTutorialKind,
  type TutorialKind,
  type TutorialScreen,
} from '@/lib/tutorial';

function washClass(wash?: TutorialScreen['wash']) {
  if (wash === 'lavender') return '!bg-lavender-soft/70 border-lavender/15';
  if (wash === 'blush') return '!bg-blush/80 border-transparent';
  return '!bg-coral-soft/65 border-primary/12';
}

interface WelcomeTutorialProps {
  /** Pause while New Here mode wipe is covering the shell. */
  pauseForWipe?: boolean;
}

export default function WelcomeTutorial({ pauseForWipe = false }: WelcomeTutorialProps) {
  const { user, previousLastLogin } = useAuth();
  const reduceMotion = useReducedMotion();
  const [kind, setKind] = useState<TutorialKind | null>(null);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  useEffect(() => {
    if (!user) {
      setKind(null);
      setReady(false);
      setStep(0);
      return;
    }

    let cancelled = false;
    (async () => {
      const prefs = await loadUserPreferences(user.uid);
      if (cancelled) return;

      const lastTouch = mostRecentIso(prefs.lastActiveAt, previousLastLogin);
      const decision = resolveTutorialKind({
        tutorialVersionSeen: prefs.tutorialVersionSeen,
        whatsNewVersionSeen: prefs.whatsNewVersionSeen,
        previousLastLogin: lastTouch,
      });

      if (decision.silentAck) {
        await patchPreferences(user.uid, {
          tutorialVersionSeen: TUTORIAL_VERSION,
          whatsNewVersionSeen: WHATS_NEW_VERSION,
          onboardingCompleted: true,
          lastActiveAt: new Date().toISOString(),
        });
        if (!cancelled) {
          setKind(null);
          setReady(true);
        }
        return;
      }

      // Keep lastActive for future return detection (alongside Auth lastLogin).
      void patchPreferences(user.uid, { lastActiveAt: new Date().toISOString() });

      if (!cancelled) {
        setKind(decision.kind);
        setStep(0);
        setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, previousLastLogin]);

  const screens = kind === 'first' ? FIRST_RUN_SCREENS : kind === 'return' ? RETURN_SCREENS : [];
  const screen = screens[step];
  const isLast = step >= screens.length - 1;
  const visible = ready && !!kind && !!screen && !pauseForWipe && !dismissing;

  const persistDone = async () => {
    if (!user) return;
    await patchPreferences(user.uid, {
      tutorialVersionSeen: TUTORIAL_VERSION,
      whatsNewVersionSeen: WHATS_NEW_VERSION,
      onboardingCompleted: true,
      lastActiveAt: new Date().toISOString(),
    });
  };

  const close = async () => {
    setDismissing(true);
    try {
      await persistDone();
    } finally {
      setKind(null);
      setDismissing(false);
    }
  };

  const next = () => {
    if (isLast) void close();
    else setStep((s) => s + 1);
  };

  if (!visible || !screen) return null;

  const Icon = screen.icon;
  const dur = reduceMotion ? 0.12 : 0.38;

  return (
    <AnimatePresence>
      <motion.div
        key="welcome-tutorial"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-tutorial-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: dur }}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-foreground/25 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-[2px] sm:items-center sm:p-6"
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: dur, ease: [0.22, 0.61, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <SoftCard className={cn('!p-0 overflow-hidden shadow-float', washClass(screen.wash))}>
            <div className="relative px-5 pt-5 pb-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <SyncCycleLogo size={36} className="shadow-card" />
                <button
                  type="button"
                  onClick={() => void close()}
                  className="quiet-ring text-[0.8125rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  Skip
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={screen.id}
                  initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                  transition={{ duration: dur * 0.85, ease: [0.22, 0.61, 0.36, 1] }}
                >
                  <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-background/70 text-primary shadow-sm">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <p className="eyebrow mb-2 text-primary">{screen.eyebrow}</p>
                  <h2
                    id="welcome-tutorial-title"
                    className="display text-[1.75rem] leading-[1.05] md:text-[2rem]"
                  >
                    {screen.title}
                  </h2>
                  <p className="mt-2.5 text-[0.875rem] leading-relaxed text-muted-foreground">
                    {screen.body}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-hairline/70 bg-background/55 px-5 py-4 backdrop-blur-sm">
              <div className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of ${screens.length}`}>
                {screens.map((s, i) => (
                  <span
                    key={s.id}
                    className={cn(
                      'h-1.5 rounded-full transition-all duration-300',
                      i === step ? 'w-5 bg-primary' : 'w-1.5 bg-border',
                    )}
                  />
                ))}
              </div>
              <PillButton onClick={next} className="!h-11 !px-5">
                {isLast ? 'Done' : 'Next'}
              </PillButton>
            </div>
          </SoftCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
