import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Page, PageHeader, SectionLabel } from "@/components/layout-primitives";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Camera, Download, Link2, MapPin } from "lucide-react";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — SyncCycle" },
      {
        name: "description",
        content: "Your details, reminders, connections and data export in one calm place.",
      },
      { property: "og:title", content: "Profile — SyncCycle" },
      {
        property: "og:description",
        content: "Details, reminders, connections and data export.",
      },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { profile, setProfile, stats, entries, exportData } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);

  const onPhoto = (f: File | undefined) => {
    if (!f) return;
    setProfile({ photo: URL.createObjectURL(f) });
    toast.success("Photo updated");
  };

  return (
    <Page className="max-w-3xl">
      <PageHeader eyebrow="Profile" title={profile.name} lede={profile.bio} />

      <section className="rise grid gap-8 border-y border-hairline py-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
        <button
          onClick={() => fileRef.current?.click()}
          className="quiet-ring group relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-hairline bg-surface"
        >
          {profile.photo ? (
            <img src={profile.photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="display flex h-full w-full items-center justify-center text-[1.75rem] text-muted-foreground">
              {profile.name.charAt(0)}
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-foreground/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <Camera className="h-4 w-4 text-background" strokeWidth={1.5} />
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => onPhoto(e.target.files?.[0])}
        />
        <div className="min-w-0 space-y-2 text-[0.875rem] text-muted-foreground">
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.4} />
            <span className="truncate">{profile.location}</span>
          </p>
          <p className="flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.4} />
            <span className="truncate">{profile.website}</span>
          </p>
          <button
            onClick={() => setEditing((v) => !v)}
            className="quiet-ring text-[0.8125rem] text-foreground underline-offset-4 hover:underline"
          >
            {editing ? "Done editing" : "Edit details"}
          </button>
        </div>
      </section>

      <div
        className={cn(
          "grid transition-all duration-500 ease-quiet",
          editing ? "mt-8 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField label="Name" value={profile.name} onChange={(v) => setProfile({ name: v })} />
            <TextField
              label="Location"
              value={profile.location}
              onChange={(v) => setProfile({ location: v })}
            />
            <TextField
              label="Website"
              value={profile.website}
              onChange={(v) => setProfile({ website: v })}
            />
            <TextField label="Bio" value={profile.bio} onChange={(v) => setProfile({ bio: v })} />
          </div>
        </div>
      </div>

      <section className="mt-16">
        <SectionLabel>Rhythm of logging</SectionLabel>
        <div className="grid gap-10 sm:grid-cols-3">
          <div>
            <p className="display text-[2.5rem] leading-none">{stats.streak}</p>
            <p className="mt-3 text-[0.8125rem] text-muted-foreground">day streak</p>
          </div>
          <div>
            <p className="display text-[2.5rem] leading-none">{entries.length}</p>
            <p className="mt-3 text-[0.8125rem] text-muted-foreground">days logged</p>
          </div>
          <div>
            <p className="display text-[2.5rem] leading-none">{stats.cycles.length}</p>
            <p className="mt-3 text-[0.8125rem] text-muted-foreground">cycles recorded</p>
          </div>
        </div>
      </section>

      <section className="mt-16">
        <SectionLabel>Reminders</SectionLabel>
        <ul>
          {(
            [
              ["period", "Period is approaching", "Two days before the predicted start."],
              ["ovulation", "Fertile window", "At the opening of the window."],
              ["log", "Daily log nudge", "A single quiet reminder each evening."],
              ["partner", "Partner messages", "When your partner sends care or a ping."],
            ] as const
          ).map(([key, title, note]) => (
            <li
              key={key}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-hairline py-5"
            >
              <span className="min-w-0">
                <span className="block text-[0.9375rem]">{title}</span>
                <span className="mt-1 block text-[0.75rem] text-muted-foreground">{note}</span>
              </span>
              <Toggle
                on={profile.reminders[key]}
                onToggle={() =>
                  setProfile({
                    reminders: { ...profile.reminders, [key]: !profile.reminders[key] },
                  })
                }
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <SectionLabel>Connections</SectionLabel>
        <ul>
          <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-hairline py-5">
            <span className="min-w-0">
              <span className="block text-[0.9375rem]">Partner console</span>
              <span className="mt-1 block text-[0.75rem] text-muted-foreground">
                Connected · can view analytics and correct cycle data
              </span>
            </span>
            <span className="flex items-center gap-2 text-[0.75rem] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-phase-follicular" />
              Active
            </span>
          </li>
          <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-hairline py-5">
            <span className="min-w-0">
              <span className="block text-[0.9375rem]">Install as app</span>
              <span className="mt-1 block text-[0.75rem] text-muted-foreground">
                Add SyncCycle to your home screen for offline access.
              </span>
            </span>
            <button
              onClick={() => toast("Use your browser’s ‘Add to Home Screen’ option")}
              className="quiet-ring rounded-full border border-hairline px-4 py-1.5 text-[0.75rem] transition-colors hover:border-foreground/30"
            >
              Install
            </button>
          </li>
        </ul>
      </section>

      <section className="mt-16 border-t border-hairline pt-6">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <p className="max-w-md text-[0.875rem] text-muted-foreground">
            Export everything as JSON — entries, profile and partner notes. Yours to keep.
          </p>
          <button
            onClick={() => {
              exportData();
              toast.success("Export downloaded");
            }}
            className="quiet-ring inline-flex h-11 items-center gap-2 rounded-full border border-foreground/80 px-6 text-[0.875rem] font-medium transition-all duration-300 hover:bg-foreground hover:text-background active:scale-[0.98]"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            Export data
          </button>
        </div>
      </section>
    </Page>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="eyebrow mb-2 block">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="quiet-ring w-full border-b border-hairline bg-transparent pb-2 text-[0.9375rem] transition-colors focus:border-foreground/40"
      />
    </label>
  );
}

export function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "quiet-ring relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300",
        on ? "border-accent/50 bg-accent/85" : "border-hairline bg-surface-strong",
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-background shadow-sm transition-all duration-300 ease-quiet",
          on ? "left-6" : "left-1",
        )}
      />
    </button>
  );
}
