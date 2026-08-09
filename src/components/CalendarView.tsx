import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PeriodEntry, CycleData } from '@/types/period';
import { calculateCyclePhase, getPredictedPeriods } from '@/utils/periodCalculations';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import CyclePhaseBar from '@/components/CyclePhaseBar';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';
import { deriveCycles, cycleBarSegments } from '@/utils/cycleHistory';

interface CalendarViewProps {
  cycleData: CycleData;
  periodEntries: PeriodEntry[];
  onDateClick: (date: string) => void;
}

export default function CalendarView({
  cycleData,
  periodEntries,
  onDateClick,
}: CalendarViewProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = today.toISOString().split('T')[0];
  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selected, setSelected] = useState(todayKey);

  const lastStart = new Date(cycleData.lastPeriodStart + 'T00:00:00');
  const predictions = getPredictedPeriods(cycleData, 3);

  const currentBar = useMemo(() => {
    const cycles = deriveCycles(periodEntries, {
      cycleLength: cycleData.averageCycleLength || cycleData.cycleLength,
      periodLength: cycleData.periodLength,
    });
    const current = cycles.find((c) => c.isOngoing) || cycles[0];
    if (!current) return null;
    const segs = cycleBarSegments(current, cycleData.cycleLength || 28);
    const start = new Date(cycleData.lastPeriodStart + 'T00:00:00');
    const todayInfo = calculateCyclePhase(
      new Date(todayKey + 'T00:00:00'),
      start,
      cycleData.cycleLength,
      cycleData.periodLength,
    );
    const len = current.lengthDays || cycleData.cycleLength || 28;
    const markerPct = ((todayInfo.dayOfCycle - 0.5) / len) * 100;
    return { segs, markerPct };
  }, [periodEntries, cycleData, todayKey]);

  const days = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let i = 1; i <= total; i++) {
      cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), i));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const selectedDate = new Date(selected + 'T00:00:00');
  const selectedEntry = periodEntries.find((e) => e.date === selected);
  const selectedPhase = calculateCyclePhase(
    selectedDate,
    lastStart,
    cycleData.cycleLength,
    cycleData.periodLength,
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Calendar"
        title="Your cycle map"
        lede="Period days, fertile window, and what you logged — tap any day to edit."
      />

      {currentBar ? (
        <SoftCard className="rise mb-4 !p-4">
          <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
            This cycle
          </p>
          <CyclePhaseBar
            segments={currentBar.segs}
            markerPct={currentBar.markerPct}
            showLegend
          />
        </SoftCard>
      ) : null}

      <SoftCard className="rise !p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold tracking-tight">
            {cursor.toLocaleDateString(undefined, { month: 'long' })}{' '}
            <span className="text-muted-foreground">{cursor.getFullYear()}</span>
          </h2>
          <div className="flex gap-1">
            <NavBtn
              onClick={() =>
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
              }
            >
              <ChevronLeft className="h-4 w-4" />
            </NavBtn>
            <NavBtn
              onClick={() =>
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
              }
            >
              <ChevronRight className="h-4 w-4" />
            </NavBtn>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div
              key={`${d}${i}`}
              className="pb-2 text-center text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {d}
            </div>
          ))}
          {days.map((day, i) => {
            if (!day) return <div key={`e${i}`} className="aspect-square" />;
            const key = day.toISOString().split('T')[0];
            const entry = periodEntries.find((e) => e.date === key);
            const phaseInfo = calculateCyclePhase(
              day,
              lastStart,
              cycleData.cycleLength,
              cycleData.periodLength,
            );
            const future = day.getTime() > today.getTime();
            const predicted =
              future &&
              predictions.some((p) => {
                const end = new Date(p);
                end.setDate(end.getDate() + (cycleData.periodLength || 5) - 1);
                return day >= p && day <= end;
              });
            const isSelected = key === selected;
            const phase = phaseInfo.phase;
            const isPeriod = !!phaseInfo.isPeriod || (!!predicted && future);
            const isOv = !!phaseInfo.isOvulation;
            const isFertile = !!phaseInfo.isFertile && !isPeriod && !isOv;
            const isFollicular = phase === 'follicular' && !isFertile;
            const isLuteal = phase === 'luteal' || phase === 'pms';

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                onDoubleClick={() => onDateClick(key)}
                className={cn(
                  'relative aspect-square rounded-2xl text-[0.8125rem] font-bold transition-all duration-200 active:scale-95',
                  /* inset ring — SoftCard clips overflow; avoid offset escaping radius */
                  isSelected && 'ring-2 ring-inset ring-charcoal',
                  isPeriod && !predicted && 'bg-primary text-white shadow-sm',
                  predicted && 'border border-dashed border-primary/60 bg-coral-soft/80 text-primary',
                  !isPeriod && isOv && 'bg-lavender text-white shadow-sm',
                  !isPeriod && !isOv && isFertile && 'bg-lavender-soft text-foreground',
                  !isPeriod && !isFertile && !isOv && isFollicular && 'bg-phase-follicular/20 text-foreground',
                  !isPeriod && !isFertile && !isOv && isLuteal && 'bg-peach-soft text-foreground',
                  key === todayKey && !isSelected && 'font-extrabold',
                  future && !isPeriod && 'opacity-80',
                )}
              >
                {day.getDate()}
                {entry && !isPeriod ? (
                  <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-charcoal/50" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-3">
          <Chip color="bg-primary" label="Period" />
          <Chip color="bg-phase-follicular/40" label="Follicular" />
          <Chip color="bg-lavender-soft ring-1 ring-lavender/30" label="Fertile" />
          <Chip color="bg-lavender" label="Ovulation" />
          <Chip color="bg-peach-soft" label="Luteal" />
          <Chip color="border border-dashed border-primary/50" label="Predicted" />
        </div>
      </SoftCard>

      <SoftCard className="rise mt-4">
        <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
          Selected
        </p>
        <p className="mt-1 text-lg font-extrabold">
          {selectedDate.toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </p>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          {selectedPhase.phase
            ? `${PHASE_LABEL[selectedPhase.phase]} · day ${selectedPhase.dayOfCycle}`
            : 'No phase'}
          {selectedPhase.isFertile ? ' · fertile' : ''}
        </p>
        {selectedEntry ? (
          <p className="mt-2 text-[0.8125rem] font-medium">
            {selectedEntry.flow !== 'none' ? `${selectedEntry.flow} flow` : 'Logged'}
            {selectedEntry.symptoms?.length
              ? ` · ${selectedEntry.symptoms.slice(0, 3).join(', ')}`
              : ''}
          </p>
        ) : (
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">Nothing logged</p>
        )}
        <PillButton className="mt-4 w-full" onClick={() => onDateClick(selected)}>
          {selectedEntry ? 'Edit log' : 'Log this day'}
        </PillButton>
      </SoftCard>
    </Page>
  );
}

function NavBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="quiet-ring flex h-9 w-9 items-center justify-center rounded-full bg-surface text-foreground"
    >
      {children}
    </button>
  );
}

function Chip({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-bold text-muted-foreground">
      <span className={cn('h-2.5 w-2.5 rounded-full', color)} />
      {label}
    </span>
  );
}
