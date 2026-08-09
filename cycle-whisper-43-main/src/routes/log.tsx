import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Page, PageHeader } from "@/components/layout-primitives";
import { DailyLogForm } from "@/components/daily-log-form";
import { toKey } from "@/lib/cycle";

const search = z.object({ date: z.string().optional() });

export const Route = createFileRoute("/log")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Daily log — SyncCycle" },
      {
        name: "description",
        content: "Log flow, symptoms, mood and notes in a few unhurried seconds.",
      },
      { property: "og:title", content: "Daily log — SyncCycle" },
      {
        property: "og:description",
        content: "Log flow, symptoms, mood and notes in a few unhurried seconds.",
      },
    ],
  }),
  component: LogPage,
});

function LogPage() {
  const { date: initial } = Route.useSearch();
  const [date, setDate] = useState(initial ?? toKey(new Date()));

  return (
    <Page className="max-w-2xl">
      <PageHeader
        eyebrow="Daily log"
        title="How is today going?"
        lede="Only what you want to record. Everything is optional and stays on this device."
      />
      <DailyLogForm date={date} onDateChange={setDate} />
    </Page>
  );
}
