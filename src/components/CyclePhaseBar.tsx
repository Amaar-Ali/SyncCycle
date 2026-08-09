import { cn } from '@/lib/utils';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import type { DayInfo } from '@/types/period';

const PHASE_BG: Record<NonNullable<DayInfo['phase']>, string> = {
  period: 'bg-phase-menstrual',
  follicular: 'bg-phase-follicular',
  ovulation: 'bg-phase-ovulation',
  luteal: 'bg-phase-luteal',
  pms: 'bg-phase-pms',
};

export interface PhaseBarSegment {
  phase: NonNullable<DayInfo['phase']>;
  pct: number;
  startDay?: number;
  endDay?: number;
}

interface CyclePhaseBarProps {
  segments: PhaseBarSegment[];
  markerPct?: number | null;
  className?: string;
  height?: string;
  showLegend?: boolean;
}

/** Reusable horizontal cycle timeline with phase colors. */
export default function CyclePhaseBar({
  segments,
  markerPct,
  className,
  height = 'h-3',
  showLegend = false,
}: CyclePhaseBarProps) {
  const phases = segments.map((s) => s.phase);

  return (
    <div className={className}>
      <div className={cn('relative flex w-full overflow-hidden rounded-full bg-surface-strong', height)}>
        {segments.map((s, i) => (
          <div
            key={`${s.phase}-${i}`}
            className={cn('h-full transition-all duration-500', PHASE_BG[s.phase])}
            style={{ width: `${Math.max(s.pct, 1)}%` }}
            title={`${PHASE_LABEL[s.phase]}${s.startDay ? ` · d${s.startDay}–${s.endDay}` : ''}`}
          />
        ))}
        {markerPct != null && markerPct >= 0 && markerPct <= 100 ? (
          <span
            className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-charcoal shadow-sm ring-2 ring-card"
            style={{ left: `calc(${markerPct}% - 2px)` }}
          />
        ) : null}
      </div>
      {showLegend ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {[...new Set(phases)].map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 text-[0.65rem] font-semibold text-muted-foreground">
              <span className={cn('h-2 w-2 rounded-full', PHASE_BG[p])} />
              {PHASE_LABEL[p]}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
