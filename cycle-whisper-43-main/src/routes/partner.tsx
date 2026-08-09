import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/layout-primitives";
import { useStore } from "@/lib/store";
import { useChat } from "@/lib/chat-store";
import { cn } from "@/lib/utils";
import {
  PHASE_LABEL,
  PHASE_NOTE,
  fmtShort,
  fromKey,
  toKey,
  type Phase,
} from "@/lib/cycle";
import { MessageCircle, Send } from "lucide-react";

export const Route = createFileRoute("/partner")({
  head: () => ({
    meta: [
      { title: "Partner console — SyncCycle" },
      {
        name: "description",
        content:
          "A private care console: phase, predictions, symptoms, mood, guidance and data corrections.",
      },
      { property: "og:title", content: "Partner console — SyncCycle" },
      {
        property: "og:description",
        content: "A private care console for the person you're supporting.",
      },
    ],
  }),
  component: PartnerPage,
});

const TABS = [
  "Overview",
  "Predictions",
  "Cycles",
  "Symptoms",
  "Mood",
  "Guide",
  "Fix data",
  "Know her better",
  "Ping",
] as const;
type Tab = (typeof TABS)[number];

function PartnerPage() {
  const [tab, setTab] = useState<Tab>("Overview");
  const { profile, stats, entries } = useStore();
  const chat = useChat();

  return (
    <Page>
      <PageHeader
        eyebrow="Private console"
        title="Care, quietly informed"
        lede={`Everything ${profile.name.split(" ")[0]} has chosen to share. Handle it gently.`}
        aside={
          <button
            onClick={() => chat.setOpen(true)}
            className="quiet-ring inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[0.875rem] transition-colors hover:border-foreground/30"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
            Open chat
          </button>
        }
      />

      <div className="grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="flex gap-1 border-b border-hairline pb-3 lg:flex-col lg:gap-0 lg:border-b-0 lg:border-l lg:pb-0">
            {TABS.map((t) => (
              <li key={t} className="shrink-0">
                <button
                  onClick={() => setTab(t)}
                  data-active={tab === t}
                  className="quiet-ring relative w-full whitespace-nowrap px-3 py-2 text-left text-[0.8125rem] text-muted-foreground transition-colors duration-300 hover:text-foreground data-[active=true]:text-foreground lg:-ml-px lg:border-l lg:border-transparent lg:data-[active=true]:border-accent"
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div key={tab} className="fade-quiet min-w-0">
          {tab === "Overview" && <Overview />}
          {tab === "Predictions" && <Predictions />}
          {tab === "Cycles" && <Cycles />}
          {tab === "Symptoms" && <Symptoms />}
          {tab === "Mood" && <Mood />}
          {tab === "Guide" && <Guide />}
          {tab === "Fix data" && <FixData />}
          {tab === "Know her better" && <KnowHer />}
          {tab === "Ping" && <Ping />}
        </div>
      </div>

      <p className="mt-20 border-t border-hairline pt-6 text-[0.75rem] text-muted-foreground">
        {entries.length} entries · {stats.cycles.length} cycles · console access granted by{" "}
        {profile.name}
      </p>
    </Page>
  );
}

function Head({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-8">
      <h2 className="display text-[1.75rem]">{title}</h2>
      {note ? <p className="mt-2 text-[0.875rem] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function Overview() {
  const { stats, profile } = useStore();
  return (
    <section>
      <p className="eyebrow mb-5">Right now</p>
      <p className="display text-[3rem] leading-none md:text-[4rem]">
        {stats.phase ? PHASE_LABEL[stats.phase] : "—"}
      </p>
      <p className="mt-4 text-[0.9375rem] text-muted-foreground">
        Day {stats.cycleDay ?? "—"} ·{" "}
        {stats.daysUntil !== null ? `${Math.max(stats.daysUntil, 0)} days until her period` : "—"}
      </p>
      {stats.phase ? (
        <p className="mt-8 max-w-lg font-display text-[1.25rem] leading-snug text-foreground/80">
          {PHASE_NOTE[stats.phase]}
        </p>
      ) : null}
      <dl className="mt-12 grid gap-8 sm:grid-cols-3">
        <Metric label="Average cycle" value={`${stats.avgCycle}d`} />
        <Metric label="Average period" value={`${stats.avgPeriod}d`} />
        <Metric label="Regularity" value={`${stats.regularity}%`} />
      </dl>
      <p className="mt-12 border-t border-hairline pt-5 text-[0.8125rem] text-muted-foreground">
        Directory · {profile.name} — the only person connected to this console.
      </p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-hairline pt-4">
      <dt className="eyebrow mb-3">{label}</dt>
      <dd className="display text-[1.75rem]">{value}</dd>
    </div>
  );
}

function Predictions() {
  const { stats } = useStore();
  return (
    <section>
      <Head title="Predictions" note={`${stats.confidence}% confidence from recorded cycles.`} />
      <ul>
        {stats.predictions.map((p, i) => (
          <li
            key={p.start.toISOString()}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-hairline py-5"
          >
            <span className="font-display text-[1.25rem]">
              {fmtShort(p.start)} – {fmtShort(p.end)}
            </span>
            <span className="text-[0.75rem] text-muted-foreground">
              {Math.max(stats.confidence - i * 9, 30)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Cycles() {
  const { stats } = useStore();
  return (
    <section>
      <Head title="Cycles" note="Most recent first." />
      <ul>
        {[...stats.cycles].reverse().map((c) => (
          <li
            key={c.start}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-6 border-b border-hairline py-4 text-[0.875rem]"
          >
            <span className="tabular-nums">{fmtShort(fromKey(c.start))}</span>
            <span className="text-muted-foreground">{c.periodLength}d period</span>
            <span className="tabular-nums text-muted-foreground">
              {c.length ? `${c.length}d` : "ongoing"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Symptoms() {
  const { stats } = useStore();
  const max = stats.topSymptoms[0]?.count || 1;
  return (
    <section>
      <Head title="Symptoms" note="What recurs, and how often." />
      <ul className="space-y-5">
        {stats.topSymptoms.map((s) => (
          <li key={s.name} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-4">
            <span className="truncate text-[0.9375rem]">{s.name}</span>
            <span className="h-[3px] rounded-full bg-surface-strong">
              <span
                className="block h-[3px] rounded-full bg-accent/80"
                style={{ width: `${(s.count / max) * 100}%` }}
              />
            </span>
            <span className="text-[0.75rem] tabular-nums text-muted-foreground">{s.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Mood() {
  const { entries } = useStore();
  const counts = new Map<string, number>();
  entries.forEach((e) => e.mood && counts.set(e.mood, (counts.get(e.mood) ?? 0) + 1));
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = list.reduce((a, b) => a + b[1], 0) || 1;
  return (
    <section>
      <Head title="Mood" note="Distribution across all logged days." />
      <ul>
        {list.map(([mood, count]) => (
          <li
            key={mood}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-6 border-b border-hairline py-4"
          >
            <span className="text-[0.9375rem]">{mood}</span>
            <span className="text-[0.8125rem] tabular-nums text-muted-foreground">
              {Math.round((count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const GUIDE: { phase: Phase; do_: string; avoid: string }[] = [
  { phase: "menstrual", do_: "Heat, quiet plans, food that arrives without being asked for.", avoid: "Scheduling anything that requires performance." },
  { phase: "follicular", do_: "Make plans. She has appetite for new things this week.", avoid: "Treating the whole month as fragile." },
  { phase: "ovulation", do_: "Say yes to the social thing. Energy is at its peak.", avoid: "Over-managing." },
  { phase: "luteal", do_: "Protect routine and sleep. Handle the small logistics.", avoid: "Big unresolved conversations late at night." },
  { phase: "pms", do_: "Lower the stakes. Fewer commitments, more slack, no debate.", avoid: "Explaining her feelings back to her." },
];

function Guide() {
  return (
    <section>
      <Head title="Partner guide" note="Short, phase by phase." />
      <ul>
        {GUIDE.map((g) => (
          <li key={g.phase} className="border-b border-hairline py-7">
            <p className="font-display text-[1.375rem]">{PHASE_LABEL[g.phase]}</p>
            <p className="mt-3 text-[0.9375rem] leading-relaxed">{g.do_}</p>
            <p className="mt-2 text-[0.875rem] text-muted-foreground">Avoid: {g.avoid}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FixData() {
  const { upsertEntry, entryFor } = useStore();
  const [date, setDate] = useState(toKey(new Date()));
  return (
    <section>
      <Head
        title="Fix data"
        note="Correct a cycle start when it was logged late or on the wrong day."
      />
      <div className="flex flex-wrap items-center gap-4 border-y border-hairline py-6">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="quiet-ring rounded-md border border-hairline bg-transparent px-3 py-2 text-[0.875rem] tabular-nums"
        />
        <button
          onClick={() => {
            const existing = entryFor(date);
            upsertEntry({
              date,
              flow: existing?.flow ?? "medium",
              firstDay: true,
              symptoms: existing?.symptoms ?? [],
              mood: existing?.mood ?? null,
              notes: existing?.notes ?? "",
            });
            toast.success("Marked as cycle start", { description: date });
          }}
          className="quiet-ring inline-flex h-10 items-center rounded-full border border-foreground/80 px-5 text-[0.8125rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background active:scale-[0.98]"
        >
          Mark as cycle start
        </button>
      </div>
      <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted-foreground">
        Corrections are treated as source of truth and recalculate predictions immediately.
      </p>
    </section>
  );
}

function KnowHer() {
  const { notes, setNotes, profile } = useStore();
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  return (
    <section>
      <Head title="Know her better" note={`Private notes about ${profile.name.split(" ")[0]}.`} />
      <ul>
        {notes.map((n) => (
          <li
            key={n.id}
            className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-baseline gap-4 border-b border-hairline py-4"
          >
            <span className="truncate text-[0.75rem] tracking-[0.1em] text-muted-foreground uppercase">
              {n.label}
            </span>
            <span className="text-[0.9375rem]">{n.value}</span>
            <button
              onClick={() => setNotes(notes.filter((x) => x.id !== n.id))}
              className="quiet-ring text-[0.75rem] text-muted-foreground transition-colors hover:text-destructive"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] sm:items-end">
        <Input label="Label" value={label} onChange={setLabel} />
        <Input label="Detail" value={value} onChange={setValue} />
        <button
          disabled={!label || !value}
          onClick={() => {
            setNotes([...notes, { id: crypto.randomUUID(), label, value }]);
            setLabel("");
            setValue("");
            toast.success("Note saved");
          }}
          className="quiet-ring inline-flex h-10 items-center rounded-full border border-foreground/80 px-5 text-[0.8125rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-foreground"
        >
          Add
        </button>
      </div>
    </section>
  );
}

function Input({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="eyebrow mb-2 block">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="quiet-ring w-full border-b border-hairline bg-transparent pb-2 text-[0.9375rem] focus:border-foreground/40"
      />
    </label>
  );
}

const PINGS = [
  "Thinking of you.",
  "Do you need anything picked up?",
  "Heat pad is on the bed.",
  "No plans tonight. Just us.",
  "Tea in five minutes?",
];

function Ping() {
  const chat = useChat();
  const [sent, setSent] = useState<string | null>(null);
  return (
    <section>
      <Head title="Ping" note="A small message, sent straight into the chat." />
      <ul className="grid gap-px">
        {PINGS.map((p) => (
          <li key={p}>
            <button
              onClick={() => {
                chat.send({ text: p, author: "partner" });
                setSent(p);
                toast.success("Sent");
              }}
              className={cn(
                "quiet-ring group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-hairline py-5 text-left transition-colors",
                sent === p ? "text-muted-foreground" : "hover:text-accent",
              )}
            >
              <span className="text-[1rem]">{p}</span>
              <Send
                className="h-4 w-4 shrink-0 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-60"
                strokeWidth={1.4}
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
