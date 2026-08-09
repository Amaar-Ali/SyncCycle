import { useEffect, useState } from 'react';
import { ChevronLeft, Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Page, PageHeader, SoftCard } from '@/components/layout-primitives';
import { ThemePreference } from '@/types/preferences';
import { applyThemeClass, loadUserPreferences, patchPreferences } from '@/utils/preferences';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Props {
  onBack: () => void;
}

const OPTIONS: { id: ThemePreference; label: string; icon: typeof Sun; hint: string }[] = [
  { id: 'light', label: 'Light', icon: Sun, hint: 'Default — coral blush day' },
  { id: 'dark', label: 'Dark', icon: Moon, hint: 'Deep charcoal night' },
  { id: 'system', label: 'System', icon: Monitor, hint: 'Match device setting' },
];

export default function AppearanceSettings({ onBack }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [theme, setTheme] = useState<ThemePreference>('light');

  useEffect(() => {
    if (!user) return;
    loadUserPreferences(user.uid).then((p) => {
      setTheme(p.theme);
      applyThemeClass(p.theme);
    });
  }, [user]);

  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeClass('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const select = async (next: ThemePreference) => {
    setTheme(next);
    applyThemeClass(next);
    if (!user) return;
    try {
      await patchPreferences(user.uid, { theme: next });
      toast({ title: 'Appearance saved' });
    } catch {
      toast({ title: 'Saved on device only' });
    }
  };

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
        eyebrow="Appearance"
        title="Light, Dark, or System"
        lede="Defaults to Light. Your choice is saved on this device and in your account."
      />
      <div className="space-y-2" role="radiogroup" aria-label="Theme">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          const active = theme === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => select(o.id)}
              className={cn(
                'quiet-ring w-full rounded-[1.5rem] text-left',
                active && 'ring-2 ring-primary',
              )}
            >
              <SoftCard
                className="!flex !items-center !gap-3 !p-4 transition-all"
              >
                <span
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-2xl',
                    active ? 'bg-primary text-primary-foreground' : 'bg-surface text-foreground',
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{o.label}</span>
                  <span className="block text-[0.75rem] text-muted-foreground">{o.hint}</span>
                </span>
                {active ? (
                  <span className="text-[0.65rem] font-bold uppercase tracking-wider text-primary">
                    On
                  </span>
                ) : null}
              </SoftCard>
            </button>
          );
        })}
      </div>
    </Page>
  );
}
