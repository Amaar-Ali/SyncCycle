import { useMemo, useState } from 'react';
import {
  Backpack,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  CircleHelp,
  Droplets,
  MessageCircleQuestion,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { Page, SoftCard, PillButton, SectionLabel } from '@/components/layout-primitives';
import NewHereToggle from '@/components/NewHereToggle';
import InteractiveCycleHero from '@/components/InteractiveCycleHero';
import AskSyncCycle from '@/components/AskSyncCycle';
import { PeriodEntry, CycleData } from '@/types/period';
import { calculateCyclePhase } from '@/utils/periodCalculations';
import { useAuth } from '@/contexts/AuthContext';
import {
  CARRY_BY_PHASE,
  IS_THIS_NORMAL,
  PERIOD_101,
  learnHubCards,
  whatsHappeningCopy,
  type NewHerePanel,
} from '@/lib/newHereContent';
import { PHASE_EDUCATION } from '@/lib/cycleEducation';
import { PHASE_LABEL } from '@/lib/phaseCopy';
import { cn } from '@/lib/utils';

interface NewHereHomeProps {
  periodEntries: PeriodEntry[];
  cycleData: CycleData;
  onNavigate: (tab: string, date?: string) => void;
  onToggleNewHere: (origin: { x: number; y: number }) => void;
  wiping?: boolean;
}

/** Soft phase washes — warm SyncCycle palette, light + dark via tokens. */
const PHASE_WASH: Record<string, { card: string; chip: string; tip: string; accent: string }> = {
  period: {
    card: '!bg-coral-soft/70 border-primary/15',
    chip: 'bg-primary/15 text-primary',
    tip: 'bg-blush/90',
    accent: 'text-primary',
  },
  follicular: {
    card: '!bg-phase-follicular/10 border-phase-follicular/20',
    chip: 'bg-phase-follicular/15 text-phase-follicular',
    tip: 'bg-coral-soft/80',
    accent: 'text-phase-follicular',
  },
  ovulation: {
    card: '!bg-lavender-soft/80 border-lavender/20',
    chip: 'bg-lavender-soft text-lavender',
    tip: 'bg-blush/80',
    accent: 'text-lavender',
  },
  luteal: {
    card: '!bg-peach-soft/80 border-peach/20',
    chip: 'bg-peach-soft text-peach',
    tip: 'bg-coral-soft/70',
    accent: 'text-peach',
  },
  pms: {
    card: '!bg-blush border-primary/12',
    chip: 'bg-phase-pms/15 text-phase-pms',
    tip: 'bg-peach-soft/80',
    accent: 'text-phase-pms',
  },
};

const LEARN_HUB_TONE: Record<
  string,
  { card: string; icon: string; iconFg: string }
> = {
  'period-101': {
    card: '!bg-coral-soft/65 border-primary/15',
    icon: 'bg-primary/15',
    iconFg: 'text-primary',
  },
  'is-normal': {
    card: '!bg-lavender-soft/75 border-lavender/20',
    icon: 'bg-lavender/15',
    iconFg: 'text-lavender',
  },
  phases: {
    card: '!bg-peach-soft/75 border-peach/20',
    icon: 'bg-peach/15',
    iconFg: 'text-peach',
  },
  ask: {
    card: '!bg-blush/90 border-primary/12',
    icon: 'bg-primary/12',
    iconFg: 'text-primary',
  },
};

const PERIOD_101_TONE = [
  '!bg-coral-soft/55 border-primary/12',
  '!bg-blush/80 border-primary/10',
  '!bg-lavender-soft/60 border-lavender/15',
  '!bg-peach-soft/70 border-peach/15',
];

const NORMAL_TONE = [
  '!bg-lavender-soft/55 border-lavender/15',
  '!bg-coral-soft/50 border-primary/12',
  '!bg-peach-soft/65 border-peach/15',
  '!bg-blush/75 border-primary/10',
];

const PHASE_SNAPSHOT_TONE: Record<string, string> = {
  period: '!bg-coral-soft/60 border-primary/15',
  follicular: '!bg-phase-follicular/10 border-phase-follicular/20',
  ovulation: '!bg-lavender-soft/70 border-lavender/20',
  luteal: '!bg-peach-soft/75 border-peach/20',
  pms: '!bg-blush border-phase-pms/20',
};

const PHASE_SNAPSHOT_ACCENT: Record<string, string> = {
  period: 'text-primary',
  follicular: 'text-phase-follicular',
  ovulation: 'text-lavender',
  luteal: 'text-peach',
  pms: 'text-phase-pms',
};

export default function NewHereHome({
  periodEntries,
  cycleData,
  onNavigate,
  onToggleNewHere,
  wiping,
}: NewHereHomeProps) {
  const { user } = useAuth();
  const [panel, setPanel] = useState<NewHerePanel>('home');
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [expandedNormal, setExpandedNormal] = useState<string | null>(null);

  const firstName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = today.toISOString().split('T')[0];

  const phaseInfo = calculateCyclePhase(
    today,
    new Date(cycleData.lastPeriodStart + 'T00:00:00'),
    cycleData.cycleLength,
    cycleData.periodLength,
  );
  const happening = whatsHappeningCopy(phaseInfo.phase);
  const carry = CARRY_BY_PHASE[phaseInfo.phase || 'follicular'];
  const logged = periodEntries.find((e) => e.date === todayKey);
  const phaseKey = phaseInfo.phase || 'follicular';
  const wash = PHASE_WASH[phaseKey] || PHASE_WASH.follicular;

  const hub = useMemo(() => learnHubCards(), []);

  if (panel === 'ask') {
    return (
      <AskSyncCycle
        onBack={() => setPanel('home')}
        onNavigate={onNavigate}
      />
    );
  }

  if (panel === 'period-101') {
    return (
      <Page>
        <BackLink onClick={() => setPanel('learn')} label="Learn" />
        <HeaderBlock
          eyebrow="Period 101"
          title="The basics, without panic"
          lede="Plain language. Wellness education — not medical advice."
        />
        <div className="space-y-2">
          {PERIOD_101.map((t, i) => {
            const open = expandedTopic === t.id;
            return (
              <SoftCard
                key={t.id}
                className={cn('!p-0 border-transparent', PERIOD_101_TONE[i % PERIOD_101_TONE.length])}
              >
                <button
                  type="button"
                  onClick={() => setExpandedTopic(open ? null : t.id)}
                  className="quiet-ring w-full px-4 py-4 text-left"
                >
                  <p className="text-[0.9375rem] font-bold">{t.title}</p>
                  <p className="mt-1 text-[0.75rem] text-muted-foreground">{t.summary}</p>
                </button>
                {open ? (
                  <div className="space-y-2 border-t border-hairline/70 px-4 pb-4 pt-3">
                    {t.body.map((p) => (
                      <p key={p.slice(0, 24)} className="text-[0.875rem] leading-relaxed text-foreground/85">
                        {p}
                      </p>
                    ))}
                  </div>
                ) : null}
              </SoftCard>
            );
          })}
        </div>
      </Page>
    );
  }

  if (panel === 'is-normal') {
    return (
      <Page>
        <BackLink onClick={() => setPanel('learn')} label="Learn" />
        <HeaderBlock
          eyebrow="Is this normal?"
          title="Common questions"
          lede="Calm taxonomy. If something feels extreme for you, talk to a clinician."
        />
        <div className="space-y-2">
          {IS_THIS_NORMAL.map((item, i) => {
            const open = expandedNormal === item.id;
            return (
              <SoftCard
                key={item.id}
                className={cn('!p-0 border-transparent', NORMAL_TONE[i % NORMAL_TONE.length])}
              >
                <button
                  type="button"
                  onClick={() => setExpandedNormal(open ? null : item.id)}
                  className="quiet-ring flex w-full items-start gap-3 px-4 py-4 text-left"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-card/80 text-lavender shadow-sm">
                    <CircleHelp className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="text-[0.9rem] font-bold leading-snug">{item.question}</p>
                    <p className="mt-1 text-[0.75rem] text-muted-foreground">{item.shortAnswer}</p>
                  </div>
                </button>
                {open ? (
                  <div className="space-y-2 border-t border-hairline/70 px-4 pb-4 pt-3">
                    <p className="text-[0.875rem] leading-relaxed text-foreground/85">{item.detail}</p>
                    {item.seeDoctorIf ? (
                      <p className="rounded-2xl bg-peach-soft/90 px-3 py-2.5 text-[0.75rem] font-medium text-foreground/80">
                        Consider care if: {item.seeDoctorIf}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </SoftCard>
            );
          })}
        </div>
        <PillButton
          variant="ghost"
          className="mt-4 w-full"
          onClick={() => setPanel('ask')}
        >
          Ask SyncCycle
        </PillButton>
      </Page>
    );
  }

  if (panel === 'carry') {
    return (
      <Page>
        <BackLink onClick={() => setPanel('home')} label="Home" />
        <HeaderBlock
          eyebrow="Carry list"
          title={carry.title}
          lede={carry.note}
        />
        <SoftCard className={cn('rise !p-4 border-transparent', wash.card)}>
          <ul className="space-y-3">
            {carry.items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card/85 shadow-sm">
                  <CheckCircle2 className={cn('h-3.5 w-3.5', wash.accent)} strokeWidth={1.75} />
                </span>
                <span className="text-[0.9rem] font-medium leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </SoftCard>
        <p className="mt-3 text-center text-[0.7rem] text-muted-foreground">
          Based on estimated {phaseInfo.phase ? PHASE_LABEL[phaseInfo.phase] : 'cycle'} phase.
        </p>
      </Page>
    );
  }

  if (panel === 'learn') {
    return (
      <Page>
        <BackLink onClick={() => setPanel('home')} label="Home" />
        <HeaderBlock
          eyebrow="Learn about your body"
          title="Editorial hub"
          lede="Education lives here in New Here — Standard stays tracking-first."
        />
        <div className="grid gap-2">
          {hub.map((card) => {
            const tone = LEARN_HUB_TONE[card.id] || LEARN_HUB_TONE['period-101'];
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if ('external' in card && card.external) {
                    onNavigate(card.external);
                    return;
                  }
                  if (card.id === 'phases') {
                    onNavigate('understanding');
                    return;
                  }
                  setPanel(card.id as NewHerePanel);
                }}
                className={cn(
                  'quiet-ring soft-card flex items-start gap-3 !p-4 text-left border-transparent transition-all duration-300 ease-quiet hover:-translate-y-0.5 active:scale-[0.99]',
                  tone.card,
                )}
              >
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm',
                    tone.icon,
                  )}
                >
                  <BookOpen className={cn('h-4 w-4', tone.iconFg)} strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block text-[0.95rem] font-bold">{card.title}</span>
                  <span className="mt-1 block text-[0.75rem] text-muted-foreground">{card.lede}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          <SectionLabel>Phase snapshots</SectionLabel>
        </div>
        <div className="space-y-2">
          {PHASE_EDUCATION.map((p) => (
            <SoftCard
              key={p.key}
              className={cn('!p-4 border-transparent', PHASE_SNAPSHOT_TONE[p.key])}
            >
              <p
                className={cn(
                  'text-[0.7rem] font-bold uppercase tracking-wider',
                  PHASE_SNAPSHOT_ACCENT[p.key],
                )}
              >
                {PHASE_LABEL[p.key]}
              </p>
              <p className="mt-1 text-[0.9rem] font-bold">{p.subtitle}</p>
              <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted-foreground">
                {p.body[0]}
              </p>
            </SoftCard>
          ))}
        </div>
      </Page>
    );
  }

  // —— Home dashboard ——
  return (
    <Page>
      <div className="rise mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.8rem] font-semibold text-muted-foreground">
            {today.toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="display text-[1.75rem]">
              Hey, <span className="text-primary">{firstName}</span>
            </h1>
            <NewHereToggle
              active
              disabled={wiping}
              onToggle={onToggleNewHere}
            />
          </div>
          <p className="mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
            New Here mode — learn your body while you track. Same logs, gentler guidance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="quiet-ring h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-card ring-2 ring-primary/15"
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-coral-soft text-sm font-bold text-primary">
              {firstName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </button>
      </div>

      <InteractiveCycleHero
        cycleDay={phaseInfo.dayOfCycle}
        cycleLength={cycleData.cycleLength || 28}
        periodLength={cycleData.periodLength || 5}
        phase={phaseInfo.phase}
      />

      <SoftCard className={cn('rise mb-4 border-transparent', wash.card)}>
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn('eyebrow', wash.accent)}>What’s happening</p>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.65rem] font-bold',
              wash.chip,
            )}
          >
            <Sparkles className="h-3 w-3" strokeWidth={2} />
            {PHASE_LABEL[phaseKey] || 'Cycle'}
          </span>
          <span className="rounded-full bg-card/70 px-2.5 py-1 text-[0.65rem] font-bold text-muted-foreground shadow-sm">
            Day {phaseInfo.dayOfCycle}
          </span>
        </div>
        <p className="mt-2.5 font-display text-[1.35rem] font-medium tracking-tight">
          {happening.title}
        </p>
        <p className="mt-1 text-[0.8125rem] font-medium text-muted-foreground">
          {happening.subtitle}
        </p>
        <p className="mt-2 text-[0.9rem] leading-relaxed text-foreground/85">
          {happening.body}
        </p>
        <p
          className={cn(
            'mt-3 rounded-2xl px-3 py-2.5 text-[0.75rem] font-medium text-foreground/80',
            wash.tip,
          )}
        >
          Tip · {happening.tip}
        </p>
      </SoftCard>

      <div className="mt-1">
        <SectionLabel>Quick actions</SectionLabel>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-2">
        <QuickTile
          icon={CircleHelp}
          label="Is this normal?"
          tone="!bg-lavender-soft/85 border-lavender/20 text-lavender"
          iconTone="bg-card/85 text-lavender"
          onClick={() => setPanel('is-normal')}
        />
        <QuickTile
          icon={Droplets}
          label="I got my period"
          tone="!bg-coral-soft/80 border-primary/15 text-primary"
          iconTone="bg-card/85 text-primary"
          onClick={() => onNavigate('log', todayKey)}
        />
        <QuickTile
          icon={MessageCircleQuestion}
          label="Ask SyncCycle"
          tone="!bg-peach-soft/85 border-peach/20 text-peach"
          iconTone="bg-card/85 text-peach"
          onClick={() => setPanel('ask')}
        />
        <QuickTile
          icon={Backpack}
          label="What should I carry?"
          tone="!bg-blush/90 border-primary/12 text-foreground"
          iconTone="bg-card/85 text-primary"
          onClick={() => setPanel('carry')}
        />
      </div>

      <SoftCard className="rise mb-4 !bg-coral-soft/55 border-primary/12">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-primary">
              Today’s log
            </p>
            <p className="mt-1 text-[0.9rem] font-semibold">
              {logged
                ? logged.flow !== 'none'
                  ? `${logged.flow} flow logged`
                  : 'Day logged'
                : 'Nothing logged yet'}
            </p>
          </div>
          <PillButton
            onClick={() => onNavigate('log', todayKey)}
            className="!h-11 !px-4 gap-2"
          >
            <PenLine className="h-4 w-4" />
            {logged ? 'Edit' : 'Log'}
          </PillButton>
        </div>
      </SoftCard>

      <button
        type="button"
        onClick={() => setPanel('learn')}
        className="quiet-ring soft-card hero-wash rise flex w-full items-center gap-3 !p-4 text-left border-transparent transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-charcoal text-white shadow-sm">
          <BookOpen className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.95rem] font-bold">Learn about your body</span>
          <span className="mt-0.5 block text-[0.75rem] text-muted-foreground">
            Period 101, Is This Normal, phase guide
          </span>
        </span>
      </button>
    </Page>
  );
}

function BackLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
    >
      <ChevronLeft className="h-4 w-4" /> {label}
    </button>
  );
}

function HeaderBlock({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: string;
  lede: string;
}) {
  return (
    <header className="rise mb-6">
      <p className="eyebrow text-primary">{eyebrow}</p>
      <h1 className="display mt-2 text-[1.85rem]">{title}</h1>
      <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-muted-foreground">
        {lede}
      </p>
    </header>
  );
}

function QuickTile({
  icon: Icon,
  label,
  onClick,
  tone,
  iconTone,
}: {
  icon: typeof CircleHelp;
  label: string;
  onClick: () => void;
  tone: string;
  iconTone: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'quiet-ring soft-card flex min-h-[4.5rem] flex-col items-start justify-center gap-2.5 !p-3.5 text-left border-transparent transition-all duration-300 ease-quiet hover:-translate-y-0.5 hover:shadow-card active:scale-[0.97]',
        tone,
      )}
    >
      <span
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-full shadow-sm',
          iconTone,
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
      </span>
      <span className="text-[0.8rem] font-extrabold leading-tight">{label}</span>
    </button>
  );
}
