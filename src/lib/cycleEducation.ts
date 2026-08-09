import type { DayInfo } from '@/types/period';

export type EduPhase = NonNullable<DayInfo['phase']>;

export interface PhaseEducation {
  key: EduPhase;
  title: string;
  subtitle: string;
  body: string[];
  tips: string[];
  reliefHint: string;
}

export const PHASE_EDUCATION: PhaseEducation[] = [
  {
    key: 'period',
    title: 'Menstrual phase',
    subtitle: 'Days of bleeding — rest is productive.',
    body: [
      'Your period starts a new cycle. Hormone levels (estrogen and progesterone) are at their lowest.',
      'Energy often dips. Warmth, hydration, and lighter plans tend to feel better than forcing peak output.',
    ],
    tips: [
      'Track flow and first-day markers so predictions stay honest.',
      'Pair logs with Relief ideas for cramps, fatigue, or low mood.',
    ],
    reliefHint: 'Open Relief for heat, rest, and pain comfort ideas.',
  },
  {
    key: 'follicular',
    title: 'Follicular phase',
    subtitle: 'Energy climbs after your period.',
    body: [
      'Estrogen rises as follicles develop. Many people feel clearer and more social.',
      'A useful window for focused work, workouts, or plans that need momentum.',
    ],
    tips: [
      'Notice which symptoms fade here — that contrast helps later insights.',
      'Keep logging even on “easy” days; quiet data still builds patterns.',
    ],
    reliefHint: 'If headaches or residual fatigue linger, browse Relief → Physical.',
  },
  {
    key: 'ovulation',
    title: 'Ovulation window',
    subtitle: 'Peak of the arc — social, sharp, expressive.',
    body: [
      'Around mid-cycle, an egg is released. The fertile window spans a few days around ovulation.',
      'SyncCycle estimates this from your cycle length — it is not a fertility clinic reading.',
    ],
    tips: [
      'Mark how you feel here; contrasts with luteal/PMS are often clearest.',
      'Predictions improve after a few complete cycles.',
    ],
    reliefHint: 'Breast tenderness or mild cramps? Relief has targeted ideas.',
  },
  {
    key: 'luteal',
    title: 'Luteal phase',
    subtitle: 'Steady, inward. Protect sleep and routine.',
    body: [
      'Progesterone rises after ovulation. Some feel steady; others notice slower energy.',
      'This is a good stretch to keep sleep and meals consistent.',
    ],
    tips: [
      'Watch for bloating or appetite shifts — log them without judgment.',
      'If cycles feel short or long, first-day markers matter most.',
    ],
    reliefHint: 'Bloating and craving support live under Relief → Physical.',
  },
  {
    key: 'pms',
    title: 'Premenstrual phase',
    subtitle: 'Sensitivity rises. Fewer commitments, more slack.',
    body: [
      'The last days before your period often bring mood, skin, or sleep changes.',
      'Your history can show what you usually log here — descriptive, not diagnostic.',
    ],
    tips: [
      'Soften the schedule when patterns say you need slack.',
      'Use Insights → Understanding for phase-specific context.',
    ],
    reliefHint: 'Mood swings, acne, insomnia — Relief matches common PMS symptoms.',
  },
];

export function educationForPhase(phase: EduPhase | null | undefined) {
  return PHASE_EDUCATION.find((p) => p.key === phase) || PHASE_EDUCATION[0];
}
