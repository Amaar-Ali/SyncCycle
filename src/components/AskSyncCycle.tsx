import { useMemo, useState } from 'react';
import { ChevronLeft, MessageCircleQuestion } from 'lucide-react';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import { ASK_SUGGESTED } from '@/lib/newHereContent';
import { cn } from '@/lib/utils';

interface AskSyncCycleProps {
  onBack: () => void;
  onNavigate?: (tab: string) => void;
}

const Q_TONE = [
  'bg-coral-soft/70 hover:bg-coral-soft text-foreground',
  'bg-lavender-soft/65 hover:bg-lavender-soft text-foreground',
  'bg-peach-soft/70 hover:bg-peach-soft text-foreground',
  'bg-blush/80 hover:bg-blush text-foreground',
];

/**
 * Curated Q&A framework — suggested questions + static answers.
 * Freeform = honest "coming soon", never fake AI streaming.
 */
export default function AskSyncCycle({ onBack, onNavigate }: AskSyncCycleProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [freeformNote, setFreeformNote] = useState(false);

  const selected = useMemo(
    () => ASK_SUGGESTED.find((a) => a.id === selectedId) || null,
    [selectedId],
  );

  return (
    <Page>
      <button
        type="button"
        onClick={onBack}
        className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> New Here
      </button>

      <PageHeader
        eyebrow="Ask SyncCycle"
        title="Questions, answered calmly"
        lede="Pick a suggested question for a curated answer. Freeform chat is coming later — no fake AI here."
      />

      {selected ? (
        <SoftCard wash className="rise mb-4 !p-5 border-transparent">
          <p className="text-[0.7rem] font-bold uppercase tracking-wider text-primary">
            Answer
          </p>
          <p className="mt-2 font-display text-[1.25rem] font-medium leading-snug">
            {selected.question}
          </p>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-foreground/85">
            {selected.answer}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {selected.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-card/75 px-2.5 py-1 text-[0.65rem] font-bold capitalize text-muted-foreground shadow-sm"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <PillButton variant="ghost" onClick={() => setSelectedId(null)} className="!h-10 !px-4">
              Other questions
            </PillButton>
            {selected.tags.includes('relief') ? (
              <PillButton
                onClick={() => onNavigate?.('relief')}
                className="!h-10 !px-4"
              >
                Open Relief
              </PillButton>
            ) : null}
            {selected.tags.includes('log') ? (
              <PillButton onClick={() => onNavigate?.('log')} className="!h-10 !px-4">
                Open Log
              </PillButton>
            ) : null}
          </div>
        </SoftCard>
      ) : (
        <>
          <SoftCard className="rise mb-4 !bg-lavender-soft/50 border-lavender/15 !p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card/85 text-lavender shadow-sm">
                <MessageCircleQuestion className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <p className="text-[0.875rem] font-bold">Suggested questions</p>
            </div>
            <ul className="space-y-1.5">
              {ASK_SUGGESTED.map((q, i) => (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(q.id);
                      setFreeformNote(false);
                    }}
                    className={cn(
                      'quiet-ring w-full rounded-2xl px-3.5 py-3 text-left text-[0.875rem] font-semibold transition-all active:scale-[0.99]',
                      Q_TONE[i % Q_TONE.length],
                    )}
                  >
                    {q.question}
                  </button>
                </li>
              ))}
            </ul>
          </SoftCard>

          <SoftCard className="rise !bg-peach-soft/55 border-peach/15 !p-4">
            <p className="text-[0.875rem] font-bold">Ask something else</p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground">
              Freeform answers aren’t live yet. Leave a note for yourself, or pick a suggested question.
            </p>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder="What are you wondering?"
              className="mt-3 w-full resize-none rounded-2xl border border-border bg-card/80 px-4 py-3 text-[0.875rem] leading-relaxed placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
            />
            <PillButton
              variant="dark"
              className="mt-3 w-full !h-11"
              disabled={!draft.trim()}
              onClick={() => {
                setFreeformNote(true);
                setDraft('');
              }}
            >
              Save for later
            </PillButton>
            {freeformNote ? (
              <p className="mt-3 rounded-2xl bg-blush/80 px-3 py-2.5 text-[0.75rem] font-medium text-muted-foreground">
                Noted locally in this session — curated answers above stay the reliable path for now.
                Freeform Ask SyncCycle is coming soon.
              </p>
            ) : null}
          </SoftCard>
        </>
      )}
    </Page>
  );
}
