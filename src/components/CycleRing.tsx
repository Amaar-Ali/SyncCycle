import { cn } from '@/lib/utils';
import { PHASE_LABEL } from '@/lib/phaseCopy';

interface CycleRingProps {
  cycleDay: number;
  cycleLength: number;
  periodLength: number;
  phase?: string | null;
  className?: string;
  size?: number;
  /** Smaller center copy for nested views */
  compact?: boolean;
  centerEyebrow?: string;
}

function arcPath(
  cx: number,
  cy: number,
  r: number,
  startFrac: number,
  endFrac: number,
) {
  const start = (startFrac * 2 * Math.PI) - Math.PI / 2;
  const end = (endFrac * 2 * Math.PI) - Math.PI / 2;
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  const large = endFrac - startFrac > 0.5 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

/** Multi-arc hero cycle visualization — period / fertile / luteal segments + day marker. */
export default function CycleRing({
  cycleDay,
  cycleLength,
  periodLength,
  phase,
  className,
  size = 280,
  compact = false,
  centerEyebrow = 'Today',
}: CycleRingProps) {
  const stroke = compact ? 14 : 18;
  const pad = 10;
  const r = (size - stroke) / 2 - pad;
  const cx = size / 2;
  const cy = size / 2;
  const len = Math.max(cycleLength, 1);
  const periodEnd = Math.min(periodLength / len, 1);
  const ovDay = Math.max(len - 14, periodLength + 1);
  const fertileStart = Math.max(ovDay - 5, periodLength) / len;
  const fertileEnd = Math.min(ovDay + 1, len) / len;
  const dayFrac = Math.min(Math.max((cycleDay - 0.5) / len, 0), 1);
  const markerAngle = dayFrac * 2 * Math.PI - Math.PI / 2;
  const mx = cx + r * Math.cos(markerAngle);
  const my = cy + r * Math.sin(markerAngle);
  const phaseLabel = phase ? PHASE_LABEL[phase] || phase : '—';
  const ordinal = (n: number) => {
    const j = n % 10;
    const k = n % 100;
    if (j === 1 && k !== 11) return `${n}st`;
    if (j === 2 && k !== 12) return `${n}nd`;
    if (j === 3 && k !== 13) return `${n}rd`;
    return `${n}th`;
  };

  return (
    <div className={cn('relative mx-auto', className)} style={{ width: size, height: size }}>
      {/* soft glow */}
      <div
        className="absolute inset-[12%] rounded-full opacity-80 blur-2xl"
        style={{
          background:
            'radial-gradient(circle, hsl(var(--coral) / 0.28) 0%, hsl(var(--lavender) / 0.18) 45%, transparent 70%)',
        }}
      />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative z-10">
        {/* track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* follicular / luteal base (peach) after period to fertile */}
        {periodEnd < fertileStart ? (
          <path
            d={arcPath(cx, cy, r, periodEnd, fertileStart)}
            fill="none"
            stroke="hsl(var(--phase-follicular))"
            strokeWidth={stroke}
            strokeLinecap="round"
            opacity={0.85}
          />
        ) : null}
        {/* period coral */}
        <path
          d={arcPath(cx, cy, r, 0.001, Math.max(periodEnd, 0.02))}
          fill="none"
          stroke="hsl(var(--phase-menstrual))"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* fertile lavender */}
        {fertileEnd > fertileStart ? (
          <path
            d={arcPath(cx, cy, r, fertileStart, fertileEnd)}
            fill="none"
            stroke="hsl(var(--phase-ovulation))"
            strokeWidth={stroke}
            strokeLinecap="round"
          />
        ) : null}
        {/* luteal / pms after fertile */}
        {fertileEnd < 0.98 ? (
          <path
            d={arcPath(cx, cy, r, fertileEnd, 0.995)}
            fill="none"
            stroke="hsl(var(--phase-luteal))"
            strokeWidth={stroke}
            strokeLinecap="round"
            opacity={0.9}
          />
        ) : null}
        {/* day marker */}
        <circle cx={mx} cy={my} r={stroke / 2 + 3} fill="hsl(var(--card))" />
        <circle cx={mx} cy={my} r={stroke / 2 - 1} fill="hsl(var(--charcoal))" />
        {/* day ticks */}
        {Array.from({ length: Math.min(len, 35) }).map((_, i) => {
          const f = (i + 0.5) / len;
          const a = f * 2 * Math.PI - Math.PI / 2;
          const ir = r - stroke / 2 - 6;
          const or = r - stroke / 2 - 2;
          return (
            <line
              key={i}
              x1={cx + ir * Math.cos(a)}
              y1={cy + ir * Math.sin(a)}
              x2={cx + or * Math.cos(a)}
              y2={cy + or * Math.sin(a)}
              stroke="hsl(var(--foreground) / 0.12)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-8">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          {centerEyebrow}
        </p>
        <p
          className={cn(
            'display mt-1 text-foreground',
            compact ? 'text-[2rem]' : 'text-[2.75rem] md:text-[3.25rem]',
          )}
        >
          {cycleDay ? `${ordinal(cycleDay)}` : '—'}
        </p>
        <p className={cn('mt-1 font-semibold text-foreground/80', compact ? 'text-[0.8rem]' : 'text-[0.9375rem]')}>
          day of your cycle
        </p>
        <span className="mt-3 inline-flex rounded-full bg-primary/12 px-3 py-1 text-[0.75rem] font-bold text-primary">
          {phaseLabel} phase
        </span>
      </div>
    </div>
  );
}
