import { PeriodEntry, CycleData, DayInfo } from '@/types/period';
import { calculateCyclePhase } from '@/utils/periodCalculations';
import { getMoodLabel } from '@/utils/moodUtils';

export interface DerivedCycle {
  id: string;
  startDate: string;
  endDate: string | null;
  lengthDays: number | null;
  periodLength: number;
  isOngoing: boolean;
  entries: PeriodEntry[];
  topSymptoms: { name: string; count: number }[];
  dominantMood: string | null;
  phaseSegments: { phase: NonNullable<DayInfo['phase']>; startDay: number; endDay: number }[];
}

/** Derive historical cycles from period start markers — no invented cycles. */
export function deriveCycles(
  periodEntries: PeriodEntry[],
  defaults?: { cycleLength?: number; periodLength?: number },
): DerivedCycle[] {
  const starts = periodEntries
    .filter((e) => e.isFirstDayOfCycle)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (starts.length === 0) return [];

  const avgCycle = defaults?.cycleLength || 28;
  const avgPeriod = defaults?.periodLength || 5;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const cycles: DerivedCycle[] = [];

  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const startDate = new Date(start.date + 'T00:00:00');
    const nextStart = starts[i + 1] ? new Date(starts[i + 1].date + 'T00:00:00') : null;
    const isOngoing = !nextStart;
    let lengthDays: number | null = null;
    let endDate: string | null = null;

    if (nextStart) {
      lengthDays = Math.round((nextStart.getTime() - startDate.getTime()) / 86400000);
      if (lengthDays < 15 || lengthDays > 60) {
        // Still show the segment, but mark length as null if wildly off
        if (lengthDays < 10 || lengthDays > 90) continue;
      }
      const end = new Date(nextStart);
      end.setDate(end.getDate() - 1);
      endDate = end.toISOString().split('T')[0];
    } else {
      lengthDays = Math.round((today.getTime() - startDate.getTime()) / 86400000) + 1;
      endDate = null;
    }

    const cycleLen = lengthDays && lengthDays >= 15 && lengthDays <= 60 ? lengthDays : avgCycle;
    const rangeEnd = nextStart
      ? new Date(nextStart.getTime() - 86400000)
      : today;

    const entries = periodEntries
      .filter((e) => {
        const d = new Date(e.date + 'T00:00:00');
        return d >= startDate && d <= rangeEnd;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const periodDays = entries.filter((e) => e.flow && e.flow !== 'none').length;
    const periodLength = periodDays > 0 ? periodDays : avgPeriod;

    const symptomCount: Record<string, number> = {};
    const moodCount: Record<string, number> = {};
    entries.forEach((e) => {
      e.symptoms?.forEach((s) => {
        symptomCount[s] = (symptomCount[s] || 0) + 1;
      });
      if (e.mood) moodCount[e.mood] = (moodCount[e.mood] || 0) + 1;
    });

    const topSymptoms = Object.entries(symptomCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    const dominantMood =
      Object.entries(moodCount).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const phaseSegments = buildPhaseSegments(cycleLen, periodLength);

    cycles.push({
      id: start.date,
      startDate: start.date,
      endDate,
      lengthDays: isOngoing ? lengthDays : lengthDays && lengthDays >= 15 && lengthDays <= 60 ? lengthDays : lengthDays,
      periodLength,
      isOngoing,
      entries,
      topSymptoms,
      dominantMood,
      phaseSegments,
    });
  }

  return cycles.reverse(); // newest first
}

function buildPhaseSegments(cycleLen: number, periodLen: number) {
  const segments: DerivedCycle['phaseSegments'] = [];
  let current: NonNullable<DayInfo['phase']> | null = null;
  let segStart = 1;

  for (let day = 1; day <= cycleLen; day++) {
    const info = calculateCyclePhase(
      new Date(2000, 0, day),
      new Date(2000, 0, 1),
      cycleLen,
      periodLen,
    );
    const phase = info.phase || 'follicular';
    if (phase !== current) {
      if (current) {
        segments.push({ phase: current, startDay: segStart, endDay: day - 1 });
      }
      current = phase;
      segStart = day;
    }
  }
  if (current) {
    segments.push({ phase: current, startDay: segStart, endDay: cycleLen });
  }

  return segments;
}

export function cycleBarSegments(cycle: DerivedCycle, fallbackCycleLen = 28) {
  const len = cycle.lengthDays && cycle.lengthDays > 0 ? cycle.lengthDays : fallbackCycleLen;
  return cycle.phaseSegments.map((s) => ({
    ...s,
    pct: ((s.endDay - s.startDay + 1) / len) * 100,
  }));
}

export function formatDominantMood(mood: string | null) {
  if (!mood) return null;
  return getMoodLabel(mood);
}

export function hasEnoughCycleHistory(cycles: DerivedCycle[], minComplete = 1) {
  const complete = cycles.filter((c) => !c.isOngoing && c.lengthDays && c.lengthDays >= 15);
  return complete.length >= minComplete || cycles.length >= 1;
}

export function buildCycleDataFromEntries(periodEntries: PeriodEntry[]): CycleData {
  const firstDayEntries = periodEntries
    .filter((e) => e.isFirstDayOfCycle)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const cycleLengths: number[] = [];
  for (let i = 1; i < firstDayEntries.length; i++) {
    const diff = Math.round(
      (new Date(firstDayEntries[i].date).getTime() -
        new Date(firstDayEntries[i - 1].date).getTime()) /
        86400000,
    );
    if (diff >= 21 && diff <= 45) cycleLengths.push(diff);
  }
  const avgCycle = cycleLengths.length
    ? Math.round(cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length)
    : 28;

  const flowEntries = periodEntries.filter((e) => e.flow && e.flow !== 'none');
  const avgPeriodLength =
    firstDayEntries.length > 0
      ? Math.max(3, Math.round(flowEntries.length / firstDayEntries.length))
      : 5;

  const last = firstDayEntries[firstDayEntries.length - 1];

  return {
    lastPeriodStart: last?.date || new Date().toISOString().split('T')[0],
    cycleLength: cycleLengths.length ? cycleLengths[cycleLengths.length - 1] : avgCycle,
    averageCycleLength: avgCycle,
    periodLength: avgPeriodLength,
  };
}
