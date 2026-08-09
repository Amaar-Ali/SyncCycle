export type Flow = "light" | "medium" | "heavy";

export type Entry = {
  date: string; // yyyy-mm-dd
  flow?: Flow | null;
  firstDay?: boolean;
  symptoms: string[];
  mood?: string | null;
  notes?: string;
};

export type Phase = "menstrual" | "follicular" | "ovulation" | "luteal" | "pms";

export const PHASE_LABEL: Record<Phase, string> = {
  menstrual: "Menstrual",
  follicular: "Follicular",
  ovulation: "Ovulation",
  luteal: "Luteal",
  pms: "Premenstrual",
};

export const PHASE_NOTE: Record<Phase, string> = {
  menstrual: "Rest is productive. Keep the days soft and warm.",
  follicular: "Energy climbs. A good window for anything demanding.",
  ovulation: "Peak of the arc — social, sharp, expressive.",
  luteal: "Steady, inward. Protect sleep and routine.",
  pms: "Sensitivity rises. Fewer commitments, more slack.",
};

export const SYMPTOMS = [
  "Cramps",
  "Headache",
  "Bloating",
  "Fatigue",
  "Mood swings",
  "Acne",
  "Insomnia",
  "Cravings",
  "Anxiety",
  "Back pain",
  "Nausea",
  "Tender breasts",
] as const;

export const MOODS = ["Calm", "Happy", "Tired", "Irritable", "Anxious", "Low", "Energised"] as const;

export const toKey = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const diffDays = (a: Date, b: Date) =>
  Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000);

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const fmtLong = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

export const fmtShort = (d: Date) =>
  d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

export type CycleRecord = { start: string; length: number | null; periodLength: number };

export function buildCycles(entries: Entry[]): CycleRecord[] {
  const starts = entries
    .filter((e) => e.firstDay)
    .map((e) => e.date)
    .sort();
  return starts.map((start, i) => {
    const next = starts[i + 1];
    const length = next ? diffDays(fromKey(next), fromKey(start)) : null;
    let periodLength = 0;
    for (let k = 0; k < 12; k++) {
      const key = toKey(addDays(fromKey(start), k));
      const e = entries.find((x) => x.date === key);
      if (e?.flow) periodLength++;
      else if (k > 0) break;
    }
    return { start, length, periodLength: Math.max(periodLength, 1) };
  });
}

export type Stats = {
  cycles: CycleRecord[];
  avgCycle: number;
  avgPeriod: number;
  regularity: number; // 0-100
  lastStart: string | null;
  cycleDay: number | null;
  nextPeriod: Date | null;
  daysUntil: number | null;
  phase: Phase | null;
  confidence: number;
  predictions: { start: Date; end: Date }[];
  topSymptoms: { name: string; count: number }[];
  streak: number;
};

export function computeStats(entries: Entry[], today = new Date()): Stats {
  const cycles = buildCycles(entries);
  const lengths = cycles.map((c) => c.length).filter((n): n is number => !!n && n > 15 && n < 60);
  const avgCycle = lengths.length
    ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
    : 28;
  const periods = cycles.map((c) => c.periodLength).filter((n) => n > 0);
  const avgPeriod = periods.length
    ? Math.round(periods.reduce((a, b) => a + b, 0) / periods.length)
    : 5;

  const mean = avgCycle;
  const variance = lengths.length
    ? lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / lengths.length
    : 0;
  const sd = Math.sqrt(variance);
  const regularity = Math.max(0, Math.min(100, Math.round(100 - sd * 12)));

  const lastStart = cycles.length ? (cycles[cycles.length - 1]?.start ?? null) : null;
  const cycleDay = lastStart ? diffDays(today, fromKey(lastStart)) + 1 : null;
  const nextPeriod = lastStart ? addDays(fromKey(lastStart), avgCycle) : null;
  const daysUntil = nextPeriod ? diffDays(nextPeriod, today) : null;

  const phase = cycleDay ? phaseForDay(cycleDay, avgCycle, avgPeriod) : null;

  const confidence = Math.max(
    35,
    Math.min(96, Math.round(45 + cycles.length * 8 + regularity * 0.25)),
  );

  const predictions: { start: Date; end: Date }[] = [];
  if (lastStart) {
    for (let i = 1; i <= 3; i++) {
      const s = addDays(fromKey(lastStart), avgCycle * i);
      predictions.push({ start: s, end: addDays(s, avgPeriod - 1) });
    }
  }

  const counts = new Map<string, number>();
  entries.forEach((e) => e.symptoms.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1)));
  const topSymptoms = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const key = toKey(addDays(today, -i));
    if (entries.some((e) => e.date === key)) streak++;
    else if (i > 0) break;
  }

  return {
    cycles,
    avgCycle,
    avgPeriod,
    regularity,
    lastStart,
    cycleDay,
    nextPeriod,
    daysUntil,
    phase,
    confidence,
    predictions,
    topSymptoms,
    streak,
  };
}

export function phaseForDay(day: number, avgCycle: number, avgPeriod: number): Phase {
  const d = ((day - 1) % avgCycle) + 1;
  const ovulation = avgCycle - 14;
  if (d <= avgPeriod) return "menstrual";
  if (d >= ovulation - 1 && d <= ovulation + 1) return "ovulation";
  if (d < ovulation - 1) return "follicular";
  if (d > avgCycle - 5) return "pms";
  return "luteal";
}

export function phaseForDate(date: Date, stats: Stats): Phase | null {
  if (!stats.lastStart) return null;
  const day = diffDays(date, fromKey(stats.lastStart)) + 1;
  if (day < 1) {
    const back = ((day % stats.avgCycle) + stats.avgCycle) % stats.avgCycle || stats.avgCycle;
    return phaseForDay(back, stats.avgCycle, stats.avgPeriod);
  }
  return phaseForDay(day, stats.avgCycle, stats.avgPeriod);
}

export function isFertile(date: Date, stats: Stats): boolean {
  if (!stats.lastStart) return false;
  const day = ((diffDays(date, fromKey(stats.lastStart)) % stats.avgCycle) + stats.avgCycle) %
    stats.avgCycle + 1;
  const ov = stats.avgCycle - 14;
  return day >= ov - 4 && day <= ov + 1;
}
