import { useMemo, useState } from 'react';
import { Check, ChevronLeft, Copy, Share2 } from 'lucide-react';
import { PeriodEntry, CycleData } from '@/types/period';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import { calculateCyclePhase, getPredictedPeriods } from '@/utils/periodCalculations';
import { PHASE_LABEL, fmtShort } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface ShareCycleProps {
  periodEntries: PeriodEntry[];
  cycleData: CycleData;
  onBack: () => void;
}

export default function ShareCycle({ cycleData, onBack }: ShareCycleProps) {
  const { toast } = useToast();
  const [includeDay, setIncludeDay] = useState(true);
  const [includePhase, setIncludePhase] = useState(true);
  const [includeNext, setIncludeNext] = useState(true);
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const phase = calculateCyclePhase(
      today,
      new Date(cycleData.lastPeriodStart + 'T00:00:00'),
      cycleData.cycleLength,
      cycleData.periodLength,
    );
    const next = getPredictedPeriods(cycleData, 1)[0];
    return { phase, next };
  }, [cycleData]);

  const lines = useMemo(() => {
    const out: string[] = ['SyncCycle update'];
    if (includeDay) out.push(`Day ${snapshot.phase.dayOfCycle} of cycle`);
    if (includePhase && snapshot.phase.phase) {
      out.push(`Phase: ${PHASE_LABEL[snapshot.phase.phase]}`);
    }
    if (includeNext && snapshot.next) {
      out.push(`Next period ~ ${fmtShort(snapshot.next)}`);
    }
    out.push('(Shared deliberately — no symptoms, mood, or notes.)');
    return out.join('\n');
  }, [includeDay, includePhase, includeNext, snapshot]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      toast({ title: 'Copied', description: 'Share text ready.' });
    } catch {
      toast({ title: 'Copy failed', variant: 'destructive' });
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SyncCycle', text: lines });
        return;
      } catch {
        /* user cancel */
      }
    }
    await copy();
  };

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
        eyebrow="Share Cycle"
        title="Privacy-first snapshot"
        lede="Day, phase, and next period only by default. Symptoms, mood, and notes stay off."
      />

      <SoftCard className="rise mb-4 space-y-3">
        <ToggleRow label="Cycle day" on={includeDay} onToggle={() => setIncludeDay((v) => !v)} />
        <ToggleRow label="Current phase" on={includePhase} onToggle={() => setIncludePhase((v) => !v)} />
        <ToggleRow label="Next period estimate" on={includeNext} onToggle={() => setIncludeNext((v) => !v)} />
        <p className="pt-1 text-[0.7rem] text-muted-foreground">
          Medication, sexual activity, and private notes are never included.
        </p>
      </SoftCard>

      <SoftCard className="rise mb-4 !bg-surface">
        <pre className="whitespace-pre-wrap font-sans text-[0.875rem] leading-relaxed">{lines}</pre>
      </SoftCard>

      <div className="flex flex-col gap-2 sm:flex-row">
        <PillButton className="flex-1" onClick={nativeShare}>
          <Share2 className="mr-2 h-4 w-4" /> Share
        </PillButton>
        <PillButton className="flex-1 !bg-charcoal" onClick={copy}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </PillButton>
      </div>
    </Page>
  );
}

function ToggleRow({
  label,
  on,
  onToggle,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-3">
      <span className="text-[0.875rem] font-semibold">{label}</span>
      <span
        className={cn(
          'relative h-7 w-12 rounded-full transition-colors',
          on ? 'bg-primary' : 'bg-border',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all',
            on ? 'left-5' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}
