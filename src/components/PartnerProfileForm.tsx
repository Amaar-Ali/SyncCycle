import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { SoftCard } from '@/components/layout-primitives';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  Apple,
  Brain,
  Star,
  Save,
  Check,
  ChevronDown,
  ChevronUp,
  Smile,
  User,
  Sparkles,
} from 'lucide-react';

export interface PartnerProfile {
  // Food & Drink
  foodLikes: string[];
  foodDislikes: string[];
  comfortFoods: string[];
  favoriteDrinks: string[];
  foodSensitivities: string[];
  customFoodNote: string;

  // Health
  crampSeverity: string;
  hasMigraines: boolean;
  migraneTriggers: string[];
  hasHeadaches: boolean;
  headacheTriggers: string[];
  hasBackPain: boolean;
  otherHealthNotes: string;
  thingsToAvoidDuringPeriod: string[];

  // Comfort & Care
  loveLanguages: string[];
  comfortActivities: string[];
  needsSpaceOrCloseness: string;
  favoriteShows: string;
  favoriteScents: string;
  howToComfortNote: string;

  // Personality
  thingsThatMakeHerHappy: string[];
  thingsThatAnnoyHer: string[];
  hobbies: string[];
  personalityNote: string;

  // Special
  favoriteFlowers: string;
  favoriteColor: string;
  specialDates: string;
  romanticGestures: string;
  partnerName: string;

  /** Linked Firestore users/{id} — which logged-in person this profile describes */
  partnerUserId?: string;
  partnerEmail?: string;
  partnerPhotoURL?: string;

  updatedAt: string;
}

export interface PartnerUserOption {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  lastLogin?: string;
}

const DEFAULT_PROFILE: Omit<PartnerProfile, 'updatedAt'> = {
  foodLikes: [], foodDislikes: [], comfortFoods: [], favoriteDrinks: [], foodSensitivities: [], customFoodNote: '',
  crampSeverity: '', hasMigraines: false, migraneTriggers: [], hasHeadaches: false, headacheTriggers: [],
  hasBackPain: false, otherHealthNotes: '', thingsToAvoidDuringPeriod: [],
  loveLanguages: [], comfortActivities: [], needsSpaceOrCloseness: '', favoriteShows: '', favoriteScents: '', howToComfortNote: '',
  thingsThatMakeHerHappy: [], thingsThatAnnoyHer: [], hobbies: [], personalityNote: '',
  favoriteFlowers: '', favoriteColor: '', specialDates: '', romanticGestures: '', partnerName: '',
  partnerUserId: '', partnerEmail: '', partnerPhotoURL: '',
};

