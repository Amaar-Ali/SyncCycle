import { Droplets, Sparkles, CalendarHeart, PenLine } from 'lucide-react';
import { Page, SoftCard, PillButton } from '@/components/layout-primitives';
import CycleRing from '@/components/CycleRing';
import NewHereToggle from '@/components/NewHereToggle';
import { PeriodEntry, CycleData } from '@/types/period';
import { calculateCyclePhase, getPredictedPeriods } from '@/utils/periodCalculations';
import { PHASE_LABEL, PHASE_NOTE, fmtShort } from '@/lib/phaseCopy';
import { useAuth } from '@/contexts/AuthContext';
import { getMoodLabel } from '@/utils/moodUtils';
import { cn } from '@/lib/utils';

interface TodayViewProps {
  periodEntries: PeriodEntry[];
  cycleData: CycleData;
  onNavigate: (tab: string, date?: string) => void;
  newHereMode?: boolean;
  onToggleNewHere?: (origin: { x: number; y: number }) => void;
  wiping?: boolean;
}

export default function TodayView({
  periodEntries,
  cycleData,
  onNavigate,
  newHereMode = false,
  onToggleNewHere,
  wiping,
}: TodayViewProps) {
  const { user } = useAuth();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = today.toISOString().split('T')[0];
  const firstName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  const lastStart = new Date(cycleData.lastPeriodStart + 'T00:00:00');
  const phaseInfo = calculateCyclePhase(
    today,
    lastStart,
    cycleData.cycleLength,
    cycleData.periodLength,
  );
  const phase = phaseInfo.phase;
  const logged = periodEntries.find((e) => e.date === todayKey);

  const predictions = getPredictedPeriods(cycleData, 3);
  const next = predictions[0];
  const daysUntil = next
    ? Math.max(0, Math.round((next.getTime() - today.getTime()) / 86400000))
    : null;

  const mondayOffset = (today.getDay() + 6) % 7;
  const week = Array.from({ length: 7 }).map((_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - mondayOffset + i);
    const key = day.toISOString().split('T')[0];
    const entry = periodEntries.find((e) => e.date === key);
    const info = calculateCyclePhase(
      day,
      lastStart,
      cycleData.cycleLength,
      cycleData.periodLength,
    );
    return { day, key, entry, info, isToday: key === todayKey };
  });

  return (
    <Page>
      {/* greeting + New Here pill in empty space beside title */}
      <div className="rise mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.8rem] font-semibold text-muted-foreground">
            {today.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="display text-[1.75rem]">
              Hello, <span className="text-primary">{firstName}</span>
            </h1>
            {onToggleNewHere ? (
              <NewHereToggle
                active={newHereMode}
                disabled={wiping}
                onToggle={onToggleNewHere}
              />
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="quiet-ring h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-card"
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-coral-soft text-sm font-bold text-primary">
              {firstName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </button>
      </div>

      {/* week strip */}
      <div className="rise soft-card mb-5 grid grid-cols-7 gap-1 overflow-hidden p-3">
        {week.map((d) => (
          <button
            key={d.key}
            type="button"
            onClick={() => onNavigate('log', d.key)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-2xl py-2 transition-all',
              d.isToday ? 'bg-charcoal text-white shadow-float' : 'hover:bg-surface',
            )}
          >
            <span className={cn('text-[0.625rem] font-bold uppercase', d.isToday ? 'text-white/70' : 'text-muted-foreground')}>
              {d.day.toLocaleDateString(undefined, { weekday: 'narrow' })}
            </span>
            <span className="text-[0.875rem] font-bold tabular-nums">{d.day.getDate()}</span>
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                d.entry?.flow && d.entry.flow !== 'none'
                  ? 'bg-phase-menstrual'
                  : d.info.isFertile
                    ? 'bg-phase-ovulation'
                    : d.isToday
                      ? 'bg-card/40'
                      : 'bg-transparent',
              )}
            />
          </button>
        ))}
      </div>

      {/* hero ring */}
      <SoftCard wash className="rise mb-5 overflow-hidden p-4 pb-6">
        <CycleRing
          cycleDay={phaseInfo.dayOfCycle}
          cycleLength={cycleData.cycleLength || 28}
          periodLength={cycleData.periodLength || 5}
          phase={phase}
          size={260}
        />
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <LegendDot color="bg-phase-menstrual" label="Period" />
          <LegendDot color="bg-phase-ovulation" label="Fertile" />
          <LegendDot color="bg-phase-follicular" label="Follicular" />
          <LegendDot color="bg-phase-luteal" label="Luteal" />
        </div>
      </SoftCard>

      {/* phase note */}
      {phase ? (
        <SoftCard className="rise mb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-soft">
              <Sparkles className="h-5 w-5 text-lavender" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-[0.75rem] font-bold uppercase tracking-wider text-primary">
                {PHASE_LABEL[phase]} phase
              </p>
              <p className="mt-1 text-[0.9375rem] font-medium leading-snug text-foreground/85">
                {PHASE_NOTE[phase]}
              </p>
            </div>
          </div>
        </SoftCard>
      ) : null}

      {/* metrics row */}
      <div className="rise mb-4 grid grid-cols-2 gap-3">
        <SoftCard className="!p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-coral-soft">
            <CalendarHeart className="h-4 w-4 text-primary" />
          </div>
          <p className="display text-[2rem]">
            {daysUntil !== null ? daysUntil : '—'}
          </p>
          <p className="text-[0.75rem] font-semibold text-muted-foreground">
            days until period
          </p>
          {next ? (
            <p className="mt-1 text-[0.7rem] text-muted-foreground">~ {fmtShort(next)}</p>
          ) : null}
        </SoftCard>
        <SoftCard className="!p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-peach-soft">
            <Droplets className="h-4 w-4 text-peach" />
          </div>
          <p className="display text-[2rem]">{cycleData.averageCycleLength}</p>
          <p className="text-[0.75rem] font-semibold text-muted-foreground">
            avg cycle days
          </p>
        </SoftCard>
      </div>

      {/* today log CTA */}
      <SoftCard className="rise mb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              Today’s log
            </p>
            {logged ? (
              <p className="mt-1 truncate text-[0.9375rem] font-semibold">
                {logged.flow !== 'none' ? `${logged.flow} flow` : 'Logged'}
                {logged.mood ? ` · ${getMoodLabel(logged.mood)}` : ''}
                {logged.symptoms?.length ? ` · ${logged.symptoms.length} symptoms` : ''}
              </p>
            ) : (
              <p className="mt-1 text-[0.9375rem] font-medium text-muted-foreground">
                Nothing logged yet today
              </p>
            )}
          </div>
          <PillButton
            onClick={() => onNavigate('log', todayKey)}
            className="!h-11 !px-4 gap-2"
          >
            <PenLine className="h-4 w-4" />
            {logged ? 'Edit' : 'Log'}
          </PillButton>
        </div>
      </SoftCard>

      {/* quick actions */}
      <div className="rise grid grid-cols-3 gap-2">
        <QuickAction label="Calendar" onClick={() => onNavigate('calendar')} tone="bg-coral-soft text-primary" />
        <QuickAction label="Insights" onClick={() => onNavigate('predictions')} tone="bg-lavender-soft text-lavender" />
        <QuickAction label="Relief" onClick={() => onNavigate('relief')} tone="bg-peach-soft text-peach" />
      </div>
    </Page>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-card/70 px-2.5 py-1 text-[0.65rem] font-bold text-foreground/70">
      <span className={cn('h-2 w-2 rounded-full', color)} />
      {label}
    </span>
  );
}

function QuickAction({
  label,
  onClick,
  tone,
}: {
  label: string;
  onClick: () => void;
  tone: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'quiet-ring soft-card flex h-14 min-w-0 items-center justify-center overflow-hidden border-transparent px-2 text-[0.8125rem] font-extrabold transition-all duration-300 ease-quiet hover:-translate-y-0.5 active:scale-[0.97]',
        tone,
      )}
    >
      <span className="truncate">{label}</span>
    </button>
  );
}
