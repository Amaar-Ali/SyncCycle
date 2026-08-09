import React, { useState } from 'react';
import { PeriodEntry } from '@/types/period';
import { ChevronDown, HeartPulse, Search } from 'lucide-react';
import { Page, PageHeader, SoftCard } from '@/components/layout-primitives';
import { cn } from '@/lib/utils';

interface ReliefIdeasProps {
  periodEntries: PeriodEntry[];
}

// Relief ideas for common symptoms
const RELIEF_IDEAS: Record<string, {
  ideas: Array<{ text: string; effectiveness: number }>;
  description: string;
  category: 'pain' | 'mood' | 'physical' | 'sleep' | 'skin' | 'other';
}> = {
  cramps: {
    category: 'pain',
    description: "Menstrual cramps occur due to uterine contractions. These remedies may help reduce pain and discomfort.",
    ideas: [
      {text: 'Use a heating pad on your abdomen for 15-20 minutes', effectiveness: 5},
      {text: 'Try gentle yoga or stretching exercises', effectiveness: 4},
      {text: 'Stay hydrated and rest when needed', effectiveness: 3},
      {text: 'Consider over-the-counter pain relievers (consult your doctor)', effectiveness: 5},
      {text: 'Try massaging your lower abdomen with essential oils', effectiveness: 3},
      {text: 'Practice deep breathing and relaxation techniques', effectiveness: 3},
      {text: 'Take a warm bath with Epsom salts', effectiveness: 4}
    ],
  },
  headache: {
    category: 'pain',
    description: "Hormonal changes can trigger headaches during your cycle. These approaches may provide relief.",
    ideas: [
      {text: 'Drink plenty of water and rest in a dark, quiet room', effectiveness: 4},
      {text: 'Try a warm or cold compress on your forehead or neck', effectiveness: 4},
      {text: 'Limit screen time and bright lights', effectiveness: 3},
      {text: 'Practice gentle neck stretches and massage', effectiveness: 4},
      {text: 'Consider caffeine in moderation (can help some headaches)', effectiveness: 3},
      {text: 'Try aromatherapy with peppermint or lavender essential oil', effectiveness: 3},
      {text: 'Ensure you\'re getting adequate sleep', effectiveness: 5}
    ],
  },
  bloating: {
    category: 'physical',
    description: "Hormonal fluctuations can cause water retention and bloating. These strategies may help reduce discomfort.",
    ideas: [
      {text: 'Eat smaller, more frequent meals throughout the day', effectiveness: 4},
      {text: 'Avoid salty foods and carbonated beverages', effectiveness: 4},
      {text: 'Try gentle movement or walking after meals', effectiveness: 3},
      {text: 'Include potassium-rich foods like bananas and spinach', effectiveness: 4},
      {text: 'Limit alcohol and caffeine consumption', effectiveness: 4},
      {text: 'Try herbal teas like peppermint or ginger', effectiveness: 3},
      {text: 'Wear comfortable, non-restrictive clothing', effectiveness: 3}
    ],
  },
  fatigue: {
    category: 'physical',
    description: "Hormonal changes can affect your energy levels. These approaches may help combat period-related fatigue.",
    ideas: [
      {text: 'Take short power naps (15-20 minutes) when needed', effectiveness: 4},
      {text: 'Get some fresh air and natural sunlight', effectiveness: 4},
      {text: 'Prioritize 7-9 hours of restful sleep each night', effectiveness: 5},
      {text: 'Include iron-rich foods in your diet', effectiveness: 4},
      {text: 'Stay hydrated throughout the day', effectiveness: 3},
      {text: 'Try gentle exercise like walking or swimming', effectiveness: 4},
      {text: 'Consider B-vitamin supplements (consult your doctor)', effectiveness: 3}
    ],
  },
  'mood swings': {
    category: 'mood',
    description: "Hormonal fluctuations can affect your mood. These strategies may help stabilize emotions.",
    ideas: [
      {text: 'Practice mindfulness meditation for 5-10 minutes daily', effectiveness: 4},
      {text: 'Keep a mood journal to identify triggers', effectiveness: 3},
      {text: 'Engage in activities you enjoy and that relax you', effectiveness: 4},
      {text: 'Connect with supportive friends or family', effectiveness: 4},
      {text: 'Ensure adequate sleep and regular meals', effectiveness: 5},
      {text: 'Consider limiting caffeine and sugar', effectiveness: 3},
      {text: 'Try light exercise like walking or yoga', effectiveness: 4}
    ],
  },
  acne: {
    category: 'skin',
    description: "Hormonal fluctuations can trigger breakouts. These approaches may help manage period-related acne.",
    ideas: [
      {text: 'Keep your skin clean with gentle, non-comedogenic products', effectiveness: 4},
      {text: 'Avoid touching your face and change pillowcases regularly', effectiveness: 3},
      {text: 'Use gentle skincare products with salicylic acid or benzoyl peroxide', effectiveness: 4},
      {text: 'Stay hydrated and eat a balanced diet', effectiveness: 3},
      {text: 'Consider using oil-free moisturizers', effectiveness: 3},
      {text: 'Wash your face twice daily, especially after sweating', effectiveness: 4},
      {text: 'Avoid heavy makeup during breakouts', effectiveness: 3}
    ],
  },
  insomnia: {
    category: 'sleep',
    description: "Hormonal changes can disrupt sleep patterns. These strategies may help improve sleep quality.",
    ideas: [
      {text: 'Establish a consistent sleep schedule', effectiveness: 5},
      {text: 'Create a relaxing bedtime routine', effectiveness: 4},
      {text: 'Keep your bedroom cool, dark, and quiet', effectiveness: 4},
      {text: 'Limit screen time before bed', effectiveness: 4},
      {text: 'Avoid caffeine and large meals before bedtime', effectiveness: 4},
      {text: 'Try relaxation techniques like deep breathing', effectiveness: 3},
      {text: 'Consider using a white noise machine or app', effectiveness: 3}
    ],
  },
  'food cravings': {
    category: 'physical',
    description: "Hormonal changes can trigger food cravings. These approaches may help manage cravings healthily.",
    ideas: [
      {text: 'Keep healthy snacks readily available', effectiveness: 4},
      {text: 'Eat regular, balanced meals to stabilize blood sugar', effectiveness: 5},
      {text: 'Stay hydrated throughout the day', effectiveness: 3},
      {text: 'Allow yourself small portions of craved foods', effectiveness: 4},
      {text: 'Choose dark chocolate (70%+) for sweet cravings', effectiveness: 3},
      {text: 'Try protein-rich snacks for satiety', effectiveness: 4},
      {text: 'Be mindful of emotional vs. physical hunger', effectiveness: 3}
    ],
  },
  anxiety: {
    category: 'mood',
    description: "Hormonal fluctuations can increase anxiety. These techniques may help reduce anxious feelings.",
    ideas: [
      {text: 'Practice deep breathing exercises (4-7-8 technique)', effectiveness: 4},
      {text: 'Try progressive muscle relaxation', effectiveness: 4},
      {text: 'Limit caffeine and alcohol consumption', effectiveness: 3},
      {text: 'Engage in regular physical activity', effectiveness: 5},
      {text: 'Consider mindfulness meditation apps', effectiveness: 4},
      {text: 'Connect with supportive friends or family', effectiveness: 4},
      {text: 'Create a worry journal to externalize concerns', effectiveness: 3}
    ],
  },
  'back pain': {
    category: 'pain',
    description: "Period-related back pain is common and can be managed with these approaches.",
    ideas: [
      {text: 'Apply a heating pad to your lower back', effectiveness: 4},
      {text: 'Try gentle stretching or yoga poses', effectiveness: 4},
      {text: 'Practice good posture throughout the day', effectiveness: 3},
      {text: 'Consider over-the-counter pain relievers (consult your doctor)', effectiveness: 4},
      {text: 'Try a warm bath with Epsom salts', effectiveness: 3},
      {text: 'Get a gentle massage if possible', effectiveness: 4},
      {text: 'Rest when needed and avoid heavy lifting', effectiveness: 3}
    ],
  },
  nausea: {
    category: 'physical',
    description: "Some people experience nausea during their period. These remedies may help provide relief.",
    ideas: [
      {text: 'Sip ginger tea or chew on ginger candies', effectiveness: 4},
      {text: 'Eat small, frequent meals instead of large ones', effectiveness: 4},
      {text: 'Stay hydrated with small sips of water', effectiveness: 3},
      {text: 'Try peppermint tea or aromatherapy', effectiveness: 3},
      {text: 'Avoid greasy or spicy foods', effectiveness: 4},
      {text: 'Rest in a cool, well-ventilated area', effectiveness: 3},
      {text: 'Consider acupressure wristbands designed for nausea', effectiveness: 3}
    ],
  },
  'breast tenderness': {
    category: 'pain',
    description: 'Hormone shifts can make breasts tender. Soft support often helps more than pressure.',
    ideas: [
      { text: 'Wear a soft, supportive bra (or go braless at home)', effectiveness: 4 },
      { text: 'Use a warm or cool compress for short intervals', effectiveness: 3 },
      { text: 'Reduce caffeine if you notice a link in your logs', effectiveness: 3 },
      { text: 'Sleep on your back or side with pillow support', effectiveness: 3 },
      { text: 'Avoid high-impact workouts on peak tenderness days', effectiveness: 4 },
    ],
  },
  irritability: {
    category: 'mood',
    description: 'Irritability often clusters premenstrually. Soften load — do not force cheer.',
    ideas: [
      { text: 'Protect a low-stimulus block in your day', effectiveness: 4 },
      { text: 'Eat regular meals to avoid blood-sugar crashes', effectiveness: 4 },
      { text: 'Short walk or stretch before hard conversations', effectiveness: 3 },
      { text: 'Name what usually helps in your own logs', effectiveness: 4 },
    ],
  },
  'low mood': {
    category: 'mood',
    description: 'Low mood around the cycle is common. Patterns from your history are descriptive, not diagnostic.',
    ideas: [
      { text: 'Keep daylight exposure early if you can', effectiveness: 4 },
      { text: 'Message one trusted person — small contact counts', effectiveness: 4 },
      { text: 'Gentle movement over intense workouts', effectiveness: 3 },
      { text: 'If low mood persists beyond your usual pattern, talk to a clinician', effectiveness: 5 },
    ],
  },
  'digestive changes': {
    category: 'physical',
    description: 'Bowel habits often shift with hormones. Comfort food and pacing help.',
    ideas: [
      { text: 'Favor familiar, easy-to-digest meals', effectiveness: 4 },
      { text: 'Warm drinks and unhurried meals', effectiveness: 3 },
      { text: 'Light walking after eating', effectiveness: 3 },
      { text: 'Note fiber and dairy patterns in your log', effectiveness: 4 },
    ],
  },
  'hot flashes': {
    category: 'physical',
    description: 'Sudden heat can show up around hormonal swings. Cooling and layers help.',
    ideas: [
      { text: 'Dress in layers you can shed quickly', effectiveness: 4 },
      { text: 'Keep water nearby and sip cool drinks', effectiveness: 3 },
      { text: 'Lower room temperature or use a fan at night', effectiveness: 4 },
      { text: 'Breathing pace: slow exhale longer than inhale', effectiveness: 3 },
    ],
  },
};