const CHIPS = {
  foodLikes: ['Pizza', 'Pasta', 'Sushi', 'Burgers', 'Salads', 'Ice cream', 'Chocolate', 'Biryani', 'Chinese food', 'Thai food', 'Mexican food', 'Sandwiches', 'Fruit', 'Soup & broth', 'Cookies & cake', 'Fries', 'Dim sum', 'Street food', 'Ramen'],
  foodDislikes: ['Spicy food', 'Onions', 'Garlic', 'Seafood', 'Mushrooms', 'Olives', 'Bitter greens', 'Sour foods', 'Eggs', 'Cheese', 'Nuts'],
  comfortFoods: ['Chocolate', 'Ice cream', 'Pizza', 'Ramen', 'Mac & cheese', 'Warm soup', 'Fries', 'Chips', 'Cookies', 'Waffles/Pancakes', 'Hot chocolate', 'Takeout from her fav place'],
  favoriteDrinks: ['Tea', 'Coffee', 'Juice', 'Lemonade', 'Herbal tea', 'Sparkling water', 'Milk', 'Hot chocolate', 'Smoothies', 'Chai'],
  foodSensitivities: ['Chocolate → headaches', 'Coffee/caffeine → anxiety', 'Dairy → bloating', 'Gluten → discomfort', 'Spicy → cramps', 'Fried food → nausea', 'Sugar → mood swings', 'Alcohol → migraines', 'Eggs → nausea'],
  migraneTriggers: ['Hormonal changes', 'Chocolate', 'Red wine', 'Stress', 'Sleep changes', 'Bright lights', 'Strong smells', 'Caffeine withdrawal', 'Skipping meals'],
  headacheTriggers: ['Chocolate', 'Caffeine', 'Stress', 'Bright lights', 'Loud noise', 'Skipping meals', 'Dehydration', 'Hormones', 'Strong perfumes', 'Screen time'],
  thingsToAvoidDuringPeriod: ['Caffeine', 'Salt & salty snacks', 'Alcohol', 'Cold drinks', 'Soda', 'Heavy exercise', 'Stressful conversations', 'Cold weather', 'Skipping sleep'],
  loveLanguages: ['Words of affirmation', 'Physical touch', 'Quality time', 'Acts of service', 'Gift giving'],
  comfortActivities: ['Movie nights', 'Back rubs', 'Warm bath', 'Cuddles', 'Long walks', 'Listening to music', 'Reading together', 'Cooking/baking together', 'Just being present', 'Giving her space', 'Ordering food & staying in'],
  thingsThatMakeHerHappy: ['Surprise flowers', 'Sincere compliments', 'Handwritten notes', 'Quality time', 'Being listened to', 'Small unexpected gifts', 'Her favourite food', 'Adventures', 'Hugs from behind', 'Voice notes', 'Memes & jokes', 'Checking in on her'],
  thingsThatAnnoyHer: ['Being dismissive', 'Not listening', 'Cancelling plans', 'Being on the phone too much', 'Forgetting important things', 'Being late', 'Not communicating', 'Mansplaining', 'Being sarcastic when she\'s upset'],
  hobbies: ['Reading', 'Music', 'Art & drawing', 'Dancing', 'Gaming', 'Cooking', 'Baking', 'Shopping', 'Travelling', 'Photography', 'Skincare & beauty', 'Yoga & wellness', 'Netflix & shows', 'DIY crafts', 'Journaling'],
};

type Accent = 'coral' | 'peach' | 'lavender' | 'blush';

const ACCENT: Record<Accent, { soft: string; icon: string; chipOn: string; header: string }> = {
  coral: {
    soft: 'bg-coral-soft/70',
    icon: 'bg-card text-primary shadow-sm',
    chipOn: 'border-primary/30 bg-primary text-white shadow-sm',
    header: 'hover:bg-coral-soft',
  },
  peach: {
    soft: 'bg-peach-soft/80',
    icon: 'bg-card text-peach shadow-sm',
    chipOn: 'border-peach/40 bg-peach text-white shadow-sm',
    header: 'hover:bg-peach-soft',
  },
  lavender: {
    soft: 'bg-lavender-soft/80',
    icon: 'bg-card text-lavender shadow-sm',
    chipOn: 'border-lavender/40 bg-lavender text-white shadow-sm',
    header: 'hover:bg-lavender-soft',
  },
  blush: {
    soft: 'bg-[hsl(var(--blush))]',
    icon: 'bg-card text-primary shadow-sm',
    chipOn: 'border-primary/25 bg-primary text-white shadow-sm',
    header: 'hover:bg-[hsl(var(--blush))]',
  },
};

function ChipSelector({
  options,
  selected,
  onChange,
  accent = 'coral',
}: {
  options: string[];
  selected: string[];
  onChange: (val: string[]) => void;
  accent?: Accent;
}) {
  const a = ACCENT[accent];
  const toggle = (opt: string) => {
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const on = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              'quiet-ring min-h-9 rounded-full border px-3.5 py-2 text-xs font-bold transition-all duration-300 active:scale-95',
              on
                ? a.chipOn
                : 'border-transparent bg-card/80 text-foreground hover:bg-card',
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function ChoiceRow({
  options,
  value,
  onChange,
  accent = 'coral',
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  accent?: Accent;
}) {
  const a = ACCENT[accent];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const on = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'quiet-ring rounded-full border px-3.5 py-2 text-xs font-bold transition-all duration-300 active:scale-95',
              on
                ? a.chipOn
                : 'border-transparent bg-card/80 text-foreground hover:bg-card',
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function Section({
  icon,
  title,
  subtitle,
  children,
  defaultOpen = false,
  accent = 'coral',
  delay = 0,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  accent?: Accent;
  delay?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const a = ACCENT[accent];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className="soft-card overflow-hidden !p-0"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'quiet-ring flex min-h-14 w-full items-center gap-3 p-4 text-left transition-colors duration-300 md:min-h-16 md:p-5',
          a.soft,
          a.header,
        )}
      >
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl', a.icon)}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold tracking-tight md:text-base">{title}</p>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-5 bg-gradient-to-b from-surface/80 to-card p-4 md:p-5">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[0.8125rem] font-bold tracking-tight">{label}</label>
      {hint ? <p className="mb-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        'quiet-ring w-full rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-sm transition focus:border-primary focus:outline-none',
        className,
      )}
    />
  );
}

