import { useEffect, useState } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { MOODS, SYMPTOMS, fmtLong, fromKey, toKey, type Entry, type Flow } from "@/lib/cycle";

const FLOWS: { id: Flow; label: string; hint: string }[] = [
  { id: "light", label: "Light", hint: "Spotting to minimal" },
  { id: "medium", label: "Medium", hint: "Regular protection" },
  { id: "heavy", label: "Heavy", hint: "Frequent changes" },
];

export function DailyLogForm({
  date,
  onDateChange,
}: {
  date: string;
  onDateChange?: (d: string) => void;
}) {
  const { entryFor, upsertEntry, removeEntry } = useStore();
  const existing = entryFor(date);
  const [draft, setDraft] = useState<Entry>(() => blank(date, existing));
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    setDraft(blank(date, entryFor(date)));
    setSaving("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const toggleSymptom = (s: string) =>
    setDraft((d) => ({
      ...d,
      symptoms: d.symptoms.includes(s) ? d.symptoms.filter((x) => x !== s) : [...d.symptoms, s],
    }));

  const save = () => {
    setSaving("saving");
    setTimeout(() => {
      upsertEntry(draft);
      setSaving("saved");
      toast.success("Day saved", { description: fmtLong(fromKey(draft.date)) });
      setTimeout(() => setSaving("idle"), 1600);
    }, 320);
  };

  return (
    <div className="grid gap-12">
      <Field label="Date">
        <div className="flex flex-wrap items-center gap-4">
          <input
            type="date"
            value={draft.date}
            max={toKey(new Date())}
            onChange={(e) => {
              const v = e.target.value;
              setDraft((d) => ({ ...d, date: v }));
              onDateChange?.(v);
            }}
            className="quiet-ring rounded-md border border-hairline bg-transparent px-3 py-2 text-[0.875rem] tabular-nums transition-colors hover:border-foreground/25"
          />
          <span className="text-[0.8125rem] text-muted-foreground">
            {fmtLong(fromKey(draft.date))}
          </span>
        </div>
      </Field>

      <Field label="Flow" hint="Leave unset for a non-bleeding day.">
        <div className="grid gap-px overflow-hidden rounded-lg border border-hairline sm:grid-cols-3">
          {FLOWS.map((f) => {
            const active = draft.flow === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setDraft((d) => ({ ...d, flow: active ? null : f.id }))}
                aria-pressed={active}
                className={cn(
                  "quiet-ring group relative px-4 py-5 text-left transition-colors duration-300",
                  active ? "bg-phase-menstrual/10" : "hover:bg-surface",
                )}
              >
                <span className="flex items-center justify-between">
                  <span className="text-[0.9375rem]">{f.label}</span>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 w-1.5 rounded-full transition-all duration-300",
                          i <= FLOWS.findIndex((x) => x.id === f.id)
                            ? active
                              ? "bg-phase-menstrual"
                              : "bg-foreground/20"
                            : "bg-foreground/10",
                        )}
                      />
                    ))}
                  </span>
                </span>
                <span className="mt-1.5 block text-[0.75rem] text-muted-foreground">{f.hint}</span>
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Cycle start">
        <label className="flex cursor-pointer items-center justify-between gap-6 border-y border-hairline py-4">
          <span className="min-w-0">
            <span className="block text-[0.9375rem]">First day of this cycle</span>
            <span className="mt-1 block text-[0.75rem] text-muted-foreground">
              Anchors predictions and phase calculations.
            </span>
          </span>
          <button
            role="switch"
            aria-checked={!!draft.firstDay}
            onClick={() => setDraft((d) => ({ ...d, firstDay: !d.firstDay }))}
            className={cn(
              "quiet-ring relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300",
              draft.firstDay ? "border-accent/50 bg-accent/85" : "border-hairline bg-surface-strong",
            )}
          >
            <span
              className={cn(
                "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-background shadow-sm transition-all duration-300 ease-quiet",
                draft.firstDay ? "left-6" : "left-1",
              )}
            />
          </button>
        </label>
      </Field>

      <Field label="Symptoms" hint={`${draft.symptoms.length} selected`}>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {SYMPTOMS.map((s) => {
            const active = draft.symptoms.includes(s);
            return (
              <button
                key={s}
                onClick={() => toggleSymptom(s)}
                aria-pressed={active}
                className="quiet-ring group flex items-center gap-2 rounded-sm py-1 text-[0.9375rem] transition-colors duration-300"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-[5px] border transition-all duration-300",
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-foreground/25 group-hover:border-foreground/50",
                  )}
                >
                  {active ? <Check className="h-3 w-3" strokeWidth={2.2} /> : null}
                </span>
                <span className={cn(active ? "text-foreground" : "text-muted-foreground")}>{s}</span>
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Mood">
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => {
            const active = draft.mood === m;
            return (
              <button
                key={m}
                onClick={() => setDraft((d) => ({ ...d, mood: active ? null : m }))}
                aria-pressed={active}
                className={cn(
                  "quiet-ring rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-all duration-300",
                  active
                    ? "border-foreground/70 text-foreground"
                    : "border-hairline text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                )}
              >
                {m}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Notes">
        <textarea
          value={draft.notes ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
          rows={4}
          placeholder="Anything worth remembering about today."
          className="quiet-ring w-full resize-none border-b border-hairline bg-transparent pb-3 text-[0.9375rem] leading-relaxed placeholder:text-muted-foreground/70 focus:border-foreground/30"
        />
      </Field>

      <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-6">
        <button
          onClick={save}
          disabled={saving === "saving"}
          className={cn(
            "quiet-ring inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-[0.875rem] font-medium text-background transition-all duration-300 hover:opacity-90 active:scale-[0.98] disabled:opacity-60",
          )}
        >
          {saving === "saving" ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border border-background/40 border-t-background" />
          ) : saving === "saved" ? (
            <Check className="h-4 w-4" strokeWidth={1.8} />
          ) : null}
          {saving === "saved" ? "Saved" : "Save day"}
        </button>
        {existing ? (
          <button
            onClick={() => {
              removeEntry(date);
              setDraft(blank(date));
              toast("Entry cleared");
            }}
            className="quiet-ring inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[0.875rem] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
            Clear entry
          </button>
        ) : null}
      </div>
    </div>
  );
}

function blank(date: string, existing?: Entry): Entry {
  return existing
    ? { ...existing }
    : { date, flow: null, firstDay: false, symptoms: [], mood: null, notes: "" };
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="eyebrow">{label}</h2>
        {hint ? <span className="text-[0.75rem] text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
    </section>
  );
}
