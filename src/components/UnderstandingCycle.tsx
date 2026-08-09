import { useMemo, useState } from 'react';
import { ChevronLeft, Leaf } from 'lucide-react';
import { PeriodEntry, CycleData } from '@/types/period';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import { PHASE_EDUCATION, educationForPhase } from '@/lib/cycleEducation';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import { calculateCyclePhase } from '@/utils/periodCalculations';
import {
  analyzeSymptomTrends,
  analyzeMoodTrends,
  personalizedPhaseInsight,
  hasEnoughTrendData,
} from '@/utils/phaseAnalytics';
import { cn } from '@/lib/utils';

interface UnderstandingCycleProps {
  periodEntries: PeriodEntry[];
  cycleData: CycleData;
  onBack: () => void;
  onNavigate?: (tab: string) => void;
}

export default function UnderstandingCycle({
  periodEntries,
  cycleData,
  onBack,
  onNavigate,
}: UnderstandingCycleProps) {
  const todayPhase = useMemo(() => {
    return calculateCyclePhase(
      new Date(),
      new Date(cycleData.lastPeriodStart + 'T00:00:00'),
      cycleData.cycleLength,
      cycleData.periodLength,
    ).phase;
  }, [cycleData]);

  const [active, setActive] = useState(todayPhase || 'period');
  const edu = educationForPhase(active);

  const symptomTrends = useMemo(
    () => analyzeSymptomTrends(periodEntries, cycleData),
    [periodEntries, cycleData],
  );
  const moodTrends = useMemo(
    () => analyzeMoodTrends(periodEntries, cycleData),
    [periodEntries, cycleData],
  );
  const personal = personalizedPhaseInsight(active, symptomTrends, moodTrends);
  const enough = hasEnoughTrendData(periodEntries);

  return (
    <Page>
      <button
        type="button"
        onClick={onBack}
        className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Insights
      </button>
      <PageHeader
        eyebrow="Understanding"
        title="Your cycle, explained"
        lede="Education first. Personal patterns only when you have enough logs."
      />

      <div className="rise mb-5 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {PHASE_EDUCATION.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setActive(p.key)}
            className={cn(
              'quiet-ring shrink-0 rounded-full px-3.5 py-2 text-[0.75rem] font-bold transition-all',
              active === p.key
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card text-muted-foreground shadow-card',
            )}
          >
            {PHASE_LABEL[p.key]}
          </button>
        ))}
      </div>

      <SoftCard wash className="rise mb-4">
        <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
          {edu.subtitle}
        </p>
        <h2 className="display mt-2 text-[1.75rem]">{edu.title}</h2>
        <div className="mt-4 space-y-3 text-[0.875rem] leading-relaxed text-muted-foreground">
          {edu.body.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
      </SoftCard>

      <SoftCard className="rise mb-4">
        <p className="text-[0.9375rem] font-bold">What helps</p>
        <ul className="mt-3 space-y-2">
          {edu.tips.map((t) => (
            <li key={t} className="flex gap-2 text-[0.8125rem] text-muted-foreground">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              {t}
            </li>
          ))}
        </ul>
      </SoftCard>

      <SoftCard className="rise mb-4">
        <p className="text-[0.9375rem] font-bold">From your history</p>
        {!enough ? (
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">
            Log at least 5 days (with phase anchors) to unlock personalized phase notes. No fake
            charts until then.
          </p>
        ) : personal ? (
          <p className="mt-2 text-[0.875rem] leading-relaxed">{personal}</p>
        ) : (
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">
            Not enough repeats in the {PHASE_LABEL[active]} phase yet. Keep logging — patterns need
            repeats, not guesses.
          </p>
        )}
      </SoftCard>

      {onNavigate ? (
        <PillButton className="w-full" onClick={() => onNavigate('relief')}>
          <Leaf className="mr-2 h-4 w-4" strokeWidth={2} />
          {edu.reliefHint}
        </PillButton>
      ) : null}
    </Page>
  );
}
