import type { DayInfo } from '@/types/period';
import { PHASE_EDUCATION, educationForPhase } from '@/lib/cycleEducation';

export type NewHerePanel =
  | 'home'
  | 'learn'
  | 'period-101'
  | 'is-normal'
  | 'ask'
  | 'carry';

export interface Period101Topic {
  id: string;
  title: string;
  summary: string;
  body: string[];
}

export interface NormalTaxonomyItem {
  id: string;
  question: string;
  shortAnswer: string;
  detail: string;
  seeDoctorIf?: string;
}

export interface AskAnswer {
  id: string;
  question: string;
  answer: string;
  tags: string[];
}

/** Period basics — static education, not medical advice. */
export const PERIOD_101: Period101Topic[] = [
  {
    id: 'what-is-a-period',
    title: 'What is a period?',
    summary: 'Monthly bleeding as the uterine lining sheds.',
    body: [
      'A period is the bleeding part of the menstrual cycle. The uterus sheds its lining when pregnancy does not occur.',
      'Bleeding usually lasts 3–7 days. Color and amount can change day to day — that alone is often normal.',
      'SyncCycle tracks your days so patterns get clearer over time. It is wellness tracking, not a diagnosis.',
    ],
  },
  {
    id: 'cycle-length',
    title: 'How long is a cycle?',
    summary: 'Often 21–35 days from first day to next first day.',
    body: [
      'Cycle length is counted from the first day of one period to the day before the next period starts.',
      'Many cycles land between 21 and 35 days. Yours can vary with stress, sleep, illness, or life stage.',
      'Mark “First day of cycle” when bleeding starts so SyncCycle can estimate phases honestly.',
    ],
  },
  {
    id: 'phases',
    title: 'The four phases (plus PMS)',
    summary: 'Menstrual → follicular → ovulation → luteal (PMS near the end).',
    body: [
      'Menstrual: bleeding days. Follicular: energy often rises. Ovulation: mid-cycle fertile window. Luteal: steadier or slower. Premenstrual: last days before bleeding.',
      'SyncCycle estimates phases from your cycle length. Estimates improve after a few logged cycles.',
      'Open Learn → Understanding for phase-by-phase detail tied to your current day.',
    ],
  },
  {
    id: 'flow',
    title: 'Flow: light, medium, heavy',
    summary: 'Use relative labels — your normal is the baseline.',
    body: [
      'Light can mean spotting or needing a liner. Medium is a typical pad/tampon change every few hours. Heavy soaks protection quickly or includes large clots.',
      'Log flow as you experience it. Consistency of logging matters more than perfect medical precision.',
      'Sudden very heavy bleeding with dizziness or soaking through protection hourly deserves medical advice.',
    ],
  },
  {
    id: 'first-period',
    title: 'First periods & early cycles',
    summary: 'Irregular timing is common at the start.',
    body: [
      'Early cycles can be longer, shorter, or skip months while hormones settle.',
      'Track without pressure. Predictions stay rough until you have a few complete cycles.',
      'Pain that stops school/work, or bleeding that feels extreme for you, is worth checking with a clinician.',
    ],
  },
  {
    id: 'products',
    title: 'What to use',
    summary: 'Pads, tampons, cups, discs, period underwear — pick comfort.',
    body: [
      'There is no single “right” product. Many people mix options across days.',
      'Change regularly. Follow package guidance for cups/discs and wash hands.',
      'If something hurts, leaks badly, or smells off in a new way, switch products and consider medical advice.',
    ],
  },
];

