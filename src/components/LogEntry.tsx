import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { PeriodEntry } from '@/types/period';
import { useToast } from '@/hooks/use-toast';
import { moodOptions } from '@/utils/moodUtils';
import { SYMPTOM_LIBRARY, SYMPTOM_CATEGORIES, type SymptomCategory } from '@/lib/symptoms';
import { Page, PageHeader, PillButton, SoftCard } from '@/components/layout-primitives';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { fmtLong } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';

interface LogEntryProps {
  onSaveEntry: (entry: PeriodEntry) => Promise<void>;
  selectedDate: string;
  /** New Here: progressive disclosure for mood/symptoms */
  newHereMode?: boolean;
  /** Existing logs — used to prefill / edit same-day entry */
  periodEntries?: PeriodEntry[];
}

const COMMON_SYMPTOMS = [
  'Cramps',
  'Headache',
  'Bloating',
  'Fatigue',
  'Mood swings',
  'Breast tenderness',
];

const PRIMARY_MOODS = ['happy', 'calm', 'tired', 'anxious', 'sad', 'irritated'];

const FLOWS: {
  id: 'light' | 'medium' | 'heavy';
  label: string;
  hint: string;
  drops: number;
}[] = [
  { id: 'light', label: 'Light', hint: 'Spotting', drops: 1 },
  { id: 'medium', label: 'Medium', hint: 'Regular', drops: 2 },
  { id: 'heavy', label: 'Heavy', hint: 'Heavy', drops: 3 },
];

function applyEntryToForm(
  existing: PeriodEntry | undefined,
  setFlow: (v: 'light' | 'medium' | 'heavy' | null) => void,
  setSymptoms: (v: string[]) => void,
  setMood: (v: string) => void,
  setNotes: (v: string) => void,
  setIsFirstDayOfCycle: (v: boolean) => void,
) {
  if (!existing) {
    setFlow(null);
    setSymptoms([]);
    setMood('');
    setNotes('');
    setIsFirstDayOfCycle(false);
    return;
  }
  const f = existing.flow;
  setFlow(f === 'light' || f === 'medium' || f === 'heavy' ? f : null);
  setSymptoms(existing.symptoms || []);
  setMood(existing.mood || '');
  setNotes(existing.notes || '');
  setIsFirstDayOfCycle(!!existing.isFirstDayOfCycle);
}

