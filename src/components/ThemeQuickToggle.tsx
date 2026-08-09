import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ThemePreference } from '@/types/preferences';
import {
  THEME_STORAGE_KEY,
  applyThemeClass,
  loadLocalPreferences,
  loadUserPreferences,
  patchPreferences,
} from '@/utils/preferences';
import { cn } from '@/lib/utils';

const ORDER: ThemePreference[] = ['light', 'dark', 'system'];

const META: Record<ThemePreference, { label: string; icon: typeof Sun }> = {
  light: { label: 'Light', icon: Sun },
  dark: { label: 'Dark', icon: Moon },
  system: { label: 'System', icon: Monitor },
};

function readStoredTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    /* ignore */
  }
  return 'light';
}

/** Compact cycle: light → dark → system. Persists local + Firestore. */
export default function ThemeQuickToggle({ className }: { className?: string }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState<ThemePreference>(() =>
    user ? loadLocalPreferences(user.uid).theme : readStoredTheme(),
  );

  useEffect(() => {
    if (!user) {
      setTheme(readStoredTheme());
      return;
    }
    const local = loadLocalPreferences(user.uid);
    setTheme(local.theme);
    applyThemeClass(local.theme);
    loadUserPreferences(user.uid).then((p) => {
      setTheme(p.theme);
      applyThemeClass(p.theme);
    });
  }, [user]);

  const cycle = async () => {
    const idx = ORDER.indexOf(theme);
    const next = ORDER[(idx < 0 ? 0 : idx + 1) % ORDER.length];
    setTheme(next);
    applyThemeClass(next);
    if (!user) return;
    try {
      await patchPreferences(user.uid, { theme: next });
    } catch {
      /* local already applied */
    }
  };

  const Icon = META[theme].icon;

  return (
    <button
      type="button"
      onClick={cycle}
      className={cn(
        'quiet-ring inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3 text-[0.75rem] font-bold text-foreground shadow-card transition-transform active:scale-[0.97]',
        className,
      )}
      aria-label={`Theme: ${META[theme].label}. Tap to change.`}
      title={`Theme: ${META[theme].label}`}
    >
      <Icon className="h-4 w-4 text-primary" strokeWidth={1.75} />
      <span className="hidden sm:inline">{META[theme].label}</span>
    </button>
  );
}
