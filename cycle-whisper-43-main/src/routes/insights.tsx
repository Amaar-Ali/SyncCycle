import { createFileRoute } from "@tanstack/react-router";
import { Page, PageHeader, SectionLabel, Stat } from "@/components/layout-primitives";
import { useStore } from "@/lib/store";
import { PHASE_LABEL, PHASE_NOTE, fmtShort } from "@/lib/cycle";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Insights — SyncCycle" },
      {
        name: "description",
        content:
          "Cycle length, regularity, predictions and the symptoms that shape your month.",
      },
      { property: "og:title", content: "Insights — SyncCycle" },
      {
        property: "og:description",
        content: "Cycle length, regularity, predictions and recurring symptoms.",
      },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const { stats } = useStore();
  const progress = stats.cycleDay ? Math.min(stats.cycleDay / stats.avgCycle, 1) : 0;

  return (
    <Page>
      <PageHeader
        eyebrow="Insights"
        title="What your data is quietly saying"
        lede="Derived from your own logs — nothing averaged from strangers."
      />

      <section className="rise grid gap-12 md:grid-cols-[1.1fr_1fr] md:items-end">
        <div>
          <p className="display text-[4rem] leading-none md:text-[5.5rem]">
            Day {stats.cycleDay ?? "—"}
          </p>
          <p className="mt-4 text-[0.9375rem] text-muted-foreground">
            {stats.phase ? `${PHASE_LABEL[stats.phase]} phase` : "Log a cycle start to begin"} ·{" "}
            {stats.daysUntil !== null ? `${Math.max(stats.daysUntil, 0)} days until next period` : "—"}
          </p>
          <div className="mt-8 h-px w-full bg-hairline">
            <div
              className="h-px bg-accent transition-all duration-700 ease-quiet"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="mt-3 text-[0.75rem] text-muted-foreground">
            {Math.round(progress * 100)}% through a typical {stats.avgCycle}-day cycle
          </p>
        </div>
        {stats.phase ? (
          <p className="font-display text-[1.25rem] leading-snug text-foreground/80 md:text-[1.5rem]">
            {PHASE_NOTE[stats.phase]}
          </p>
        ) : null}
      </section>

      <section className="mt-20">
        <SectionLabel>Rhythm</SectionLabel>
        <div className="grid gap-12 sm:grid-cols-3">
          <Stat value={stats.avgCycle} unit="days" label="Average cycle length" />
          <Stat value={stats.avgPeriod} unit="days" label="Average period length" />
          <Stat value={`${stats.regularity}%`} label="Cycle regularity" />
        </div>
      </section>

      <section className="mt-20">
        <SectionLabel right={`${stats.confidence}% confidence`}>Predicted periods</SectionLabel>
        <ul>
          {stats.predictions.map((p, i) => (
            <li
              key={p.start.toISOString()}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-hairline py-5"
            >
              <span className="font-display text-[1.375rem]">
                {fmtShort(p.start)} – {fmtShort(p.end)}
              </span>
              <span className="flex items-center gap-3 text-[0.75rem] text-muted-foreground">
                <span className="hidden sm:inline">cycle {stats.cycles.length + i + 1}</span>
                <span className="flex h-1 w-16 overflow-hidden rounded-full bg-surface-strong">
                  <span
                    className="h-full bg-foreground/50"
                    style={{ width: `${Math.max(stats.confidence - i * 9, 30)}%` }}
                  />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20">
        <SectionLabel>Recorded cycles</SectionLabel>
        <ul className="grid gap-px overflow-hidden">
          {[...stats.cycles].reverse().map((c) => (
            <li
              key={c.start}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-6 border-b border-hairline py-4 text-[0.875rem]"
            >
              <span className="tabular-nums">{c.start}</span>
              <span className="text-muted-foreground">{c.periodLength}d period</span>
              <span className="tabular-nums text-muted-foreground">
                {c.length ? `${c.length}d cycle` : "in progress"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20">
        <SectionLabel right="all time">Most frequent symptoms</SectionLabel>
        <ul className="space-y-5">
          {stats.topSymptoms.map((s, i) => {
            const max = stats.topSymptoms[0]?.count || 1;
            return (
              <li key={s.name} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-4">
                <span className="truncate text-[0.9375rem]">{s.name}</span>
                <span className="h-[3px] rounded-full bg-surface-strong">
                  <span
                    className={cn("block h-[3px] rounded-full bg-accent/80 transition-all duration-700 ease-quiet")}
                    style={{ width: `${(s.count / max) * 100}%`, opacity: 1 - i * 0.1 }}
                  />
                </span>
                <span className="text-[0.75rem] tabular-nums text-muted-foreground">{s.count}</span>
              </li>
            );
          })}
          {!stats.topSymptoms.length ? (
            <li className="text-[0.9375rem] text-muted-foreground">Nothing logged yet.</li>
          ) : null}
        </ul>
      </section>

      <section className="mt-20 border-t border-hairline pt-6">
        <p className="max-w-2xl text-[0.875rem] leading-relaxed text-muted-foreground">
          Predictions use your own average cycle length and the most recent recorded start.
          Accuracy improves with each logged cycle. If a partner has corrected cycle data from the
          console, those corrections are treated as source of truth.
        </p>
      </section>
    </Page>
  );
}