const CATEGORIES: Record<string, string> = {
  all: 'All',
  pain: 'Pain',
  mood: 'Mood',
  physical: 'Physical',
  sleep: 'Sleep',
  skin: 'Skin',
  other: 'Other',
};

/** Distinct soft fill + accent text per symptom (and category fallback) */
const SYMPTOM_TONE: Record<string, { chip: string; icon: string; accent: string; bar: string }> = {
  cramps: {
    chip: 'bg-coral-soft text-primary',
    icon: 'bg-primary text-white',
    accent: 'text-primary',
    bar: 'bg-primary',
  },
  headache: {
    chip: 'bg-lavender-soft text-lavender',
    icon: 'bg-lavender text-white',
    accent: 'text-lavender',
    bar: 'bg-lavender',
  },
  'back pain': {
    chip: 'bg-peach-soft text-peach',
    icon: 'bg-peach text-white',
    accent: 'text-peach',
    bar: 'bg-peach',
  },
  bloating: {
    chip: 'bg-phase-follicular/15 text-phase-follicular',
    icon: 'bg-phase-follicular text-white',
    accent: 'text-phase-follicular',
    bar: 'bg-phase-follicular',
  },
  fatigue: {
    chip: 'bg-phase-pms/15 text-phase-pms',
    icon: 'bg-phase-pms text-white',
    accent: 'text-phase-pms',
    bar: 'bg-phase-pms',
  },
  nausea: {
    chip: 'bg-peach-soft/80 text-peach',
    icon: 'bg-peach/90 text-white',
    accent: 'text-peach',
    bar: 'bg-peach',
  },
  'food cravings': {
    chip: 'bg-coral-soft/80 text-primary',
    icon: 'bg-primary/85 text-white',
    accent: 'text-primary',
    bar: 'bg-primary',
  },
  'mood swings': {
    chip: 'bg-lavender-soft text-lavender',
    icon: 'bg-lavender text-white',
    accent: 'text-lavender',
    bar: 'bg-lavender',
  },
  anxiety: {
    chip: 'bg-peach-soft text-peach',
    icon: 'bg-peach text-white',
    accent: 'text-peach',
    bar: 'bg-peach',
  },
  acne: {
    chip: 'bg-blush text-peach',
    icon: 'bg-peach/85 text-white',
    accent: 'text-peach',
    bar: 'bg-peach',
  },
  insomnia: {
    chip: 'bg-lavender-soft/90 text-lavender',
    icon: 'bg-charcoal text-white',
    accent: 'text-lavender',
    bar: 'bg-lavender',
  },
  'breast tenderness': {
    chip: 'bg-coral-soft text-primary',
    icon: 'bg-primary text-white',
    accent: 'text-primary',
    bar: 'bg-primary',
  },
  irritability: {
    chip: 'bg-peach-soft text-peach',
    icon: 'bg-peach text-white',
    accent: 'text-peach',
    bar: 'bg-peach',
  },
  'low mood': {
    chip: 'bg-lavender-soft text-lavender',
    icon: 'bg-lavender text-white',
    accent: 'text-lavender',
    bar: 'bg-lavender',
  },
  'digestive changes': {
    chip: 'bg-phase-follicular/15 text-phase-follicular',
    icon: 'bg-phase-follicular text-white',
    accent: 'text-phase-follicular',
    bar: 'bg-phase-follicular',
  },
  'hot flashes': {
    chip: 'bg-coral-soft text-primary',
    icon: 'bg-primary text-white',
    accent: 'text-primary',
    bar: 'bg-primary',
  },
};

