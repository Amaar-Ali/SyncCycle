import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, where, doc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { AlertCircle, BookOpen, CalendarHeart, Droplets, History, Share2, Sparkles, Target, TrendingUp } from 'lucide-react';
import { PeriodEntry } from '@/types/period';
import { calculateCyclePhase, getPredictedPeriods } from '@/utils/periodCalculations';
import { Page, PageHeader, SoftCard } from '@/components/layout-primitives';
import { PHASE_LABEL, PHASE_NOTE, fmtShort } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';
import TrendPanels from '@/components/TrendPanels';
import CycleRing from '@/components/CycleRing';
import { analyzeMoodTrends, analyzeSymptomTrends, personalizedPhaseInsight } from '@/utils/phaseAnalytics';

interface SymptomAnalysis {
  name: string;
  count: number;
  percentage: number;
}

interface CycleInsights {
  totalLoggedDays: number;
  averageCycleLength: number;
  averagePeriodLength: number;
  cycleRegularity: string;
  currentPhase: string;
  phaseKey: string;
  dayOfCycle: number;
  daysUntilNextPeriod: number;
  cycleProgress: number;
  predictedPeriods: Array<{ date: Date; confidence: number }>;
  symptomAnalysis: SymptomAnalysis[];
  cycleAccuracy: number;
}

interface AdminOverride {
  cycleLength?: number;
  lastPeriodStart?: string;
  periodLength?: number;
  note?: string;
  correctedAt?: string;
}

const moodEmojis: Record<string, string> = {
  happy: '😊',
  sad: '😢',
  anxious: '😰',
  calm: '😌',
  energetic: '⚡',
  tired: '😴',
  irritable: '😤',
  neutral: '😐',
};

