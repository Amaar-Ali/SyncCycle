import { useMemo, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { PeriodEntry, CycleData } from '@/types/period';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import CyclePhaseBar from '@/components/CyclePhaseBar';
import CycleRing from '@/components/CycleRing';
import {
  deriveCycles,
  cycleBarSegments,
  formatDominantMood,
} from '@/utils/cycleHistory';
import { calculateCyclePhase } from '@/utils/periodCalculations';
import { PHASE_LABEL, fmtShort } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';

interface MyCyclesProps {
  periodEntries: PeriodEntry[];
  cycleData: CycleData;
  onBack: () => void;
  onNavigate?: (tab: string) => void;
}

export default function MyCycles({
  periodEntries,
  cycleData,
  onBack,
  onNavigate,
}: MyCyclesProps) {
  const cycles = useMemo(
    () =>
      deriveCycles(periodEntries, {
        cycleLength: cycleData.averageCycleLength || cycleData.cycleLength,
        periodLength: cycleData.periodLength,
      }),
    [periodEntries, cycleData],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = cycles.find((c) => c.id === selectedId) || null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const phaseInfo = calculateCyclePhase(
    today,
    new Date(cycleData.lastPeriodStart + 'T00:00:00'),
    cycleData.cycleLength,
    cycleData.periodLength,
  );

  if (selected) {
    const segs = cycleBarSegments(selected, cycleData.cycleLength || 28);
    const len = selected.lengthDays || cycleData.cycleLength || 28;
    return (
      <Page>
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> All cycles
        </button>
        <PageHeader
          eyebrow={selected.isOngoing ? 'Current cycle' : 'Past cycle'}
          title={fmtShort(new Date(selected.startDate + 'T00:00:00'))}
          lede={
            selected.endDate
              ? `Through ${fmtShort(new Date(selected.endDate + 'T00:00:00'))}`
              : 'Still in progress'
          }
        />
        <SoftCard wash className="rise mb-4 flex flex-col items-center !p-4">
          <CycleRing
            cycleDay={selected.isOngoing ? phaseInfo.dayOfCycle : len}
            cycleLength={len}
            periodLength={selected.periodLength}
            phase={selected.isOngoing ? phaseInfo.phase : 'period'}
            size={220}
            compact
          />
        </SoftCard>
        <SoftCard className="rise mb-4">
          <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
            Timeline
          </p>
          <CyclePhaseBar segments={segs} showLegend />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label="Length" value={selected.lengthDays ? `${selected.lengthDays}d` : '—'} />
            <MiniStat label="Period" value={`${selected.periodLength}d`} />
            <MiniStat label="Logs" value={`${selected.entries.length}`} />
          </div>
        </SoftCard>
        <SoftCard className="rise mb-4">
          <p className="text-[0.9375rem] font-bold">Symptoms this cycle</p>
          {selected.topSymptoms.length === 0 ? (
            <p className="mt-2 text-[0.8125rem] text-muted-foreground">No symptoms logged.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {selected.topSymptoms.map((s) => (
                <li key={s.name} className="flex justify-between text-[0.8125rem]">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-muted-foreground">{s.count}×</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-[0.8125rem]">
            <span className="text-muted-foreground">Dominant mood · </span>
            <span className="font-bold">
              {formatDominantMood(selected.dominantMood) || 'Not enough mood logs'}
            </span>
          </p>
        </SoftCard>
        {onNavigate ? (
          <PillButton className="w-full" onClick={() => onNavigate('understanding')}>
            Understanding this phase
          </PillButton>
        ) : null}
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
        <ChevronLeft className="h-4 w-4" /> Insights
      </button>
      <PageHeader
        eyebrow="My Cycles"
        title="History from your starts"
        lede="Built only from days you marked as first day of cycle — nothing invented."
      />

      {cycles.length === 0 ? (
        <SoftCard className="rise">
          <p className="display text-[1.75rem]">No cycles yet</p>
          <p className="mt-3 text-[0.875rem] text-muted-foreground">
            Log a day and toggle “First day of cycle” to start your history.
          </p>
          {onNavigate ? (
            <PillButton className="mt-4" onClick={() => onNavigate('log')}>
              Open log
            </PillButton>
          ) : null}
        </SoftCard>
      ) : (
        <ul className="space-y-3">
          {cycles.map((c) => {
            const segs = cycleBarSegments(c, cycleData.cycleLength || 28);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className="quiet-ring w-full text-left transition-transform active:scale-[0.99]"
                >
                  <SoftCard className="!p-4">
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[0.9375rem] font-extrabold">
                          {fmtShort(new Date(c.startDate + 'T00:00:00'))}
                          {c.isOngoing ? (
                            <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[0.65rem] font-bold text-primary">
                              Now
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[0.75rem] text-muted-foreground">
                          {c.lengthDays ? `${c.lengthDays} days` : '—'} · {c.periodLength}d period
                          {c.dominantMood
                            ? ` · ${formatDominantMood(c.dominantMood)}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-[0.7rem] font-bold text-muted-foreground">
                        {c.entries.length} logs
                      </span>
                    </div>
                    <CyclePhaseBar segments={segs} />
                    {c.topSymptoms.length > 0 ? (
                      <p className="mt-2 truncate text-[0.7rem] text-muted-foreground">
                        {c.topSymptoms
                          .slice(0, 3)
                          .map((s) => s.name)
                          .join(' · ')}
                      </p>
                    ) : (
                      <p className="mt-2 text-[0.7rem] text-muted-foreground">No symptoms logged</p>
                    )}
                  </SoftCard>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {cycles.length > 0 ? (
        <SoftCard className="rise mt-6 !p-4">
          <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
            Legend
          </p>
          <p className="mt-1 text-[0.75rem] text-muted-foreground">
            Bar colors follow {PHASE_LABEL.period} → follicular → ovulation → luteal → PMS.
          </p>
        </SoftCard>
      ) : null}
    </Page>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className={cn('rounded-2xl bg-surface px-3 py-2.5 text-center')}>
      <p className="text-[0.95rem] font-extrabold tabular-nums">{value}</p>
      <p className="text-[0.65rem] font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