const CATEGORY_TONE: Record<string, { card: string; dot: string }> = {
  pain: { card: 'bg-coral-soft/70 border-primary/15', dot: 'bg-primary' },
  mood: { card: 'bg-lavender-soft/80 border-lavender/20', dot: 'bg-lavender' },
  physical: { card: 'bg-phase-follicular/15 border-phase-follicular/20', dot: 'bg-phase-follicular' },
  sleep: { card: 'bg-lavender-soft/50 border-charcoal/10', dot: 'bg-charcoal' },
  skin: { card: 'bg-peach-soft/80 border-peach/20', dot: 'bg-peach' },
  other: { card: 'bg-surface border-hairline', dot: 'bg-muted-foreground' },
};

const FALLBACK_TONE = {
  chip: 'bg-surface text-muted-foreground',
  icon: 'bg-primary text-white',
  accent: 'text-primary',
  bar: 'bg-primary',
};

const TONE_ROTATION = Object.values(SYMPTOM_TONE);

function toneFor(symptom: string) {
  const key = symptom.toLowerCase();
  if (SYMPTOM_TONE[key]) return SYMPTOM_TONE[key];
  // Stable distinct color for unknown logged symptoms
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i) * (i + 1)) % 997;
  return TONE_ROTATION[hash % TONE_ROTATION.length] || FALLBACK_TONE;
}

