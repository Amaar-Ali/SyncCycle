import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, PageHeader } from "@/components/layout-primitives";
import { CycleCalendar } from "@/components/cycle-calendar";
import { useStore } from "@/lib/store";
import { PHASE_LABEL, fmtLong, fromKey, phaseForDate, toKey } from "@/lib/cycle";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Cycle calendar — SyncCycle" },
      {
        name: "description",
        content: "Every phase, period day and prediction laid out in one quiet calendar.",
      },
      { property: "og:title", content: "Cycle calendar — SyncCycle" },
      {
        property: "og:description",
        content: "Every phase, period day and prediction in one quiet calendar.",
      },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const { entries, stats } = useStore();
  const [selected, setSelected] = useState(toKey(new Date()));
  const day = fromKey(selected);
  const entry = entries.find((e) => e.date === selected);
  const phase = phaseForDate(day, stats);

  return (
    <Page>
      <PageHeader
        eyebrow="Calendar"
        title="The shape of your months"
        lede="Tonal, not loud. Each day carries its phase; logged days carry a mark."
      />

      <div className="grid gap-14 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <CycleCalendar
          entries={entries}
          stats={stats}
          selected={selected}
          onSelect={setSelected}
        />

        <aside className="fade-quiet lg:sticky lg:top-28 lg:self-start">
          <div className="border-t border-hairline pt-5">
            <p className="eyebrow mb-4">Selected</p>
            <h2 className="display text-[1.75rem] leading-tight">{fmtLong(day)}</h2>
            {phase ? (
              <p className="mt-3 text-[0.875rem] text-muted-foreground">
                {PHASE_LABEL[phase]} phase
              </p>
            ) : null}

            <dl className="mt-8 space-y-4">
              <Row label="Flow" value={entry?.flow ? cap(entry.flow) : "—"} />
              <Row label="Cycle start" value={entry?.firstDay ? "Yes" : "—"} />
              <Row label="Mood" value={entry?.mood ?? "—"} />
              <Row
                label="Symptoms"
                value={entry?.symptoms.length ? entry.symptoms.join(", ") : "—"}
              />
            </dl>

            {entry?.notes ? (
              <p className="mt-8 font-display text-[1.125rem] leading-relaxed text-foreground/80">
                “{entry.notes}”
              </p>
            ) : null}

            <Link
              to="/log"
              search={{ date: selected }}
              className="quiet-ring mt-10 inline-flex h-11 items-center rounded-full border border-foreground/80 px-6 text-[0.875rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background active:scale-[0.98]"
            >
              {entry ? "Edit this day" : "Log this day"}
            </Link>
          </div>
        </aside>
      </div>
    </Page>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-4 border-b border-hairline pb-4">
      <dt className="text-[0.75rem] tracking-[0.1em] text-muted-foreground uppercase">{label}</dt>
      <dd className="text-[0.9375rem]">{value}</dd>
    </div>
  );
}
