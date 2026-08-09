import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  diffDays,
  fmtLong,
  fromKey,
  isFertile,
  phaseForDate,
  toKey,
  PHASE_LABEL,
  type Entry,
  type Phase,
  type Stats,
} from "@/lib/cycle";

const PHASE_TINT: Record<Phase, string> = {
  menstrual: "bg-phase-menstrual/14",
  follicular: "bg-phase-follicular/12",
  ovulation: "bg-phase-ovulation/14",
  luteal: "bg-phase-luteal/10",
  pms: "bg-phase-pms/12",
};

const PHASE_DOT: Record<Phase, string> = {
  menstrual: "bg-phase-menstrual",
  follicular: "bg-phase-follicular",
  ovulation: "bg-phase-ovulation",
  luteal: "bg-phase-luteal",
  pms: "bg-phase-pms",
};

export function CycleCalendar({
  entries,
  stats,
  selected,
  onSelect,
}: {
  entries: Entry[];
  stats: Stats;
  selected: string;
  onSelect: (key: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = fromKey(selected);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const days = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Monday-first
    const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let i = 1; i <= total; i++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), i));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const todayKey = toKey(new Date());

  return (
    <section>
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h2 className="display text-[1.75rem] md:text-[2rem]">
          {cursor.toLocaleDateString(undefined, { month: "long" })}{" "}
          <span className="text-muted-foreground">{cursor.getFullYear()}</span>
        </h2>
        <div className="flex items-center gap-1">
          <NavBtn onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </NavBtn>
          <NavBtn onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </NavBtn>
        </div>
      </div>

      <div className="grid grid-cols-7 border-t border-hairline pt-3">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <div
            key={`${d}${i}`}
            className="pb-3 text-center text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase"
          >
            {d}
          </div>
        ))}
        {days.map((day, i) => {
          if (!day) return <div key={`e${i}`} className="aspect-square" />;
          const key = toKey(day);
          const entry = entries.find((e) => e.date === key);
          const phase = phaseForDate(day, stats);
          const future = diffDays(day, new Date()) > 0;
          const predicted =
            future &&
            stats.predictions.some((p) => day >= p.start && day <= addDays(p.end, 0));
          const fertile = isFertile(day, stats);
          const isSelected = key === selected;

          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              aria-label={fmtLong(day)}
              aria-pressed={isSelected}
              className="group relative aspect-square quiet-ring"
            >
              <span
                className={cn(
                  "absolute inset-[3px] rounded-[10px] transition-all duration-400 ease-quiet",
                  phase && !future ? PHASE_TINT[phase] : "",
                  future && phase ? "opacity-40" : "",
                  future && phase ? PHASE_TINT[phase] : "",
                  predicted ? "border border-dashed border-phase-menstrual/45" : "",
                  "group-hover:brightness-[0.97]",
                )}
              />
              {isSelected ? (
                <span className="absolute inset-[1px] rounded-[12px] ring-1 ring-accent/70 transition-all duration-300" />
              ) : null}
              <span
                className={cn(
                  "relative flex h-full w-full flex-col items-center justify-center gap-1 transition-transform duration-300 ease-quiet",
                  isSelected ? "scale-[1.04]" : "group-active:scale-[0.97]",
                )}
              >
                <span
                  className={cn(
                    "text-[0.875rem] tabular-nums transition-colors",
                    future ? "text-muted-foreground" : "text-foreground",
                    key === todayKey ? "font-semibold" : "font-normal",
                  )}
                >
                  {day.getDate()}
                </span>
                <span className="flex h-1.5 items-center gap-[3px]">
                  {entry?.flow ? (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full bg-phase-menstrual",
                        entry.flow === "light" && "opacity-45",
                        entry.flow === "medium" && "opacity-70",
                      )}
                    />
                  ) : null}
                  {entry && !entry.flow ? (
                    <span className="h-1 w-1 rounded-full bg-foreground/35" />
                  ) : null}
                  {fertile && !entry?.flow ? (
                    <span className="h-[3px] w-[3px] rounded-full bg-phase-ovulation" />
                  ) : null}
                </span>
              </span>
              {key === todayKey ? (
                <span className="absolute inset-x-0 -bottom-0.5 mx-auto h-px w-4 bg-foreground/50" />
              ) : null}
            </button>
          );
        })}
      </div>

      <Legend />
    </section>
  );
}

function NavBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="quiet-ring flex h-9 w-9 items-center justify-center rounded-full border border-hairline text-muted-foreground transition-all duration-300 hover:border-foreground/25 hover:text-foreground active:scale-95"
    >
      {children}
    </button>
  );
}

function Legend() {
  const phases: Phase[] = ["menstrual", "follicular", "ovulation", "luteal", "pms"];
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-hairline pt-5">
      {phases.map((p) => (
        <span key={p} className="flex items-center gap-2 text-[0.75rem] text-muted-foreground">
          <span className={cn("h-1.5 w-1.5 rounded-full", PHASE_DOT[p])} />
          {PHASE_LABEL[p]}
        </span>
      ))}
      <span className="flex items-center gap-2 text-[0.75rem] text-muted-foreground">
        <span className="h-3 w-3 rounded-[4px] border border-dashed border-phase-menstrual/60" />
        Predicted
      </span>
      <Link
        to="/insights"
        className="ml-auto text-[0.75rem] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        How predictions work
      </Link>
    </div>
  );
}

export { PHASE_DOT, PHASE_TINT };
