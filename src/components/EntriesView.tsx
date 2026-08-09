import React from 'react';
import { PeriodEntry } from '@/types/period';
import { Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { Page, PageHeader, SoftCard } from '@/components/layout-primitives';
import { getMoodEmoji, getMoodLabel } from '@/utils/moodUtils';
import { fmtLong } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';

interface EntriesViewProps {
  entries: PeriodEntry[];
  onEntryClick: (entry: PeriodEntry) => void;
}

const flowTone = (flow?: string) => {
  if (flow === 'heavy') return 'bg-primary';
  if (flow === 'medium') return 'bg-primary/70';
  if (flow === 'light') return 'bg-primary/40';
  return 'bg-border';
};

export default function EntriesView({ entries, onEntryClick }: EntriesViewProps) {
  const { toast } = useToast();
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const handleDelete = async (entry: PeriodEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!entry.id) return;
    if (!window.confirm(`Delete entry from ${fmtLong(new Date(entry.date + 'T00:00:00'))}?`)) {
      return;
    }
    setDeletingId(entry.id);
    try {
      await deleteDoc(doc(db, 'periodEntries', entry.id));
      toast({ title: 'Deleted', description: 'Entry removed.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete.', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Page>
      <PageHeader
        eyebrow="History"
        title="Your entries"
        lede={`${entries.length} days logged`}
      />

      {!entries.length ? (
        <SoftCard wash className="!p-6">
          <p className="font-display text-[1.35rem] font-medium tracking-tight">
            Your history starts empty
          </p>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">
            Log a day from Home or Log. First-day markers make phases and predictions real.
          </p>
        </SoftCard>
      ) : (
        <ul className="rise space-y-2.5">
          {entries.map((entry, i) => (
            <li
              key={entry.id || entry.date}
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              className="animate-in fade-in slide-in-from-bottom-2"
            >
              <button
                type="button"
                onClick={() => onEntryClick(entry)}
                className="soft-card quiet-ring flex w-full items-stretch gap-0 overflow-hidden p-0 text-left transition-transform duration-200 active:scale-[0.99]"
              >
                <span className={cn('w-1.5 shrink-0', flowTone(entry.flow))} />
                <div className="flex min-w-0 flex-1 items-start gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold tracking-tight">
                      {fmtLong(new Date(entry.date + 'T00:00:00'))}
                    </p>
                    <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                      {entry.flow && entry.flow !== 'none' ? `${entry.flow} flow` : 'No flow'}
                      {entry.isFirstDayOfCycle ? ' · cycle start' : ''}
                      {entry.mood
                        ? ` · ${getMoodEmoji(entry.mood)} ${getMoodLabel(entry.mood)}`
                        : ''}
                    </p>
                    {entry.symptoms?.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {entry.symptoms.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-coral-soft px-2 py-0.5 text-[0.65rem] font-bold text-primary"
                          >
                            {s}
                          </span>
                        ))}
                        {entry.symptoms.length > 4 ? (
                          <span className="rounded-full bg-surface px-2 py-0.5 text-[0.65rem] font-bold text-muted-foreground">
                            +{entry.symptoms.length - 4}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(entry, e)}
                    disabled={deletingId === entry.id}
                    className="quiet-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-coral-soft text-primary transition-transform active:scale-90"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
