import { PeriodEntry, CycleData, DayInfo } from '@/types/period';
import { calculateCyclePhase } from '@/utils/periodCalculations';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import { getMoodLabel } from '@/utils/moodUtils';

export type PhaseKey = NonNullable<DayInfo['phase']>;

export interface PhaseTrendItem {
  name: string;
  total: number;
  byPhase: Partial<Record<PhaseKey, number>>;
  /** Phase where this was logged most often (descriptive, not causal) */
  mostOftenPhase: PhaseKey | null;
  mostOftenLabel: string | null;
}

const MIN_ENTRIES_FOR_TRENDS = 5;
const MIN_PHASE_HITS = 2;

export function hasEnoughTrendData(entries: PeriodEntry[]) {
  return entries.length >= MIN_ENTRIES_FOR_TRENDS;
}

function phaseForEntry(entry: PeriodEntry, cycleData: CycleData): PhaseKey | null {
  if (!cycleData.lastPeriodStart) return null;
  const info = calculateCyclePhase(
    new Date(entry.date + 'T00:00:00'),
    new Date(cycleData.lastPeriodStart + 'T00:00:00'),
    cycleData.cycleLength || 28,
    cycleData.periodLength || 5,
  );
  return info.phase;
}

export function analyzeSymptomTrends(
  entries: PeriodEntry[],
  cycleData: CycleData,
): PhaseTrendItem[] {
  if (!hasEnoughTrendData(entries)) return [];

  const map: Record<string, Partial<Record<PhaseKey, number>> & { total: number }> = {};

  entries.forEach((entry) => {
    const phase = phaseForEntry(entry, cycleData);
    if (!phase) return;
    entry.symptoms?.forEach((s) => {
      if (!map[s]) map[s] = { total: 0 };
      map[s].total += 1;
      map[s][phase] = (map[s][phase] || 0) + 1;
    });
  });

  return Object.entries(map)
    .filter(([, v]) => v.total >= MIN_PHASE_HITS)
    .map(([name, v]) => {
      const phases = (['period', 'follicular', 'ovulation', 'luteal', 'pms'] as PhaseKey[])
        .map((p) => ({ p, n: v[p] || 0 }))
        .sort((a, b) => b.n - a.n);
      const top = phases[0];
      const mostOftenPhase = top && top.n >= MIN_PHASE_HITS ? top.p : null;
      return {
        name,
        total: v.total,
        byPhase: v,
        mostOftenPhase,
        mostOftenLabel: mostOftenPhase ? PHASE_LABEL[mostOftenPhase] : null,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function analyzeMoodTrends(
  entries: PeriodEntry[],
  cycleData: CycleData,
): PhaseTrendItem[] {
  if (!hasEnoughTrendData(entries)) return [];

  const map: Record<string, Partial<Record<PhaseKey, number>> & { total: number }> = {};

  entries.forEach((entry) => {
    if (!entry.mood) return;
    const phase = phaseForEntry(entry, cycleData);
    if (!phase) return;
    const key = entry.mood;
    if (!map[key]) map[key] = { total: 0 };
    map[key].total += 1;
    map[key][phase] = (map[key][phase] || 0) + 1;
  });

  return Object.entries(map)
    .filter(([, v]) => v.total >= MIN_PHASE_HITS)
    .map(([name, v]) => {
      const phases = (['period', 'follicular', 'ovulation', 'luteal', 'pms'] as PhaseKey[])
        .map((p) => ({ p, n: v[p] || 0 }))
        .sort((a, b) => b.n - a.n);
      const top = phases[0];
      const mostOftenPhase = top && top.n >= MIN_PHASE_HITS ? top.p : null;
      return {
        name: getMoodLabel(name),
        total: v.total,
        byPhase: v,
        mostOftenPhase,
        mostOftenLabel: mostOftenPhase ? PHASE_LABEL[mostOftenPhase] : null,
      };
    })
    .sort((a, b) => b.total - a.total);
}

/** Personalized phase insight from history — only when enough data. */
export function personalizedPhaseInsight(
  phase: PhaseKey | null,
  symptomTrends: PhaseTrendItem[],
  moodTrends: PhaseTrendItem[],
): string | null {
  if (!phase) return null;
  const sx = symptomTrends.filter((t) => t.mostOftenPhase === phase).slice(0, 2);
  const moods = moodTrends.filter((t) => t.mostOftenPhase === phase).slice(0, 1);
  if (sx.length === 0 && moods.length === 0) return null;

  const bits: string[] = [];
  if (sx.length) {
    bits.push(
      `${sx.map((s) => s.name).join(' & ')} logged most often during your ${PHASE_LABEL[phase].toLowerCase()} phase`,
    );
  }
  if (moods[0]) {
    bits.push(`mood leans ${moods[0].name.toLowerCase()}`);
  }
  return bits.join(' · ') + '. Not medical advice — just your pattern.';
}
