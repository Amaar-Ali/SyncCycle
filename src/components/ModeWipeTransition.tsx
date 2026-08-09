import { useEffect, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface WipeOrigin {
  x: number;
  y: number;
}

interface ModeWipeTransitionProps {
  /** Bumps when a wipe should play */
  active: boolean;
  /** true = entering New Here, false = leaving */
  entering: boolean;
  origin: WipeOrigin | null;
  onMidpoint?: () => void;
  onComplete?: () => void;
}

function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Organic coral/blush wipe from toggle origin.
 * Expand cover → midpoint swap (parent) → fade out. Reverse path identical animation
 * (cover then reveal) when leaving New Here.
 */
export default function ModeWipeTransition({
  active,
  entering,
  origin,
  onMidpoint,
  onComplete,
}: ModeWipeTransitionProps) {
  const [phase, setPhase] = useState<'idle' | 'expanding' | 'done'>('idle');

  useEffect(() => {
    if (!active) {
      setPhase('idle');
      return;
    }

    setPhase('expanding');
    const total = reducedMotion() ? 220 : entering ? 820 : 740;
    const mid = Math.round(total * 0.42);

    const midTimer = window.setTimeout(() => onMidpoint?.(), mid);
    const endTimer = window.setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, total);

    return () => {
      window.clearTimeout(midTimer);
      window.clearTimeout(endTimer);
    };
  }, [active, entering, onMidpoint, onComplete]);

  if (phase === 'idle' || phase === 'done' || !active) return null;

  const x = origin ? `${origin.x}px` : '72%';
  const y = origin ? `${origin.y}px` : '96px';

  return (
    <div
      aria-hidden
      className={cn('mode-wipe-layer is-expanding')}
      style={
        {
          '--wipe-x': x,
          '--wipe-y': y,
        } as CSSProperties
      }
    />
  );
}
