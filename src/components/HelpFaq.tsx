import { useMemo, useState } from 'react';
import { ChevronLeft, Search } from 'lucide-react';
import { Page, PageHeader, SoftCard } from '@/components/layout-primitives';
import { cn } from '@/lib/utils';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

interface Props {
  onBack: () => void;
}

const FAQ: { q: string; a: string; tags: string[] }[] = [
  {
    q: 'How does SyncCycle predict my period?',
    a: 'From your logged first days of cycle and average length. With fewer than two complete cycles, estimates stay cautious. Admin/partner overrides can correct anchors if you allow Care access.',
    tags: ['predictions', 'cycle', 'period'],
  },
  {
    q: 'What does “First day of cycle” do?',
    a: 'It marks period start and rebuilds phase day counting. Mark it only on true starts — that is how My Cycles history is derived.',
    tags: ['log', 'first day', 'history'],
  },
  {
    q: 'Why are Insights empty?',
    a: 'Insufficient data shows honest empty states — no fake charts. Symptom/mood phase trends need about 5+ logged days with cycle anchors.',
    tags: ['insights', 'empty', 'trends'],
  },
  {
    q: 'What is shared with a partner?',
    a: 'Only what Care / connections already expose. Share Cycle defaults to day, phase, and next period. Notes, medication, and sexual activity stay private.',
    tags: ['privacy', 'partner', 'share'],
  },
  {
    q: 'Do reminders work if I close the tab?',
    a: 'Browser reminders need the app/tab able to run. Closing the tab or sleeping the device can stop local timers. Enable browser notifications when prompted; still treat “tab must stay open” as a real limit on some browsers.',
    tags: ['reminders', 'notifications', 'pwa'],
  },
  {
    q: 'How do I export or restore data?',
    a: 'Profile → Data & Privacy. Export downloads versioned JSON. Import previews new vs duplicate rows before writing.',
    tags: ['export', 'import', 'backup'],
  },
  {
    q: 'What is App Lock?',
    a: 'Optional PIN (hashed) plus biometric unlock where WebAuthn platform authenticators exist. Falls back to PIN if biometrics fail.',
    tags: ['lock', 'pin', 'security'],
  },
  {
    q: 'Is SyncCycle medical advice?',
    a: 'No. Education and pattern language (“logged most often during…”) is descriptive. Persistent symptoms need a clinician.',
    tags: ['medical', 'disclaimer'],
  },
  {
    q: 'How do I contact support or delete my account?',
    a: `Use in-app Live Chat, or email ${SUPPORT_EMAIL}. Account/data deletion can be requested through either channel.`,
    tags: ['support', 'delete', 'email', 'privacy'],
  },
];

export default function HelpFaq({ onBack }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(FAQ[0].q);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return FAQ;
    return FAQ.filter(
      (f) =>
        f.q.toLowerCase().includes(s) ||
        f.a.toLowerCase().includes(s) ||
        f.tags.some((t) => t.includes(s)),
    );
  }, [q]);

  return (
    <Page>
      <button
        type="button"
        onClick={onBack}
        className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Profile
      </button>
      <PageHeader eyebrow="Help" title="FAQ" lede="Search common SyncCycle questions." />

      <div className="rise mb-5 flex items-center gap-2 rounded-2xl border border-border bg-card px-3 shadow-card">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search help…"
          className="h-12 w-full bg-transparent text-[0.875rem] outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <SoftCard>
          <p className="text-[0.875rem] text-muted-foreground">No matches. Try “export” or “partner”.</p>
        </SoftCard>
      ) : (
        <ul className="space-y-2">
          {filtered.map((f) => {
            const isOpen = open === f.q;
            return (
              <li key={f.q}>
                <SoftCard className="!p-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : f.q)}
                    className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="text-[0.875rem] font-bold">{f.q}</span>
                    <span className={cn('text-muted-foreground transition-transform', isOpen && 'rotate-45')}>
                      +
                    </span>
                  </button>
                  {isOpen ? (
                    <p className="border-t border-hairline px-4 py-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
                      {f.a}
                    </p>
                  ) : null}
                </SoftCard>
              </li>
            );
          })}
        </ul>
      )}

      <SoftCard className="mt-5">
        <p className="text-[0.8125rem] text-muted-foreground">
          Still stuck? Live Chat in-app, or{' '}
          <a className="font-semibold text-primary underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </SoftCard>
    </Page>
  );
}
