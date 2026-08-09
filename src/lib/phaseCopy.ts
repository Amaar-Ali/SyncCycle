import type { DayInfo } from '@/types/period';

export type PhaseKey = NonNullable<DayInfo['phase']> | 'menstrual';

export const PHASE_LABEL: Record<string, string> = {
  period: 'Menstrual',
  menstrual: 'Menstrual',
  follicular: 'Follicular',
  ovulation: 'Ovulation',
  luteal: 'Luteal',
  pms: 'Premenstrual',
};

export const PHASE_NOTE: Record<string, string> = {
  period: 'Rest is productive. Keep the days soft and warm.',
  menstrual: 'Rest is productive. Keep the days soft and warm.',
  follicular: 'Energy climbs. A good window for anything demanding.',
  ovulation: 'Peak of the arc — social, sharp, expressive.',
  luteal: 'Steady, inward. Protect sleep and routine.',
  pms: 'Sensitivity rises. Fewer commitments, more slack.',
};

export const fmtShort = (d: Date) =>
  d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export const fmtLong = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