function TextArea({
  value,
  onChange,
  placeholder,
  rows = 2,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="quiet-ring w-full resize-none rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-sm transition focus:border-primary focus:outline-none"
    />
  );
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={cn(
        'quiet-ring flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-bold transition-all duration-300 active:scale-95',
        value
          ? 'border-primary/30 bg-primary text-white shadow-sm'
          : 'border-transparent bg-card/80 text-muted-foreground hover:text-foreground',
      )}
    >
      <span
        className={cn(
          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
          value ? 'border-white' : 'border-muted-foreground/50',
        )}
      >
        {value ? <span className="h-2 w-2 rounded-full bg-primary-foreground" /> : null}
      </span>
      {label}
    </button>
  );
}

function AvatarBubble({
  name,
  photoURL,
  size = 'md',
}: {
  name: string;
  photoURL?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const text = size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-xs' : 'text-sm';
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-2xl bg-card/80 shadow-card', dim)}>
      {photoURL ? (
        <img
          src={photoURL}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : null}
      {!photoURL ? (
        <span className={cn('display flex h-full w-full items-center justify-center text-primary', text)}>
          {initial}
        </span>
      ) : null}
    </div>
  );
}

const PartnerProfileForm = ({
  hideHero = false,
  users = [],
  onSaved,
}: {
  hideHero?: boolean;
  users?: PartnerUserOption[];
  onSaved?: (profile: PartnerProfile) => void;
}) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Omit<PartnerProfile, 'updatedAt'>>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const an = (a.name || a.email || '').toLowerCase();
      const bn = (b.name || b.email || '').toLowerCase();
      return an.localeCompare(bn);
    });
  }, [users]);

  const selectedUser = useMemo(
    () => sortedUsers.find((u) => u.id === profile.partnerUserId) || null,
    [sortedUsers, profile.partnerUserId],
  );

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'adminProfile', user.uid))
      .then((snap) => {
        if (snap.exists() && snap.data()?.partnerProfile) {
          setProfile({ ...DEFAULT_PROFILE, ...snap.data()!.partnerProfile });
        }
      })
      .finally(() => setLoading(false));
  }, [user]);

  const set = useCallback(<K extends keyof typeof DEFAULT_PROFILE>(key: K, value: typeof DEFAULT_PROFILE[K]) => {
    setProfile((p) => ({ ...p, [key]: value }));
    setSaved(false);
  }, []);

  const selectPartnerUser = (u: PartnerUserOption | null) => {
    if (!u) {
      setProfile((p) => ({
        ...p,
        partnerUserId: '',
        partnerEmail: '',
        partnerPhotoURL: '',
      }));
      setSaved(false);
      return;
    }
    setProfile((p) => ({
      ...p,
      partnerUserId: u.id,
      partnerEmail: u.email || '',
      partnerPhotoURL: u.photoURL || '',
      // Prefill name from account; keep custom override if already typed & same person
      partnerName: p.partnerUserId === u.id && p.partnerName ? p.partnerName : u.name || p.partnerName || '',
    }));
    setSaved(false);
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const next: PartnerProfile = {
        ...profile,
        partnerUserId: profile.partnerUserId || '',
        partnerEmail: profile.partnerEmail || '',
        partnerPhotoURL: profile.partnerPhotoURL || '',
        updatedAt: new Date().toISOString(),
      };
      await setDoc(
        doc(db, 'adminProfile', user.uid),
        { partnerProfile: next },
        { merge: true },
      );
      setSaved(true);
      onSaved?.(next);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const displayName = profile.partnerName || selectedUser?.name || '';
  const displayPhoto = profile.partnerPhotoURL || selectedUser?.photoURL;

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      {!hideHero ? (
        <SoftCard wash className="rise relative mb-5 overflow-hidden !p-5 md:!p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-lavender/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-peach/25 blur-3xl" />
          <div className="relative z-10 flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.25rem] bg-card/80 shadow-card">
              <Heart className="h-6 w-6 text-primary" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="eyebrow text-primary">Partner</p>
              <h2 className="display mt-1 text-[1.65rem] md:text-[2rem]">Know her better</h2>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Fill this once — tips and care cues stay personal.
              </p>
            </div>
          </div>
        </SoftCard>
      ) : null}

      {/* Who — picker + name */}
      <SoftCard wash className="rise mb-4 overflow-hidden !p-4 md:!p-5">
        <div className="flex items-center gap-3.5">
          <AvatarBubble name={displayName || 'Her'} photoURL={displayPhoto} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              This profile is for
            </p>
            <p className="display mt-0.5 truncate text-[1.45rem]">
              {displayName || 'Choose someone'}
            </p>
            {(profile.partnerEmail || selectedUser?.email) ? (
              <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">
                {profile.partnerEmail || selectedUser?.email}
              </p>
            ) : (
              <p className="mt-0.5 text-[0.75rem] text-muted-foreground">
                Pick from people already on SyncCycle
              </p>
            )}
          </div>
          <Sparkles className="hidden h-5 w-5 shrink-0 text-lavender sm:block" strokeWidth={1.75} />
        </div>

        {sortedUsers.length > 0 ? (
          <div className="mt-4">
            <p className="mb-2 text-[0.75rem] font-bold text-muted-foreground">Logged-in people</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => selectPartnerUser(null)}
                className={cn(
                  'quiet-ring flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 transition-all duration-300 active:scale-[0.98]',
                  !profile.partnerUserId
                    ? 'border-primary/35 bg-card shadow-sm'
                    : 'border-transparent bg-card/50 hover:bg-card/80',
                )}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coral-soft">
                  <User className="h-4 w-4 text-primary" strokeWidth={1.75} />
                </div>
                <span className="max-w-[4.5rem] truncate text-[0.65rem] font-bold">Custom</span>
              </button>
              {sortedUsers.map((u) => {
                const on = profile.partnerUserId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => selectPartnerUser(u)}
                    className={cn(
                      'quiet-ring flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 transition-all duration-300 active:scale-[0.98]',
                      on
                        ? 'border-primary/35 bg-card shadow-sm'
                        : 'border-transparent bg-card/50 hover:bg-card/80',
                    )}
                  >
                    <AvatarBubble name={u.name || u.email} photoURL={u.photoURL} />
                    <span className="max-w-[4.5rem] truncate text-[0.65rem] font-bold">
                      {(u.name || u.email || 'User').split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-[0.75rem] text-muted-foreground">
            No users loaded yet — you can still type her name below.
          </p>
        )}

        <div className="mt-4">
          <Field label="Display name" hint="Used in care tips. Prefills from the account you pick.">
            <TextInput
              value={profile.partnerName}
              onChange={(v) => set('partnerName', v)}
              placeholder="e.g. Zara"
            />
          </Field>
        </div>
      </SoftCard>

      <div className="space-y-3 md:space-y-3.5">
        <Section
          icon={<Apple className="h-5 w-5" strokeWidth={1.75} />}
          title="Food & drink"
          subtitle="Loves, dislikes, comfort cravings"
          accent="peach"
          delay={0.04}
        >
          <Field label="She loves eating…" hint="Select all that apply">
            <ChipSelector options={CHIPS.foodLikes} selected={profile.foodLikes} onChange={(v) => set('foodLikes', v)} accent="peach" />
          </Field>
          <Field label="She won't eat / dislikes…">
            <ChipSelector options={CHIPS.foodDislikes} selected={profile.foodDislikes} onChange={(v) => set('foodDislikes', v)} accent="coral" />
          </Field>
          <Field label="Comfort foods when upset or in pain" hint="What to order or make to cheer her up">
            <ChipSelector options={CHIPS.comfortFoods} selected={profile.comfortFoods} onChange={(v) => set('comfortFoods', v)} accent="blush" />
          </Field>
          <Field label="Favourite drinks">
            <ChipSelector options={CHIPS.favoriteDrinks} selected={profile.favoriteDrinks} onChange={(v) => set('favoriteDrinks', v)} accent="lavender" />
          </Field>
          <Field label="Food sensitivities or triggers" hint="e.g. chocolate → headaches, caffeine → anxiety">
            <ChipSelector options={CHIPS.foodSensitivities} selected={profile.foodSensitivities} onChange={(v) => set('foodSensitivities', v)} accent="peach" />
          </Field>
          <Field label="Anything else about her food?">
            <TextArea
              value={profile.customFoodNote}
              onChange={(v) => set('customFoodNote', v)}
              placeholder="e.g. Loves spicy food but not during her period…"
            />
          </Field>
        </Section>

        <Section
          icon={<Brain className="h-5 w-5" strokeWidth={1.75} />}
          title="Health & pain"
          subtitle="How to support her body"
          accent="lavender"
          delay={0.08}
        >
          <Field label="How bad are her cramps usually?">
            <ChoiceRow
              options={['No cramps', 'Mild — a little uncomfortable', 'Moderate — needs rest', 'Severe — really painful']}
              value={profile.crampSeverity}
              onChange={(v) => set('crampSeverity', v)}
              accent="lavender"
            />
          </Field>

          <Field label="Back pain during her period?">
            <Toggle
              value={profile.hasBackPain}
              onChange={(v) => set('hasBackPain', v)}
              label={profile.hasBackPain ? 'Yes, she does' : 'No back pain'}
            />
          </Field>

          <Field label="Migraines?">
            <Toggle
              value={profile.hasMigraines}
              onChange={(v) => set('hasMigraines', v)}
              label={profile.hasMigraines ? 'Yes, she gets migraines' : 'No migraines'}
            />
          </Field>
          {profile.hasMigraines ? (
            <Field label="What triggers her migraines?">
              <ChipSelector options={CHIPS.migraneTriggers} selected={profile.migraneTriggers} onChange={(v) => set('migraneTriggers', v)} accent="lavender" />
            </Field>
          ) : null}

          <Field label="Headaches?">
            <Toggle
              value={profile.hasHeadaches}
              onChange={(v) => set('hasHeadaches', v)}
              label={profile.hasHeadaches ? 'Yes, she gets headaches' : 'No headaches'}
            />
          </Field>
          {profile.hasHeadaches ? (
            <Field label="What triggers her headaches?">
              <ChipSelector options={CHIPS.headacheTriggers} selected={profile.headacheTriggers} onChange={(v) => set('headacheTriggers', v)} accent="peach" />
            </Field>
          ) : null}

          <Field label="Things to avoid during her period" hint="Shown in care guide reminders">
            <ChipSelector options={CHIPS.thingsToAvoidDuringPeriod} selected={profile.thingsToAvoidDuringPeriod} onChange={(v) => set('thingsToAvoidDuringPeriod', v)} accent="coral" />
          </Field>

          <Field label="Any other health notes?" hint="Medications, conditions, things that help">
            <TextArea
              value={profile.otherHealthNotes}
              onChange={(v) => set('otherHealthNotes', v)}
              placeholder="e.g. Ibuprofen for cramps, heating pad helps…"
              rows={3}
            />
          </Field>
        </Section>

        <Section
          icon={<Heart className="h-5 w-5" strokeWidth={1.75} />}
          title="Comfort & care"
          subtitle="How she wants to be loved"
          accent="coral"
          delay={0.12}
        >
          <Field label="Her love language(s)" hint="How she feels most loved">
            <ChipSelector options={CHIPS.loveLanguages} selected={profile.loveLanguages} onChange={(v) => set('loveLanguages', v)} accent="coral" />
          </Field>

          <Field label="When she's sad or in pain, she likes…">
            <ChipSelector options={CHIPS.comfortActivities} selected={profile.comfortActivities} onChange={(v) => set('comfortActivities', v)} accent="blush" />
          </Field>

          <Field label="When upset — space or closeness?">
            <ChoiceRow
              options={['Space first, then closeness', 'Closeness right away', 'Depends on the situation', 'Just to be listened to']}
              value={profile.needsSpaceOrCloseness}
              onChange={(v) => set('needsSpaceOrCloseness', v)}
              accent="coral"
            />
          </Field>

          <Field label="Favourite shows or movies" hint="For comfort movie nights">
            <TextInput
              value={profile.favoriteShows}
              onChange={(v) => set('favoriteShows', v)}
              placeholder="e.g. Friends, Studio Ghibli…"
            />
          </Field>

          <Field label="Scents she loves">
            <TextInput
              value={profile.favoriteScents}
              onChange={(v) => set('favoriteScents', v)}
              placeholder="e.g. lavender, vanilla, rose…"
            />
          </Field>

          <Field label="Anything specific about how to comfort her?">
            <TextArea
              value={profile.howToComfortNote}
              onChange={(v) => set('howToComfortNote', v)}
              placeholder="e.g. Sit quietly. Bring tea and a blanket…"
              rows={3}
            />
          </Field>
        </Section>

        <Section
          icon={<Smile className="h-5 w-5" strokeWidth={1.75} />}
          title="Her personality"
          subtitle="What lights her up — and what doesn't"
          accent="blush"
          delay={0.16}
        >
          <Field label="Things that make her happy">
            <ChipSelector options={CHIPS.thingsThatMakeHerHappy} selected={profile.thingsThatMakeHerHappy} onChange={(v) => set('thingsThatMakeHerHappy', v)} accent="blush" />
          </Field>

          <Field label="Things that bother her" hint="Know what not to do">
            <ChipSelector options={CHIPS.thingsThatAnnoyHer} selected={profile.thingsThatAnnoyHer} onChange={(v) => set('thingsThatAnnoyHer', v)} accent="coral" />
          </Field>

          <Field label="Hobbies & interests">
            <ChipSelector options={CHIPS.hobbies} selected={profile.hobbies} onChange={(v) => set('hobbies', v)} accent="lavender" />
          </Field>

          <Field label="Anything else about her personality?">
            <TextArea
              value={profile.personalityNote}
              onChange={(v) => set('personalityNote', v)}
              placeholder="e.g. Introvert who recharges alone…"
              rows={3}
            />
          </Field>
        </Section>

        <Section
          icon={<Star className="h-5 w-5" strokeWidth={1.75} />}
          title="The special stuff"
          subtitle="Flowers, colour, dates, gestures"
          accent="peach"
          delay={0.2}
        >
          <Field label="Favourite flowers">
            <TextInput
              value={profile.favoriteFlowers}
              onChange={(v) => set('favoriteFlowers', v)}
              placeholder="e.g. Roses, peonies, wildflowers…"
            />
          </Field>
          <Field label="Favourite colour">
            <TextInput
              value={profile.favoriteColor}
              onChange={(v) => set('favoriteColor', v)}
              placeholder="e.g. Soft pink, dusty blue…"
            />
          </Field>
          <Field label="Special dates" hint="Anniversary, birthday, dates that matter">
            <TextArea
              value={profile.specialDates}
              onChange={(v) => set('specialDates', v)}
              placeholder="e.g. Anniversary: March 14 · Birthday: July 22…"
              rows={2}
            />
          </Field>
          <Field label="Romantic gestures she loves">
            <TextArea
              value={profile.romanticGestures}
              onChange={(v) => set('romanticGestures', v)}
              placeholder="e.g. Surprise food when stressed, notes, her song…"
              rows={2}
            />
          </Field>
        </Section>

        <div className="sticky bottom-4 z-10 pt-2">
          <motion.button
            type="button"
            onClick={save}
            disabled={saving}
            whileTap={{ scale: 0.97 }}
            className={cn(
              'quiet-ring flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-extrabold text-white shadow-float transition-all duration-300 disabled:opacity-60',
              saved ? 'bg-phase-follicular' : 'btn-coral !h-auto !rounded-full !py-4',
            )}
          >
            {saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : saved ? (
              <>
                <Check className="h-5 w-5" />
                Saved
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Save her profile
              </>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default PartnerProfileForm;