const DEFAULT_REMEDY = {
  description: 'General self-care strategies that may help with this symptom.',
  category: 'other' as const,
  ideas: [
    { text: 'Rest when needed', effectiveness: 3 },
    { text: 'Stay hydrated', effectiveness: 3 },
    { text: 'Practice self-care', effectiveness: 3 },
    { text: 'Consider speaking with a healthcare provider', effectiveness: 5 },
  ],
};

const ReliefIdeas: React.FC<ReliefIdeasProps> = ({ periodEntries }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [open, setOpen] = useState<string | null>(null);

  // Today's entry symptoms — shown first with priority
  const todayStr = new Date().toISOString().split('T')[0];
  const todayEntry = periodEntries.find(e => e.date === todayStr);
  const todaySymptoms = (todayEntry?.symptoms || []).map(s => s.toLowerCase());

  // Find symptoms from all entries
  const allSymptoms = new Set<string>();
  periodEntries.forEach(entry => {
    entry.symptoms?.forEach(symptom => {
      allSymptoms.add(symptom.toLowerCase());
    });
  });

  // Filter symptoms based on search term and category
  const filteredSymptoms = Array.from(allSymptoms).filter(symptom => {
    const matchesSearch = symptom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' ||
      (RELIEF_IDEAS[symptom]?.category === selectedCategory);

    return matchesSearch && matchesCategory;
  });

  const toggle = (symptom: string) => setOpen(open === symptom ? null : symptom);

  // If no symptoms logged yet, show a quiet overview of what's available
  if (allSymptoms.size === 0) {
    return (
      <Page>
        <PageHeader
          eyebrow="Relief"
          title="Feel better"
          lede="Log symptoms to personalize this library — or browse by category."
        />
        <div className="grid grid-cols-2 gap-2.5">
          {Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, label]) => {
            const cat = CATEGORY_TONE[key] || CATEGORY_TONE.other;
            return (
              <div
                key={key}
                className={cn(
                  'soft-card overflow-hidden border p-4 transition-transform active:scale-[0.98]',
                  cat.card,
                )}
              >
                <span className={cn('mb-2 inline-block h-2 w-2 rounded-full', cat.dot)} />
                <p className="text-[0.875rem] font-extrabold">{label}</p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground">
                  {key === 'pain' && 'Cramps, headaches, back pain'}
                  {key === 'mood' && 'Mood swings & anxiety'}
                  {key === 'physical' && 'Bloating, fatigue, cravings'}
                  {key === 'sleep' && 'Sleep during your cycle'}
                  {key === 'skin' && 'Hormonal breakouts'}
                  {key === 'other' && 'Everything else'}
                </p>
              </div>
            );
          })}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Relief"
        title="Feel better"
        lede="Practical ideas from common symptoms — not medical advice. Grounded in what you log."
      />

      {todaySymptoms.length > 0 ? (
        <SoftCard wash className="rise mb-4 overflow-hidden !p-4">
          <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
            Logged today
          </p>
          <div className="flex flex-wrap gap-2">
            {todaySymptoms.filter((s) => RELIEF_IDEAS[s]).map((s) => {
              const t = toneFor(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSearchTerm(s)}
                  className={cn(
                    'quiet-ring rounded-full px-3.5 py-1.5 text-[0.75rem] font-bold capitalize shadow-sm transition-transform active:scale-95',
                    t.chip,
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </SoftCard>
      ) : null}

      <SoftCard className="rise mb-4 !p-3">
        <div className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={2} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search relief"
            className="w-full bg-transparent text-[0.875rem] font-medium placeholder:text-muted-foreground/70 focus:outline-none"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(CATEGORIES).map(([key, label]) => {
            const active = selectedCategory === key;
            const cat = CATEGORY_TONE[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(key)}
                aria-pressed={active}
                className={cn(
                  'quiet-ring rounded-full px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-wider transition-all duration-200',
                  active && key === 'all' && 'bg-primary text-white shadow-sm',
                  active && key === 'pain' && 'bg-primary text-white shadow-sm',
                  active && key === 'mood' && 'bg-lavender text-white shadow-sm',
                  active && key === 'physical' && 'bg-phase-follicular text-white shadow-sm',
                  active && key === 'sleep' && 'bg-charcoal text-white shadow-sm',
                  active && key === 'skin' && 'bg-peach text-white shadow-sm',
                  active && key === 'other' && 'bg-muted-foreground text-white shadow-sm',
                  !active && 'bg-surface text-muted-foreground hover:text-foreground',
                  !active && cat && 'hover:bg-opacity-80',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </SoftCard>

      <ul className="rise space-y-2.5">
        {filteredSymptoms.map((symptom) => {
          const relief = RELIEF_IDEAS[symptom] || DEFAULT_REMEDY;
          const isOpen = open === symptom;
          const t = toneFor(symptom);
          const catTone = CATEGORY_TONE[relief.category] || CATEGORY_TONE.other;
          return (
            <li key={symptom}>
              <SoftCard
                className={cn(
                  '!p-0 overflow-hidden transition-shadow duration-300',
                  isOpen && 'shadow-float',
                )}
              >
                <div className={cn('h-1 w-full', t.bar)} />
                <button
                  type="button"
                  onClick={() => toggle(symptom)}
                  aria-expanded={isOpen}
                  className="quiet-ring flex w-full items-start gap-3 p-4 text-left"
                >
                  <span
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-transform',
                      t.icon,
                      isOpen && 'scale-105',
                    )}
                  >
                    <HeartPulse className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[1.0625rem] font-extrabold capitalize leading-tight">
                        {symptom}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider',
                          t.chip,
                        )}
                      >
                        {CATEGORIES[relief.category] || 'Other'}
                      </span>
                    </span>
                    <span className="mt-1 block text-[0.75rem] leading-relaxed text-muted-foreground">
                      {relief.description}
                    </span>
                  </span>
                  <ChevronDown
                    strokeWidth={1.75}
                    className={cn(
                      'mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300',
                      isOpen && cn('rotate-180', t.accent),
                    )}
                  />
                </button>
                <div
                  className={cn(
                    'grid transition-all duration-400',
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <ol
                      className={cn(
                        'space-y-2 border-t border-hairline px-4 py-3',
                        catTone.card,
                      )}
                    >
                      {relief.ideas.map((idea, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 rounded-2xl bg-card/90 px-3 py-2.5 shadow-sm"
                        >
                          <span
                            className={cn(
                              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-extrabold',
                              t.chip,
                            )}
                          >
                            {i + 1}
                          </span>
                          <span className="flex-1 text-[0.8125rem] leading-relaxed">{idea.text}</span>
                          <span className={cn('shrink-0 text-[0.65rem]', t.accent)}>
                            {'●'.repeat(idea.effectiveness)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </SoftCard>
            </li>
          );
        })}
      </ul>

      {!filteredSymptoms.length ? (
        <SoftCard className="mt-4">
          <p className="text-center text-[0.875rem] text-muted-foreground">
            Nothing matches that search.
          </p>
        </SoftCard>
      ) : null}

      <p className="mt-8 max-w-xl text-[0.75rem] leading-relaxed text-muted-foreground">
        Comfort guidance, not medical advice. Persistent symptoms need a clinician.
      </p>
    </Page>
  );
};
export default ReliefIdeas;
