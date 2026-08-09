import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Page, PageHeader } from "@/components/layout-primitives";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

export const Route = createFileRoute("/relief")({
  head: () => ({
    meta: [
      { title: "Relief library — SyncCycle" },
      {
        name: "description",
        content:
          "A short, considered library of relief for cramps, headaches, fatigue and more.",
      },
      { property: "og:title", content: "Relief library — SyncCycle" },
      {
        property: "og:description",
        content: "Considered relief for cramps, headaches, fatigue and more.",
      },
    ],
  }),
  component: ReliefPage,
});

type Item = {
  symptom: string;
  category: "Body" | "Mind" | "Rest" | "Nourish";
  summary: string;
  steps: string[];
};

const LIBRARY: Item[] = [
  {
    symptom: "Cramps",
    category: "Body",
    summary: "Heat, slow movement and magnesium do most of the work.",
    steps: [
      "Continuous low heat across the lower abdomen for 20–30 minutes.",
      "Slow walking or a supine twist; avoid high-intensity training on heavy days.",
      "Magnesium-rich food in the evening — pumpkin seeds, dark chocolate, spinach.",
    ],
  },
  {
    symptom: "Headache",
    category: "Mind",
    summary: "Usually hydration, caffeine timing and screen light.",
    steps: [
      "500ml water with a pinch of salt on waking.",
      "Keep caffeine consistent rather than skipping it entirely.",
      "Dim, warm light in the two hours before sleep.",
    ],
  },
  {
    symptom: "Bloating",
    category: "Nourish",
    summary: "Smaller, warmer meals; less salt in the luteal stretch.",
    steps: [
      "Warm cooked food over raw in the days before bleeding.",
      "Reduce added salt and carbonated drinks.",
      "Peppermint or fennel tea after meals.",
    ],
  },
  {
    symptom: "Fatigue",
    category: "Rest",
    summary: "Protect sleep first; iron second.",
    steps: [
      "Same wake time daily, even on low days.",
      "Iron with vitamin C, away from tea and coffee.",
      "Twenty minutes of daylight before noon.",
    ],
  },
  {
    symptom: "Mood swings",
    category: "Mind",
    summary: "Predictability calms the sharp edges.",
    steps: [
      "Fewer commitments in the five days before bleeding.",
      "Steady blood sugar: protein at breakfast.",
      "Name the phase out loud — context reduces self-blame.",
    ],
  },
  {
    symptom: "Acne",
    category: "Body",
    summary: "Consistency beats intensity in the luteal phase.",
    steps: [
      "Do not change routine mid-cycle.",
      "Gentle cleanse twice daily; no scrubbing.",
      "Fresh pillowcase every three days.",
    ],
  },
  {
    symptom: "Insomnia",
    category: "Rest",
    summary: "Core temperature drives sleep onset.",
    steps: [
      "Warm shower ninety minutes before bed.",
      "Bedroom cooler than usual in the luteal phase.",
      "No screens for the last thirty minutes.",
    ],
  },
  {
    symptom: "Cravings",
    category: "Nourish",
    summary: "Feed it properly instead of resisting it.",
    steps: [
      "Add protein and fat before the sweet thing.",
      "Keep something good within reach so the choice is easy.",
      "Do not moralise the craving; the phase is metabolically hungrier.",
    ],
  },
  {
    symptom: "Anxiety",
    category: "Mind",
    summary: "Longer exhales, less caffeine, more daylight.",
    steps: [
      "Four-second inhale, eight-second exhale, five rounds.",
      "Halve caffeine in the premenstrual week.",
      "Move the body before analysing the feeling.",
    ],
  },
  {
    symptom: "Back pain",
    category: "Body",
    summary: "Support the pelvis and unload the lumbar spine.",
    steps: [
      "Child's pose and supported bridge, two minutes each.",
      "Heat across the sacrum rather than the abdomen.",
      "Avoid long unsupported sitting.",
    ],
  },
  {
    symptom: "Nausea",
    category: "Nourish",
    summary: "Small, frequent, plain.",
    steps: [
      "Ginger tea or crystallised ginger.",
      "Eat something dry within an hour of waking.",
      "Cool air and slow movement.",
    ],
  },
];

const CATEGORIES = ["All", "Body", "Mind", "Rest", "Nourish"] as const;

function ReliefPage() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>("Cramps");

  const items = useMemo(
    () =>
      LIBRARY.filter(
        (i) =>
          (category === "All" || i.category === category) &&
          (i.symptom.toLowerCase().includes(query.toLowerCase()) ||
            i.summary.toLowerCase().includes(query.toLowerCase())),
      ),
    [category, query],
  );

  return (
    <Page className="max-w-3xl">
      <PageHeader
        eyebrow="Relief"
        title="Small things that actually help"
        lede="A short library, written plainly. No supplements to buy, no miracle claims."
      />

      <div className="mb-12 grid gap-6 border-y border-hairline py-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search relief"
          className="quiet-ring w-full bg-transparent text-[0.9375rem] placeholder:text-muted-foreground/70"
        />
        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                "quiet-ring rounded-full px-3 py-1.5 text-[0.75rem] tracking-[0.06em] uppercase transition-all duration-300",
                category === c
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <ul>
        {items.map((item) => {
          const isOpen = open === item.symptom;
          return (
            <li key={item.symptom} className="border-b border-hairline">
              <button
                onClick={() => setOpen(isOpen ? null : item.symptom)}
                aria-expanded={isOpen}
                className="quiet-ring group grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-6 py-7 text-left"
              >
                <span className="min-w-0">
                  <span className="font-display text-[1.5rem] leading-tight">{item.symptom}</span>
                  <span className="mt-2 block text-[0.875rem] text-muted-foreground">
                    {item.summary}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-4">
                  <span className="hidden text-[0.6875rem] tracking-[0.14em] text-muted-foreground uppercase sm:inline">
                    {item.category}
                  </span>
                  <ChevronDown
                    strokeWidth={1.4}
                    className={cn(
                      "h-4 w-4 text-muted-foreground transition-transform duration-400 ease-quiet",
                      isOpen && "rotate-180 text-foreground",
                    )}
                  />
                </span>
              </button>
              <div
                className={cn(
                  "grid transition-all duration-500 ease-quiet",
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="overflow-hidden">
                  <ol className="mb-8 space-y-4 border-l border-hairline pl-6">
                    {item.steps.map((s, i) => (
                      <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3">
                        <span className="text-[0.75rem] tabular-nums text-muted-foreground">
                          0{i + 1}
                        </span>
                        <span className="text-[0.9375rem] leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {!items.length ? (
        <p className="py-16 text-center text-[0.9375rem] text-muted-foreground">
          Nothing matches that search.
        </p>
      ) : null}

      <p className="mt-14 max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
        General comfort guidance, not medical advice. Persistent or severe symptoms deserve a
        clinician.
      </p>
    </Page>
  );
}
