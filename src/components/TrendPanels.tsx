import { SoftCard } from '@/components/layout-primitives';
import { PhaseTrendItem, hasEnoughTrendData } from '@/utils/phaseAnalytics';
import { PeriodEntry } from '@/types/period';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';

interface TrendsProps {
  entries: PeriodEntry[];
  symptomTrends: PhaseTrendItem[];
  moodTrends: PhaseTrendItem[];
}

export default function TrendPanels({ entries, symptomTrends, moodTrends }: TrendsProps) {
  if (!hasEnoughTrendData(entries)) {
    return (
      <SoftCard className="rise mb-8">
        <p className="text-[0.9375rem] font-extrabold">Symptom & mood trends</p>
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">
          Need about 5 logged days before we show phase patterns. No placeholder charts.
        </p>
      </SoftCard>
    );
  }

  return (
    <>
      <section className="mb-8">
        <h3 className="mb-1 text-[0.9375rem] font-extrabold">Symptom trends</h3>
        <p className="mb-3 text-[0.7rem] text-muted-foreground">
          Language is descriptive — “logged most often during…”, not medical causation.
        </p>
        {symptomTrends.length === 0 ? (
          <SoftCard>
            <p className="text-[0.8125rem] text-muted-foreground">
              Not enough repeated symptoms yet.
            </p>
          </SoftCard>
        ) : (
          <ul className="space-y-2">
            {symptomTrends.slice(0, 6).map((t) => (
              <li key={t.name}>
                <SoftCard className="!p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[0.875rem] font-bold">{t.name}</p>
                    <p className="text-[0.7rem] font-bold tabular-nums text-muted-foreground">
                      {t.total}×
                    </p>
                  </div>
                  <p className="mt-1 text-[0.75rem] text-muted-foreground">
                    {t.mostOftenLabel
                      ? `Logged most often during ${t.mostOftenLabel.toLowerCase()}`
                      : 'No clear phase peak yet'}
                  </p>
                  <PhaseDots byPhase={t.byPhase} />
                </SoftCard>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-8">
        <h3 className="mb-1 text-[0.9375rem] font-extrabold">Mood trends</h3>
        <p className="mb-3 text-[0.7rem] text-muted-foreground">
          Same rule — patterns from your logs, not diagnoses.
        </p>
        {moodTrends.length === 0 ? (
          <SoftCard>
            <p className="text-[0.8125rem] text-muted-foreground">Not enough mood repeats yet.</p>
          </SoftCard>
        ) : (
          <ul className="space-y-2">
            {moodTrends.slice(0, 5).map((t) => (
              <li key={t.name}>
                <SoftCard className="!p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[0.875rem] font-bold">{t.name}</p>
                    <p className="text-[0.7rem] font-bold tabular-nums text-muted-foreground">
                      {t.total}×
                    </p>
                  </div>
                  <p className="mt-1 text-[0.75rem] text-muted-foreground">
                    {t.mostOftenLabel
                      ? `Logged most often during ${t.mostOftenLabel.toLowerCase()}`
                      : 'No clear phase peak yet'}
                  </p>
                  <PhaseDots byPhase={t.byPhase} />
                </SoftCard>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function PhaseDots({ byPhase }: { byPhase: PhaseTrendItem['byPhase'] }) {
  const keys = ['period', 'follicular', 'ovulation', 'luteal', 'pms'] as const;
  const max = Math.max(1, ...keys.map((k) => byPhase[k] || 0));
  return (
    <div className="mt-2.5 flex gap-1">
      {keys.map((k) => {
        const n = byPhase[k] || 0;
        return (
          <div key={k} className="flex-1" title={`${PHASE_LABEL[k]}: ${n}`}>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  k === 'period' && 'bg-phase-menstrual',
                  k === 'follicular' && 'bg-phase-follicular',
                  k === 'ovulation' && 'bg-phase-ovulation',
                  k === 'luteal' && 'bg-phase-luteal',
                  k === 'pms' && 'bg-phase-pms',
                )}
                style={{ width: `${(n / max) * 100}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
