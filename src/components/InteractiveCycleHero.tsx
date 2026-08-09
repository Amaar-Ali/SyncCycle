import { useMemo, useState } from 'react';
import CycleRing from '@/components/CycleRing';
import { SoftCard } from '@/components/layout-primitives';
import { PHASE_EDUCATION } from '@/lib/cycleEducation';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import type { DayInfo } from '@/types/period';
import { cn } from '@/lib/utils';

interface InteractiveCycleHeroProps {
  cycleDay: number;
  cycleLength: number;
  periodLength: number;
  phase: DayInfo['phase'];
}

const PHASE_TONE: Record<string, { chip: string; panel: string; active: string }> = {
  period: {
    chip: 'bg-coral-soft text-primary',
    panel: 'bg-coral-soft/50 border border-primary/10',
    active: 'bg-primary text-primary-foreground shadow-float',
  },
  follicular: {
    chip: 'bg-phase-follicular/15 text-phase-follicular',
    panel: 'bg-phase-follicular/10 border border-phase-follicular/15',
    active: 'bg-phase-follicular text-white shadow-float',
  },
  ovulation: {
    chip: 'bg-lavender-soft text-lavender',
    panel: 'bg-lavender-soft/70 border border-lavender/15',
    active: 'bg-lavender text-white shadow-float',
  },
  luteal: {
    chip: 'bg-peach-soft text-peach',
    panel: 'bg-peach-soft/70 border border-peach/15',
    active: 'bg-peach text-white shadow-float',
  },
  pms: {
    chip: 'bg-blush text-phase-pms',
    panel: 'bg-blush/80 border border-phase-pms/15',
    active: 'bg-phase-pms text-white shadow-float',
  },
};

/** Interactive phase explorer for New Here home. */
export default function InteractiveCycleHero({
  cycleDay,
  cycleLength,
  periodLength,
  phase,
}: InteractiveCycleHeroProps) {
  const [focus, setFocus] = useState<NonNullable<DayInfo['phase']>>(
    phase || 'period',
  );

  const edu = useMemo(
    () => PHASE_EDUCATION.find((p) => p.key === focus) || PHASE_EDUCATION[0],
    [focus],
  );
  const nowTone = PHASE_TONE[phase || 'period'] || PHASE_TONE.period;
  const focusTone = PHASE_TONE[focus] || PHASE_TONE.period;

  return (
    <SoftCard wash className="rise mb-5 overflow-hidden !p-4 pb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="eyebrow text-primary">Your cycle</p>
          <p className="mt-1 font-sans text-[0.8125rem] font-semibold text-muted-foreground">
            Day {cycleDay} · tap a phase
          </p>
        </div>
        <span
          className={cn(
            'max-w-full shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-bold',
            nowTone.chip,
          )}
        >
          Now: {phase ? PHASE_LABEL[phase] : '—'}
        </span>
      </div>

      <CycleRing
        cycleDay={cycleDay}
        cycleLength={cycleLength || 28}
        periodLength={periodLength || 5}
        phase={focus}
        size={240}
        centerEyebrow={focus === phase ? 'Today' : 'Explore'}
      />

      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {PHASE_EDUCATION.map((p) => {
          const active = focus === p.key;
          const isNow = phase === p.key;
          const tone = PHASE_TONE[p.key] || PHASE_TONE.period;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setFocus(p.key)}
              className={cn(
                'quiet-ring rounded-full px-3 py-1.5 text-[0.7rem] font-bold transition-all duration-300 ease-quiet',
                active
                  ? tone.active
                  : cn(tone.chip, 'opacity-80 hover:opacity-100'),
                isNow && !active && 'ring-2 ring-primary/35 ring-offset-1 ring-offset-transparent',
              )}
            >
              {PHASE_LABEL[p.key]}
            </button>
          );
        })}
      </div>

      <div
        className={cn(
          'mt-4 rounded-[1.25rem] px-4 py-3.5 backdrop-blur-sm transition-colors duration-300 ease-quiet',
          focusTone.panel,
        )}
      >
        <p className="font-display text-[1.15rem] font-medium tracking-tight">
          {edu.title}
        </p>
        <p className="mt-1 text-[0.8125rem] font-medium text-muted-foreground">
          {edu.subtitle}
        </p>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-foreground/85">
          {edu.body[0]}
        </p>
      </div>
    </SoftCard>
  );
}