const CyclePredictions = ({
  periodEntries,
  onNavigate,
}: {
  periodEntries: PeriodEntry[];
  onNavigate?: (tab: string) => void;
}) => {
  const { user } = useAuth();
  const [realTimeEntries, setRealTimeEntries] = useState<PeriodEntry[]>([]);
  const [adminOverride, setAdminOverride] = useState<AdminOverride | null>(null);

  useEffect(() => {
      if (!user) return;
      
    const q = query(
      collection(db, 'periodEntries'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const entries: PeriodEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        entries.push({
          id: doc.id,
          date: data.date,
          flow: data.flow || 'none',
          symptoms: data.symptoms || [],
          mood: data.mood || '',
          notes: data.notes || '',
          isFirstDayOfCycle: data.isFirstDayOfCycle || false
        });
      });
      setRealTimeEntries(entries);
    }, (error) => {
      console.error("Error loading period entries:", error);
      // Continue with empty array to prevent app crash
      setRealTimeEntries([]);
    });

    return unsubscribe;
  }, [user]);

  // Fetch admin override — real-time so corrections apply immediately
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists() && snap.data()?.adminOverride) {
        setAdminOverride(snap.data()!.adminOverride as AdminOverride);
      } else {
        setAdminOverride(null);
      }
    }, () => {});
    return unsub;
  }, [user]);

  const insights: CycleInsights = useMemo(() => {
    // Use realTimeEntries if available, otherwise fallback to periodEntries prop
    const entries = realTimeEntries.length > 0 ? realTimeEntries : periodEntries || [];
    
    if (entries.length === 0 && !adminOverride) {
      return {
        totalLoggedDays: 0,
        averageCycleLength: 28,
        averagePeriodLength: 5,
        cycleRegularity: 'Not enough data',
        currentPhase: 'Unknown',
        phaseKey: 'follicular',
        dayOfCycle: 0,
        daysUntilNextPeriod: 0,
        cycleProgress: 0,
        predictedPeriods: [],
        symptomAnalysis: [],
        cycleAccuracy: 0
      };
    }

    const totalLoggedDays = entries.length;
    const firstDayEntries = entries.filter(e => e.isFirstDayOfCycle).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    let averageCycleLength = 28;
    let cycleRegularity = 'Regular';
        
        if (firstDayEntries.length >= 2) {
      const cycleLengths = [];
      for (let i = 1; i < firstDayEntries.length; i++) {
        const prevDate = new Date(firstDayEntries[i - 1].date);
        const currentDate = new Date(firstDayEntries[i].date);
        const cycleLength = Math.round((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        cycleLengths.push(cycleLength);
      }
      
      if (cycleLengths.length > 0) {
        averageCycleLength = Math.round(cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length);
        const variance = cycleLengths.reduce((acc, length) => acc + Math.pow(length - averageCycleLength, 2), 0) / cycleLengths.length;
        const standardDeviation = Math.sqrt(variance);
        
        if (standardDeviation <= 2) {
          cycleRegularity = 'Very Regular';
        } else if (standardDeviation <= 4) {
          cycleRegularity = 'Regular';
            } else {
          cycleRegularity = 'Irregular';
        }
      }
    }

    // Apply admin override values — they take priority over computed values
    if (adminOverride?.cycleLength) averageCycleLength = adminOverride.cycleLength;

    const flowEntries = entries.filter(e => e.flow && e.flow !== 'none').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let averagePeriodLength = firstDayEntries.length > 0 ? Math.round(flowEntries.length / firstDayEntries.length) : 5;
    if (adminOverride?.periodLength) averagePeriodLength = adminOverride.periodLength;

    // Use admin-corrected last period start if provided, otherwise use computed
    let lastPeriodStart: Date;
    if (adminOverride?.lastPeriodStart) {
      lastPeriodStart = new Date(adminOverride.lastPeriodStart + 'T00:00:00');
    } else {
      lastPeriodStart = firstDayEntries.length > 0 ? new Date(firstDayEntries[firstDayEntries.length - 1].date) : new Date();
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Same phase engine as Home / Calendar — keep day & phase in sync
    const phaseInfo = calculateCyclePhase(
      today,
      lastPeriodStart,
      averageCycleLength,
      averagePeriodLength,
    );
    const dayOfCycle = phaseInfo.dayOfCycle;
    const daysUntilNextPeriod =
      averageCycleLength - ((dayOfCycle - 1) % averageCycleLength);
    const cycleProgress = ((dayOfCycle - 1) / averageCycleLength) * 100;
    const currentPhase = phaseInfo.phase
      ? PHASE_LABEL[phaseInfo.phase] || 'Follicular'
      : 'Unknown';
    const phaseKey = phaseInfo.phase || 'follicular';

    // Create proper CycleData object for getPredictedPeriods
    const cycleDataForPredictions = {
      cycleLength: averageCycleLength,
      periodLength: averagePeriodLength,
      lastPeriodStart: lastPeriodStart.toISOString().split('T')[0],
      averageCycleLength: averageCycleLength
    };

    // Get predicted periods and format them with confidence scores
    const predictedPeriodDates = getPredictedPeriods(cycleDataForPredictions, 3);
    const predictedPeriods = predictedPeriodDates.map((date, index) => ({
      date: date,
      confidence: Math.max(60, 95 - (index * 10)) // Decreasing confidence for future predictions
    }));

    const symptomCounts: { [key: string]: number } = {};
    entries.forEach(entry => {
      if (entry.symptoms) {
        entry.symptoms.forEach(symptom => {
          symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
        });
      }
    });

    const symptomAnalysis = Object.entries(symptomCounts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / totalLoggedDays) * 100)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const cycleAccuracy = firstDayEntries.length >= 3 ? Math.min(95, 60 + (firstDayEntries.length * 5)) : 60;

      return {
      totalLoggedDays,
      averageCycleLength,
      averagePeriodLength,
      cycleRegularity,
      currentPhase,
      phaseKey,
      dayOfCycle,
      daysUntilNextPeriod,
      cycleProgress,
      predictedPeriods,
      symptomAnalysis,
      cycleAccuracy
    };
  }, [realTimeEntries, periodEntries, adminOverride]);

  const entries = realTimeEntries.length > 0 ? realTimeEntries : periodEntries;

  const cycleDataForTrends = useMemo(
    () => ({
      cycleLength: insights.averageCycleLength,
      periodLength: insights.averagePeriodLength,
      lastPeriodStart: (() => {
        if (adminOverride?.lastPeriodStart) return adminOverride.lastPeriodStart;
        const starts = [...entries]
          .filter((e) => e.isFirstDayOfCycle)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return starts[starts.length - 1]?.date || new Date().toISOString().split('T')[0];
      })(),
      averageCycleLength: insights.averageCycleLength,
    }),
    [insights, entries, adminOverride],
  );

  const symptomTrends = useMemo(
    () => analyzeSymptomTrends(entries, cycleDataForTrends),
    [entries, cycleDataForTrends],
  );
  const moodTrends = useMemo(
    () => analyzeMoodTrends(entries, cycleDataForTrends),
    [entries, cycleDataForTrends],
  );
  const phasePersonal = personalizedPhaseInsight(
    (insights.phaseKey as 'period' | 'follicular' | 'ovulation' | 'luteal' | 'pms') || null,
    symptomTrends,
    moodTrends,
  );

  // Flow & mood pattern for the last 14 days — pure CSS, no chart library
  const last14 = useMemo(() => {
    const flowMap: Record<string, number> = { none: 0, light: 1, medium: 2, heavy: 3 };
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      return d.toISOString().split('T')[0];
    });
    return days.map((date) => {
      const entry = entries.find((e) => e.date === date);
      return {
        date,
        flow: entry?.flow && entry.flow !== 'none' ? flowMap[entry.flow] ?? 0 : 0,
        hasMood: !!entry?.mood,
        hasEntry: !!entry,
      };
    });
  }, [entries]);
  const hasRecentPattern = last14.some((d) => d.hasEntry);

  const showOvulationNote =
    insights.phaseKey === 'follicular' || insights.phaseKey === 'ovulation';
  const showPmsNote =
    insights.phaseKey === 'pms' ||
    (insights.phaseKey === 'luteal' && insights.daysUntilNextPeriod <= 7);
  const hasNotable = showOvulationNote || showPmsNote;

  return (
    <Page>
      <PageHeader
        eyebrow="Insights"
        title="Your cycle story"
        lede="Length, regularity, and predictions — honest math from your logs."
      />

      {onNavigate ? (
        <div className="rise mb-5 grid grid-cols-3 gap-2">
          <HubChip
            icon={History}
            label="My Cycles"
            tone="bg-coral-soft text-primary"
            iconTone="bg-card/85 text-primary"
            onClick={() => onNavigate('my-cycles')}
          />
          <HubChip
            icon={BookOpen}
            label="Understanding"
            tone="bg-lavender-soft text-lavender"
            iconTone="bg-card/85 text-lavender"
            onClick={() => onNavigate('understanding')}
          />
          <HubChip
            icon={Share2}
            label="Share"
            tone="bg-peach-soft text-peach"
            iconTone="bg-card/85 text-peach"
            onClick={() => onNavigate('share-cycle')}
          />
        </div>
      ) : null}

      {adminOverride ? (
        <SoftCard className="rise mb-4 !bg-peach-soft border-transparent">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach" strokeWidth={2} />
            <div className="min-w-0">
              <p className="text-[0.875rem] font-bold">Cycle data adjusted</p>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                Your partner corrected your cycle so predictions stay accurate.
                {adminOverride.note ? ` · "${adminOverride.note}"` : ''}
              </p>
            </div>
          </div>
        </SoftCard>
      ) : null}

      {insights.totalLoggedDays === 0 && !adminOverride ? (
        <SoftCard className="rise">
          <p className="display text-[1.75rem]">Nothing logged yet</p>
          <p className="mt-3 text-[0.9375rem] text-muted-foreground">
            Log your first entry to unlock phase, predictions, and patterns.
          </p>
        </SoftCard>
      ) : (
        <>
          <SoftCard wash className="rise mb-4 overflow-hidden !p-5">
            <div className="flex flex-col items-center sm:flex-row sm:items-start sm:gap-4">
              <CycleRing
                cycleDay={insights.dayOfCycle}
                cycleLength={insights.averageCycleLength || 28}
                periodLength={insights.averagePeriodLength || 5}
                phase={insights.phaseKey}
                size={200}
                compact
              />
              <div className="mt-3 min-w-0 flex-1 text-center sm:mt-6 sm:text-left">
                <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                  Today
                </p>
                <p
                  className={cn(
                    'mt-2 text-[0.9375rem] font-bold',
                    insights.phaseKey === 'period' && 'text-primary',
                    insights.phaseKey === 'follicular' && 'text-phase-follicular',
                    insights.phaseKey === 'ovulation' && 'text-lavender',
                    (insights.phaseKey === 'luteal' || insights.phaseKey === 'pms') && 'text-peach',
                  )}
                >
                  {insights.currentPhase} phase
                </p>
                <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
                  {PHASE_NOTE[insights.phaseKey] || PHASE_NOTE.follicular}
                </p>
                {phasePersonal ? (
                  <p className="mt-3 rounded-2xl bg-card/70 px-3 py-2 text-[0.75rem] leading-relaxed text-foreground">
                    {phasePersonal}
                  </p>
                ) : null}
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[0.7rem] font-semibold text-muted-foreground">
                    <span>Cycle progress</span>
                    <span>
                      {insights.daysUntilNextPeriod > 0
                        ? `${insights.daysUntilNextPeriod}d to period`
                        : 'On track'}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-card/70">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-700"
                      style={{ width: `${Math.min(Math.max(insights.cycleProgress, 0), 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SoftCard>

          <div className="rise mb-6 grid grid-cols-2 gap-3">
            <MetricCard icon={TrendingUp} tone="bg-coral-soft text-primary" value={insights.averageCycleLength} unit="days" label="Avg cycle" />
            <MetricCard icon={Droplets} tone="bg-lavender-soft text-lavender" value={insights.averagePeriodLength} unit="days" label="Avg period" />
            <MetricCard icon={Target} tone="bg-phase-follicular/15 text-phase-follicular" value={`${insights.cycleAccuracy}%`} label="Accuracy" />
            <MetricCard icon={CalendarHeart} tone="bg-peach-soft text-peach" value={insights.totalLoggedDays} label="Days logged" />
          </div>
          <p className="mb-8 text-[0.75rem] font-medium text-muted-foreground">
            {insights.cycleRegularity} · from your history
          </p>

          <section className="mb-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-[0.9375rem] font-extrabold">Predicted periods</h3>
              <span className="text-[0.7rem] font-semibold text-muted-foreground">{insights.cycleAccuracy}% confidence</span>
            </div>
            {insights.predictedPeriods.length > 0 ? (
              <ul className="space-y-2.5">
                {insights.predictedPeriods.map((p, i) => (
                  <li key={i}>
                    <SoftCard className="!flex !items-center !gap-3 !p-3.5 transition-transform active:scale-[0.99]">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral-soft text-[0.8125rem] font-extrabold text-primary">
                        {p.date.getDate()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">
                          {fmtShort(p.date)}
                          <span className="ml-1.5 text-[0.75rem] font-medium text-muted-foreground">
                            {p.date.toLocaleDateString(undefined, { weekday: 'short' })}
                          </span>
                        </p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${p.confidence}%` }} />
                        </div>
                      </div>
                      <span className="shrink-0 text-[0.75rem] font-bold tabular-nums text-muted-foreground">{Math.round(p.confidence)}%</span>
                    </SoftCard>
                  </li>
                ))}
              </ul>
            ) : (
              <SoftCard><p className="text-[0.875rem] text-muted-foreground">Log more entries to see predictions.</p></SoftCard>
            )}
          </section>

          {hasNotable ? (
            <section className="mb-8">
              <h3 className="mb-3 text-[0.9375rem] font-extrabold">Notable this cycle</h3>
              <ul className="space-y-2.5">
                {showOvulationNote ? (
                  <li>
                    <SoftCard className="!flex !items-center !gap-3 !border-lavender/20 !bg-lavender-soft/60 !p-4">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-lavender" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">Ovulation window</p>
                        <p className="text-[0.75rem] text-muted-foreground">Approaching soon</p>
                      </div>
                      <span className="text-[0.75rem] font-bold text-lavender">~{Math.max(0, 14 - insights.dayOfCycle)}d</span>
                    </SoftCard>
                  </li>
                ) : null}
                {showPmsNote ? (
                  <li>
                    <SoftCard className="!flex !items-center !gap-3 !border-peach/20 !bg-peach-soft !p-4">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-peach" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">PMS window</p>
                        <p className="text-[0.75rem] text-muted-foreground">Soften the schedule</p>
                      </div>
                      <span className="text-[0.75rem] font-bold text-peach">Active</span>
                    </SoftCard>
                  </li>
                ) : null}
              </ul>
            </section>
          ) : null}

          <TrendPanels
            entries={entries}
            symptomTrends={symptomTrends}
            moodTrends={moodTrends}
          />

          {insights.symptomAnalysis.length > 0 ? (
            <section className="mb-8">
              <h3 className="mb-3 text-[0.9375rem] font-extrabold">Top symptoms (all time)</h3>
              <SoftCard className="!p-4">
                <ul className="space-y-4">
                  {insights.symptomAnalysis.map((s, i) => (
                    <li key={s.name} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3">
                      <span className="truncate text-[0.8125rem] font-semibold capitalize">{s.name}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-surface-strong">
                        <span className="block h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${s.percentage}%`, opacity: 1 - i * 0.12 }} />
                      </span>
                      <span className="text-[0.7rem] font-bold tabular-nums text-muted-foreground">{s.count}</span>
                    </li>
                  ))}
                </ul>
              </SoftCard>
            </section>
          ) : null}

          <section className="mb-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-[0.9375rem] font-extrabold">Recent entries</h3>
              <span className="text-[0.7rem] font-semibold text-muted-foreground">{realTimeEntries.length} logged</span>
            </div>
            {realTimeEntries.length === 0 ? (
              <SoftCard><p className="text-[0.875rem] text-muted-foreground">No entries yet.</p></SoftCard>
            ) : (
              <ul className="space-y-2">
                {realTimeEntries
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((entry) => (
                    <li key={entry.id}>
                      <SoftCard className="!flex !items-center !justify-between !gap-3 !p-3.5">
                        <span className="min-w-0 truncate text-[0.875rem] font-semibold">
                          {new Date(entry.date + 'T00:00:00').toLocaleDateString(undefined, {
                            month: 'short', day: 'numeric', year: 'numeric',
                          })}
                          {entry.flow && entry.flow !== 'none' ? (
                            <span className="font-medium text-muted-foreground"> · {entry.flow} flow</span>
                          ) : null}
                          {entry.mood ? <span className="font-medium text-muted-foreground"> · {entry.mood}</span> : null}
                        </span>
                        <span className="shrink-0 text-[0.7rem] font-bold text-muted-foreground">
                          {entry.symptoms?.length ? `${entry.symptoms.length} sx` : ''}
                        </span>
                      </SoftCard>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          {realTimeEntries.filter((e) => e.mood).length > 0 ? (
            <section className="mb-8">
              <h3 className="mb-3 text-[0.9375rem] font-extrabold">Mood — last 7 days</h3>
              <div className="flex flex-wrap gap-2">
                {realTimeEntries
                  .filter((e) => e.mood)
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 7)
                  .map((entry) => (
                    <span key={entry.id} className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1.5 text-[0.75rem] font-semibold capitalize">
                      <span aria-hidden>{moodEmojis[entry.mood] || '😊'}</span>
                      {entry.mood}
                    </span>
                  ))}
              </div>
            </section>
          ) : null}

          {hasRecentPattern ? (
            <section className="mb-8">
              <h3 className="mb-3 text-[0.9375rem] font-extrabold">Last 14 days</h3>
              <SoftCard className="!p-4">
                <div className="flex h-16 items-end gap-1.5">
                  {last14.map((d, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex-1 rounded-md transition-all duration-500',
                        d.flow > 0 ? 'bg-primary/70' : 'bg-surface-strong',
                      )}
                      style={{ height: d.flow > 0 ? `${20 + d.flow * 26}%` : '12%' }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-[0.7rem] font-medium text-muted-foreground">Flow intensity</p>
              </SoftCard>
            </section>
          ) : null}

          <p className="max-w-2xl text-[0.75rem] leading-relaxed text-muted-foreground">
            Predictions use your average cycle length and most recent start. Accuracy improves with each logged cycle.
          </p>
        </>
      )}
    </Page>
  );
};

function MetricCard({
  icon: Icon,
  tone,
  value,
  unit,
  label,
}: {
  icon: typeof TrendingUp;
  tone: string;
  value: string | number;
  unit?: string;
  label: string;
}) {
  return (
    <SoftCard className="!p-3.5 transition-transform active:scale-[0.98]">
      <div className={cn('mb-3 flex h-9 w-9 items-center justify-center rounded-xl', tone)}>
        <Icon className="h-4 w-4" strokeWidth={2} />
      </div>
      <p className="font-display text-[1.5rem] font-extrabold leading-none tracking-tight">
        {value}
        {unit ? <span className="ml-1 text-[0.75rem] font-semibold text-muted-foreground">{unit}</span> : null}
      </p>
      <p className="mt-1 text-[0.7rem] font-semibold text-muted-foreground">{label}</p>
    </SoftCard>
  );
}

function HubChip({
  icon: Icon,
  label,
  onClick,
  tone,
  iconTone,
}: {
  icon: typeof Sparkles;
  label: string;
  onClick: () => void;
  tone: string;
  iconTone: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'quiet-ring soft-card flex min-w-0 w-full flex-col items-center gap-2 overflow-hidden border-transparent px-2 py-3.5 text-center shadow-sm transition-all duration-300 ease-quiet hover:-translate-y-0.5 hover:shadow-card active:scale-[0.97]',
        tone,
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm',
          iconTone,
        )}
      >
        <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.25} />
      </span>
      <span className="w-full min-w-0 whitespace-normal break-words text-center text-[0.62rem] font-extrabold leading-[1.15] tracking-tight hyphens-auto sm:text-[0.68rem]">
        {label}
      </span>
    </button>
  );
}

export default CyclePredictions;
