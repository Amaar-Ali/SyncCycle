import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Page, Rule, SectionLabel } from "@/components/layout-primitives";
import { useStore } from "@/lib/store";
import { PHASE_LABEL, PHASE_NOTE, fmtShort, fromKey, toKey } from "@/lib/cycle";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — SyncCycle" },
      {
        name: "description",
        content:
          "A calm, private view of your cycle today: phase, cycle day, and the days ahead.",
      },
      { property: "og:title", content: "Today — SyncCycle" },
      {
        property: "og:description",
        content: "A calm, private view of your cycle today.",
      },
    ],
  }),
  component: TodayPage,
});

function TodayPage() {
  const { stats, profile, entries } = useStore();
  const today = new Date();
  const phase = stats.phase;
  const logged = entries.find((e) => e.date === toKey(today));

  return (
    <Page>
      <div className="rise">
        <p className="eyebrow">
          {today.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="display mt-6 text-[3.5rem] leading-[0.95] md:text-[6rem]">
          Day {stats.cycleDay ?? "—"}
        </h1>
        <p className="mt-4 max-w-md text-[1rem] text-muted-foreground">
          of your cycle
          {phase ? (
            <>
              {" · "}
              <span className="text-foreground">{PHASE_LABEL[phase]} phase</span>
            </>
          ) : null}
        </p>
        {phase ? (
          <p className="mt-8 max-w-lg font-display text-[1.25rem] leading-snug md:text-[1.5rem]">
            {PHASE_NOTE[phase]}
          </p>
        ) : null}
      </div>

      <div className="mt-16 grid gap-10 md:mt-20 md:grid-cols-3">
        <Quiet
          label="Next period"
          value={stats.nextPeriod ? fmtShort(stats.nextPeriod) : "—"}
          note={stats.daysUntil !== null ? `in ${Math.max(stats.daysUntil, 0)} days` : ""}
        />
        <Quiet label="Average cycle" value={`${stats.avgCycle}`} note="days" />
        <Quiet label="Regularity" value={`${stats.regularity}%`} note="based on logged cycles" />
      </div>

      <div className="mt-16 md:mt-24">
        <SectionLabel right={`${entries.length} entries`}>Today’s log</SectionLabel>
        {logged ? (
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div className="min-w-0 space-y-3">
              <p className="text-[0.9375rem]">
                {logged.flow ? `${cap(logged.flow)} flow` : "No flow recorded"}
                {logged.mood ? ` · ${logged.mood}` : ""}
              </p>
              {logged.symptoms.length ? (
                <p className="text-[0.875rem] text-muted-foreground">
                  {logged.symptoms.join(" · ")}
                </p>
              ) : null}
              {logged.notes ? (
                <p className="max-w-lg font-display text-[1.125rem] leading-relaxed text-foreground/80">
                  “{logged.notes}”
                </p>
              ) : null}
            </div>
            <Action to="/log">Edit today</Action>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-md text-[0.9375rem] text-muted-foreground">
              Nothing logged yet today. A few seconds now makes every prediction sharper.
            </p>
            <Action to="/log">Log today</Action>
          </div>
        )}
      </div>

      <div className="mt-16 md:mt-24">
        <SectionLabel>Upcoming</SectionLabel>
        <ul>
          {stats.predictions.slice(0, 3).map((p, i) => (
            <li
              key={p.start.toISOString()}
              className="flex items-baseline justify-between gap-6 border-b border-hairline py-5"
            >
              <span className="font-display text-[1.25rem]">
                {fmtShort(p.start)} – {fmtShort(p.end)}
              </span>
              <span className="text-[0.8125rem] text-muted-foreground">
                predicted period · {Math.max(stats.confidence - i * 9, 30)}% confidence
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-16 md:mt-24">
        <Rule />
        <div className="flex flex-wrap items-baseline justify-between gap-4 pt-6">
          <p className="text-[0.875rem] text-muted-foreground">
            Signed in as <span className="text-foreground">{profile.name}</span> · streak{" "}
            {stats.streak} days
          </p>
          <Link
            to="/insights"
            className="group inline-flex items-center gap-1.5 text-[0.875rem] transition-colors hover:text-accent"
          >
            See full insights
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.5}
            />
          </Link>
        </div>
      </div>
    </Page>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Quiet({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border-t border-hairline pt-5">
      <p className="eyebrow mb-4">{label}</p>
      <p className="display text-[2rem]">{value}</p>
      {note ? <p className="mt-2 text-[0.8125rem] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function Action({ to, children }: { to: "/log"; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="quiet-ring inline-flex h-11 shrink-0 items-center rounded-full border border-foreground/80 px-6 text-[0.875rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background active:scale-[0.98]"
    >
      {children}
    </Link>
  );
}

export { fromKey };