export const IS_THIS_NORMAL: NormalTaxonomyItem[] = [
  {
    id: 'spotting',
    question: 'Is spotting between periods normal?',
    shortAnswer: 'Sometimes — especially around ovulation or with new birth control.',
    detail:
      'Light spotting mid-cycle can happen. Persistent spotting, post-sex bleeding, or spotting with pain needs a clinician’s view.',
    seeDoctorIf: 'Spotting lasts many days, is heavy, or comes with pelvic pain or fever.',
  },
  {
    id: 'clots',
    question: 'Are blood clots okay?',
    shortAnswer: 'Small clots on heavier days are common.',
    detail:
      'Coin-sized or smaller clots often appear when flow is heavier. Very large clots with soaking through protection hourly are different.',
    seeDoctorIf: 'Clots larger than a quarter with flooding, faintness, or extreme fatigue.',
  },
  {
    id: 'cramps',
    question: 'How bad can cramps be?',
    shortAnswer: 'Mild–moderate cramps are common; debilitating pain is not “just tough it out.”',
    detail:
      'Warmth, rest, hydration, and OTC pain relief (if safe for you) help many people. SyncCycle Relief has practical ideas.',
    seeDoctorIf: 'Pain that prevents daily life, worsens over cycles, or comes with vomiting/fever.',
  },
  {
    id: 'late',
    question: 'My period is late — panic?',
    shortAnswer: 'Stress, travel, illness, and weight change can delay a cycle.',
    detail:
      'If pregnancy is possible, take a test. Otherwise keep logging; one late cycle is common. Patterns matter more than a single delay.',
    seeDoctorIf: 'Missed periods for 3+ months (and not pregnant), or sudden change after always-regular cycles.',
  },
  {
    id: 'mood',
    question: 'Big mood swings before my period?',
    shortAnswer: 'Premenstrual mood shifts are very common.',
    detail:
      'Sleep, food, and softer schedules often help. Track mood in Log so you can see your pattern in Insights.',
    seeDoctorIf: 'Mood changes that feel unsafe, or severe PMS/PMDD symptoms disrupting life.',
  },
  {
    id: 'color',
    question: 'Brown or dark blood?',
    shortAnswer: 'Often older blood leaving slowly — especially start/end of period.',
    detail:
      'Pink, red, and brown can all appear in one cycle. Bright red with flooding is the pattern to watch more closely.',
    seeDoctorIf: 'Gray discharge, foul smell with fever, or color changes with severe pain.',
  },
  {
    id: 'irregular',
    question: 'Irregular cycles forever?',
    shortAnswer: 'Variation happens; chronic irregularity deserves a check-in.',
    detail:
      'Teens and perimenopause often see irregular timing. Tracking helps you describe patterns accurately to a clinician.',
    seeDoctorIf: 'Cycles shorter than ~21 or longer than ~45 days persistently, or bleeding between every cycle.',
  },
  {
    id: 'discharge',
    question: 'More discharge mid-cycle?',
    shortAnswer: 'Clearer, stretchier mucus around ovulation is typical.',
    detail:
      'Cervical mucus changes across the cycle. Itching, burning, or strong odor is a different category.',
    seeDoctorIf: 'Itch, burn, green/yellow discharge, or pain with urination.',
  },
];