export default function LogEntry({
  onSaveEntry,
  selectedDate,
  newHereMode = false,
  periodEntries = [],
}: LogEntryProps) {
  const { toast } = useToast();
  const [date, setDate] = useState(selectedDate || new Date().toISOString().split('T')[0]);
  const [flow, setFlow] = useState<'light' | 'medium' | 'heavy' | null>(null);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [mood, setMood] = useState('');
  const [notes, setNotes] = useState('');
  const [isFirstDayOfCycle, setIsFirstDayOfCycle] = useState(false);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [dateOpen, setDateOpen] = useState(false);
  const [symptomFilter, setSymptomFilter] = useState<SymptomCategory | 'all'>('all');
  const [showMoreSymptoms, setShowMoreSymptoms] = useState(!newHereMode);
  const [showMoreMoods, setShowMoreMoods] = useState(!newHereMode);
  const [showNotes, setShowNotes] = useState(!newHereMode);
  const [pickerMonth, setPickerMonth] = useState(() => {
    const d = new Date((selectedDate || new Date().toISOString().split('T')[0]) + 'T00:00:00');
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const existingForDate = useMemo(
    () => periodEntries.find((e) => e.date === date),
    [periodEntries, date],
  );

  const visibleSymptoms = useMemo(() => {
    const base =
      symptomFilter === 'all'
        ? SYMPTOM_LIBRARY
        : SYMPTOM_LIBRARY.filter((s) => s.category === symptomFilter);
    if (!newHereMode || showMoreSymptoms || symptomFilter !== 'all') return base;
    return base.filter((s) => COMMON_SYMPTOMS.includes(s.id));
  }, [symptomFilter, newHereMode, showMoreSymptoms]);

  const visibleMoods = useMemo(() => {
    if (!newHereMode || showMoreMoods) return moodOptions;
    return moodOptions.filter((m) => PRIMARY_MOODS.includes(m.value));
  }, [newHereMode, showMoreMoods]);

  useEffect(() => {
    const next = selectedDate || new Date().toISOString().split('T')[0];
    setDate(next);
    setSaving('idle');
    setShowMoreSymptoms(!newHereMode);
    setShowMoreMoods(!newHereMode);
    setShowNotes(!newHereMode);
    const d = new Date(next + 'T00:00:00');
    setPickerMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  }, [selectedDate, newHereMode]);

  // Prefill when date changes or entries load for that day
  useEffect(() => {
    applyEntryToForm(
      existingForDate,
      setFlow,
      setSymptoms,
      setMood,
      setNotes,
      setIsFirstDayOfCycle,
    );
    if (existingForDate?.notes) setShowNotes(true);
  }, [existingForDate]);

  const pickerDays = useMemo(() => {
    const first = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let i = 1; i <= total; i++) {
      cells.push(new Date(pickerMonth.getFullYear(), pickerMonth.getMonth(), i));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [pickerMonth]);

  const todayKey = new Date().toISOString().split('T')[0];

  const toggleSymptom = (s: string) =>
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const handleSave = async () => {
    if (flow === null && isFirstDayOfCycle) {
      toast({
        title: 'Flow required',
        description: 'Select a flow level for the first day of your cycle.',
        variant: 'destructive',
      });
      return;
    }
    try {
      setSaving('saving');
      await onSaveEntry({
        id: existingForDate?.id,
        date,
        flow: flow || 'none',
        symptoms,
        mood,
        notes: notes.trim(),
        isFirstDayOfCycle,
      });
      setSaving('saved');
      // Keep form filled after upsert (edit same day)
      setTimeout(() => setSaving('idle'), 1600);
    } catch {
      setSaving('idle');
    }
  };

  return (
    <Page>
      <PageHeader
        eyebrow={newHereMode ? 'Gentle log' : 'Daily log'}
        title={newHereMode ? 'Start with the basics' : 'How are you today?'}
        lede={
          newHereMode
            ? `${fmtLong(new Date(date + 'T00:00:00'))} · expand details when you’re ready`
            : `${fmtLong(new Date(date + 'T00:00:00'))}${
                existingForDate ? ' · editing this day' : ''
              }`
        }
        aside={
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="quiet-ring inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[0.75rem] font-bold shadow-card transition-transform active:scale-95"
              >
                <CalendarDays className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
                {new Date(date + 'T00:00:00').toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-[min(18.5rem,calc(100vw-2rem))] rounded-[1.5rem] border-border bg-card p-3 shadow-float"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[0.875rem] font-extrabold">
                  {pickerMonth.toLocaleDateString(undefined, { month: 'long' })}{' '}
                  <span className="text-muted-foreground">{pickerMonth.getFullYear()}</span>
                </p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="quiet-ring flex h-8 w-8 items-center justify-center rounded-full bg-surface"
                    onClick={() =>
                      setPickerMonth(
                        new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() - 1, 1),
                      )
                    }
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="quiet-ring flex h-8 w-8 items-center justify-center rounded-full bg-surface"
                    onClick={() =>
                      setPickerMonth(
                        new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 1),
                      )
                    }
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <div
                    key={`${d}${i}`}
                    className="pb-1 text-center text-[0.6rem] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    {d}
                  </div>
                ))}
                {pickerDays.map((day, i) => {
                  if (!day) return <div key={`e${i}`} className="aspect-square" />;
                  const key = day.toISOString().split('T')[0];
                  const selected = key === date;
                  const isToday = key === todayKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setDate(key);
                        setDateOpen(false);
                      }}
                      className={cn(
                        'aspect-square rounded-xl text-[0.75rem] font-bold transition-all active:scale-95',
                        selected && 'bg-primary text-white shadow-sm',
                        !selected && isToday && 'bg-coral-soft text-primary',
                        !selected && !isToday && 'hover:bg-surface',
                      )}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setDate(todayKey);
                  setDateOpen(false);
                }}
                className="mt-3 w-full rounded-full bg-surface py-2 text-[0.75rem] font-bold text-foreground transition-colors hover:bg-surface-strong"
              >
                Jump to today
              </button>
            </PopoverContent>
          </Popover>
        }
      />

      <div className="rise space-y-5">
        {/* Flow */}
        <SoftCard className="!p-4">
          <p className="mb-3 text-[0.9375rem] font-bold">Flow</p>
          <div className="grid grid-cols-3 gap-2">
            {FLOWS.map((f) => {
              const active = flow === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFlow(active ? null : f.id)}
                  className={cn(
                    'quiet-ring flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-2 py-4 transition-all active:scale-[0.97]',
                    active
                      ? 'border-primary bg-coral-soft shadow-sm'
                      : 'border-transparent bg-surface hover:bg-surface-strong',
                  )}
                >
                  <div className="flex items-end gap-0.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          'rounded-full transition-colors',
                          i < f.drops
                            ? active
                              ? 'bg-primary'
                              : 'bg-primary/35'
                            : 'bg-border',
                          i === 0 ? 'h-3 w-2.5' : i === 1 ? 'h-4 w-2.5' : 'h-5 w-2.5',
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-[0.8125rem] font-bold">{f.label}</span>
                  <span className="text-[0.65rem] text-muted-foreground">{f.hint}</span>
                </button>
              );
            })}
          </div>
        </SoftCard>

        {/* Cycle start */}
        <SoftCard className="!p-4">
          <button
            type="button"
            onClick={() => setIsFirstDayOfCycle((v) => !v)}
            className="flex w-full min-w-0 items-center justify-between gap-4"
          >
            <div className="text-left">
              <p className="text-[0.9375rem] font-bold">First day of cycle</p>
              <p className="mt-0.5 text-[0.75rem] text-muted-foreground">
                Anchors predictions & phases
              </p>
            </div>
            <span
              className={cn(
                'relative h-7 w-12 rounded-full transition-colors',
                isFirstDayOfCycle ? 'bg-primary' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-6 w-6 rounded-full bg-card shadow transition-all',
                  isFirstDayOfCycle ? 'left-5' : 'left-0.5',
                )}
              />
            </span>
          </button>
        </SoftCard>

        {/* Symptoms grid */}
        <SoftCard className="!p-4">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <p className="min-w-0 text-[0.9375rem] font-bold">Symptoms</p>
            <p className="shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
              {symptoms.length} selected
            </p>
          </div>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SYMPTOM_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSymptomFilter(c.id)}
                className={cn(
                  'quiet-ring shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-bold',
                  symptomFilter === c.id
                    ? 'bg-primary text-white'
                    : 'bg-surface text-muted-foreground',
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {visibleSymptoms.map((s) => {
              const active = symptoms.includes(s.id);
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSymptom(s.id)}
                  className={cn(
                    'quiet-ring flex h-full min-h-[5.75rem] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 px-1.5 py-3 transition-all active:scale-[0.97]',
                    active
                      ? 'border-primary bg-coral-soft shadow-sm'
                      : 'border-transparent bg-surface',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      s.tone,
                      active && 'ring-2 ring-primary/30',
                    )}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="w-full min-w-0 break-words whitespace-normal text-center text-[0.65rem] font-bold leading-tight">
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
          {newHereMode && !showMoreSymptoms && symptomFilter === 'all' ? (
            <button
              type="button"
              onClick={() => setShowMoreSymptoms(true)}
              className="quiet-ring mt-3 w-full rounded-full bg-surface py-2.5 text-[0.75rem] font-bold text-muted-foreground hover:text-foreground"
            >
              More symptoms
            </button>
          ) : null}
        </SoftCard>

        {/* Mood */}
        <SoftCard className="!p-4">
          <p className="mb-3 text-[0.9375rem] font-bold">Mood</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleMoods.map((m) => {
              const active = mood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMood(active ? '' : m.value)}
                  className={cn(
                    'quiet-ring flex min-h-14 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-3 transition-all duration-200 active:scale-[0.97]',
                    active
                      ? 'border-primary bg-coral-soft shadow-sm'
                      : 'border-transparent bg-surface hover:bg-surface-strong',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl text-xl',
                      active ? 'bg-card shadow-sm' : 'bg-card/70',
                    )}
                    aria-hidden
                  >
                    {m.emoji}
                  </span>
                  <span className="w-full whitespace-normal text-center text-[0.75rem] font-bold leading-tight">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
          {newHereMode && !showMoreMoods ? (
            <button
              type="button"
              onClick={() => setShowMoreMoods(true)}
              className="quiet-ring mt-3 w-full rounded-full bg-surface py-2.5 text-[0.75rem] font-bold text-muted-foreground hover:text-foreground"
            >
              More moods
            </button>
          ) : null}
        </SoftCard>

        {/* Notes */}
        {newHereMode && !showNotes ? (
          <button
            type="button"
            onClick={() => setShowNotes(true)}
            className="quiet-ring soft-card w-full !p-4 text-left text-[0.875rem] font-bold text-muted-foreground hover:text-foreground"
          >
            + Add a note (optional)
          </button>
        ) : (
          <SoftCard className="!p-4">
            <p className="mb-3 text-[0.9375rem] font-bold">Notes</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Anything worth remembering…"
              className="w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-[0.875rem] leading-relaxed placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
            />
          </SoftCard>
        )}

        <PillButton
          onClick={handleSave}
          disabled={saving === 'saving'}
          className="w-full !h-14 text-base"
        >
          {saving === 'saving'
            ? 'Saving…'
            : saving === 'saved'
              ? 'Saved ✓'
              : existingForDate
                ? 'Update day'
                : 'Save day'}
        </PillButton>
      </div>
    </Page>
  );
}
