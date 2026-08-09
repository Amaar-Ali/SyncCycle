import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { addDays, computeStats, toKey, type Entry, type Stats } from "./cycle";

export type Profile = {
  name: string;
  bio: string;
  location: string;
  website: string;
  photo: string | null;
  reminders: { period: boolean; ovulation: boolean; log: boolean; partner: boolean };
};

export type Note = { id: string; label: string; value: string };

type StoreShape = {
  entries: Entry[];
  profile: Profile;
  notes: Note[];
  stats: Stats;
  upsertEntry: (e: Entry) => void;
  removeEntry: (date: string) => void;
  entryFor: (date: string) => Entry | undefined;
  setProfile: (p: Partial<Profile>) => void;
  setNotes: (n: Note[]) => void;
  exportData: () => void;
};

const KEY = "synccycle.v1";

function seedEntries(): Entry[] {
  const today = new Date();
  const out: Entry[] = [];
  const symptomPool = ["Cramps", "Fatigue", "Bloating", "Headache", "Cravings", "Mood swings"];
  const moods = ["Calm", "Tired", "Happy", "Irritable", "Energised"];
  for (let c = 3; c >= 0; c--) {
    const start = addDays(today, -(c * 29) - 12);
    for (let d = 0; d < 5; d++) {
      const day = addDays(start, d);
      if (day > today) continue;
      out.push({
        date: toKey(day),
        flow: d === 0 ? "light" : d < 3 ? "heavy" : "medium",
        firstDay: d === 0,
        symptoms: d < 2 ? [symptomPool[d % 6] as string, "Fatigue"] : ["Fatigue"],
        mood: moods[(c + d) % moods.length] ?? "Calm",
        notes: d === 0 ? "Started early evening." : "",
      });
    }
    for (const off of [9, 14, 19, 24]) {
      const day = addDays(start, off);
      if (day > today) continue;
      out.push({
        date: toKey(day),
        flow: null,
        symptoms: off > 20 ? ["Bloating", "Mood swings"] : [],
        mood: moods[(off + c) % moods.length] ?? "Calm",
        notes: "",
      });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

const defaultProfile: Profile = {
  name: "Aria Mehta",
  bio: "Designer. Long walks, longer coffees. Tracking since spring.",
  location: "Lisbon, Portugal",
  website: "ariamehta.co",
  photo: null,
  reminders: { period: true, ovulation: true, log: false, partner: true },
};

const StoreContext = createContext<StoreShape | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [profile, setProfileState] = useState<Profile>(defaultProfile);
  const [notes, setNotesState] = useState<Note[]>([
    { id: "n1", label: "Comfort food order", value: "Miso ramen, extra egg" },
    { id: "n2", label: "Goes-to film", value: "In the Mood for Love" },
    { id: "n3", label: "Never suggest", value: "Cold rooms, loud plans" },
  ]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setEntries(parsed.entries ?? seedEntries());
        setProfileState({ ...defaultProfile, ...(parsed.profile ?? {}) });
        if (parsed.notes) setNotesState(parsed.notes);
      } else {
        setEntries(seedEntries());
      }
    } catch {
      setEntries(seedEntries());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify({ entries, profile, notes }));
  }, [entries, profile, notes, ready]);

  const upsertEntry = useCallback((e: Entry) => {
    setEntries((prev) => {
      const rest = prev.filter((x) => x.date !== e.date);
      return [...rest, e].sort((a, b) => a.date.localeCompare(b.date));
    });
  }, []);

  const removeEntry = useCallback((date: string) => {
    setEntries((prev) => prev.filter((e) => e.date !== date));
  }, []);

  const setProfile = useCallback((p: Partial<Profile>) => {
    setProfileState((prev) => ({ ...prev, ...p }));
  }, []);

  const stats = useMemo(() => computeStats(entries), [entries]);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify({ entries, profile, notes }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "synccycle-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }, [entries, profile, notes]);

  const value: StoreShape = {
    entries,
    profile,
    notes,
    stats,
    upsertEntry,
    removeEntry,
    entryFor: (date) => entries.find((e) => e.date === date),
    setProfile,
    setNotes: setNotesState,
    exportData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
