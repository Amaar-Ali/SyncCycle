import { cn } from '@/lib/utils';

type SyncCycleLogoProps = {
  /** Pixel size (square). Stays clear from ~24px up. */
  size?: number;
  className?: string;
  title?: string;
};

/**
 * SyncCycle brand mark — continuous soft Möbius cycle loop.
 * Solid coral tile; white stroke reads at 24–64px. Not a letter mark.
 */
export function SyncCycleLogo({
  size = 36,
  className,
  title = 'SyncCycle',
}: SyncCycleLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={cn('shrink-0', className)}
      role="img"
      aria-label={title}
    >
      <rect width="32" height="32" rx="9" fill="#FF5C70" />

      {/* Continuous Möbius cycle — rhythm + sync in one stroke (horizontal so it ≠ “S”) */}
      <path
        d="M6.5 16C6.5 10.5 11 10.5 16 16s9.5 5.5 9.5 0S21 10.5 16 16 6.5 21.5 6.5 16"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default SyncCycleLogo;