export const ASK_SUGGESTED: AskAnswer[] = [
  {
    id: 'when-period',
    question: 'When will my next period start?',
    answer:
      'SyncCycle estimates from your last first-day marker and average cycle length. Open Home or Calendar for the countdown. Predictions get steadier after a few logged cycles — not a clinic-grade forecast.',
    tags: ['predictions', 'period'],
  },
  {
    id: 'what-phase',
    question: 'What phase am I in?',
    answer:
      'Home shows your estimated phase from cycle day. Tap the cycle hero in New Here to explore each phase. Estimates assume a typical ovulation timing relative to cycle length.',
    tags: ['phase'],
  },
  {
    id: 'first-day',
    question: 'How do I mark the start of my period?',
    answer:
      'Go to Log → turn on “First day of cycle” and choose a flow level, then save. That date anchors phases and predictions for everyone using your account data — including partner views if you share.',
    tags: ['log'],
  },
  {
    id: 'normal-cramps',
    question: 'Are my cramps normal?',
    answer:
      'Mild to moderate cramps are common. See Is This Normal → cramps for nuance. Open Relief for heat, rest, and gentle movement ideas. Debilitating pain is worth medical advice — SyncCycle cannot diagnose.',
    tags: ['symptoms', 'relief'],
  },
  {
    id: 'carry',
    question: 'What should I carry today?',
    answer:
      'Open “What should I carry?” on the New Here home for a phase-aware checklist (protection, pain relief, spare underwear, water). Adjust to your own flow history.',
    tags: ['carry'],
  },
  {
    id: 'partner',
    question: 'Can someone I trust see my cycle?',
    answer:
      'Yes — Profile lets you connect with a partner. You control what gets shared. Admin/partner console stays private to approved accounts only.',
    tags: ['share'],
  },
  {
    id: 'privacy',
    question: 'Is my data private?',
    answer:
      'Logs live in your account. App lock, share defaults, and export/import live under Profile. SyncCycle is a wellness tracker — not medical advice and not a public feed.',
    tags: ['privacy'],
  },
  {
    id: 'relief',
    question: 'What helps with bloating or fatigue?',
    answer:
      'Relief groups ideas by symptom (bloating, fatigue, cramps, mood, and more). Ideas are practical suggestions — not prescriptions. Log symptoms so Relief can highlight what you actually track.',
    tags: ['relief'],
  },
];

export const CARRY_BY_PHASE: Record<
  NonNullable<DayInfo['phase']>,
  { title: string; items: string[]; note: string }
> = {
  period: {
    title: 'Period days kit',
    items: [
      'Preferred protection (pad / tampon / cup / underwear)',
      'Spare underwear + small bag',
      'Pain relief you already use safely',
      'Heating patch or warm layer',
      'Water bottle + gentle snack',
    ],
    note: 'Pack for your heaviest usual day — better calm than scramble.',
  },
  follicular: {
    title: 'Post-period light kit',
    items: [
      'Liner in case of leftover spotting',
      'Lip balm / face wipe if skin is adjusting',
      'Water + protein snack for climbing energy',
    ],
    note: 'Usually lighter — still nice to have a liner the first clean days.',
  },
  ovulation: {
    title: 'Mid-cycle kit',
    items: [
      'Liner (ovulation spotting happens for some)',
      'Breathable underwear',
      'Water — peak-social days still need hydration',
    ],
    note: 'Fertile-window estimate only — not contraception advice.',
  },
  luteal: {
    title: 'Luteal steadiness kit',
    items: [
      'Comfort snack you won’t regret',
      'Light jacket / soft layer',
      'Notes app or SyncCycle log reminder',
    ],
    note: 'Protect sleep and routine; pack for comfort over intensity.',
  },
  pms: {
    title: 'Premenstrual kit',
    items: [
      'Protection — period may arrive early',
      'Pain relief + heat option',
      'Comfort snack + electrolytes/water',
      'Spare underwear',
      'Quiet playlist / soft earbuds if sensory load is high',
    ],
    note: 'Assume early arrival once — you’ll thank yourself.',
  },
};

export function whatsHappeningCopy(phase: DayInfo['phase'] | null | undefined) {
  const edu = educationForPhase(phase);
  return {
    title: edu.title,
    subtitle: edu.subtitle,
    body: edu.body[0],
    tip: edu.tips[0],
  };
}

export function learnHubCards() {
  return [
    {
      id: 'period-101' as const,
      title: 'Period 101',
      lede: 'Bleeding, cycle length, flow, and first periods — plain language.',
    },
    {
      id: 'is-normal' as const,
      title: 'Is this normal?',
      lede: 'Spotting, clots, cramps, late periods, mood — calm taxonomy.',
    },
    {
      id: 'phases' as const,
      title: 'Phase guide',
      lede: 'Menstrual through premenstrual — what often shifts.',
      external: 'understanding' as const,
    },
    {
      id: 'ask' as const,
      title: 'Ask SyncCycle',
      lede: 'Suggested questions with curated answers. No fake AI.',
    },
  ];
}

export { PHASE_EDUCATION, educationForPhase };
