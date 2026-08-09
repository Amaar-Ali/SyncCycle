import type { LucideIcon } from 'lucide-react';
import {
  Angry,
  Annoyed,
  BatteryLow,
  CloudRain,
  Droplets,
  Frown,
  Heart,
  Laugh,
  Meh,
  Moon,
  Thermometer,
  Zap,
  Wind,
  Flame,
} from 'lucide-react';

export type SymptomCategory = 'pain' | 'physical' | 'mood' | 'skin' | 'sleep' | 'other';

export interface SymptomDef {
  id: string;
  label: string;
  category: SymptomCategory;
  icon: LucideIcon;
  tone: string;
  /** Key used in ReliefIdeas lookup (lowercase) */
  reliefKey: string;
}

/** Expanded but focused symptom library — shared by Log + Relief + analytics. */
export const SYMPTOM_LIBRARY: SymptomDef[] = [
  { id: 'Cramps', label: 'Cramps', category: 'pain', icon: Thermometer, tone: 'bg-coral-soft text-primary', reliefKey: 'cramps' },
  { id: 'Headache', label: 'Headache', category: 'pain', icon: CloudRain, tone: 'bg-lavender-soft text-lavender', reliefKey: 'headache' },
  { id: 'Back pain', label: 'Back pain', category: 'pain', icon: Zap, tone: 'bg-lavender-soft text-lavender', reliefKey: 'back pain' },
  { id: 'Breast tenderness', label: 'Breast tenderness', category: 'pain', icon: Heart, tone: 'bg-coral-soft text-primary', reliefKey: 'breast tenderness' },
  { id: 'Bloating', label: 'Bloating', category: 'physical', icon: Droplets, tone: 'bg-peach-soft text-peach', reliefKey: 'bloating' },
  { id: 'Fatigue', label: 'Fatigue', category: 'physical', icon: BatteryLow, tone: 'bg-muted text-muted-foreground', reliefKey: 'fatigue' },
  { id: 'Nausea', label: 'Nausea', category: 'physical', icon: Frown, tone: 'bg-peach-soft text-peach', reliefKey: 'nausea' },
  { id: 'Food cravings', label: 'Food cravings', category: 'physical', icon: Laugh, tone: 'bg-peach-soft text-peach', reliefKey: 'food cravings' },
  { id: 'Digestive changes', label: 'Digestive changes', category: 'physical', icon: Wind, tone: 'bg-phase-follicular/15 text-phase-follicular', reliefKey: 'digestive changes' },
  { id: 'Hot flashes', label: 'Hot flashes', category: 'physical', icon: Flame, tone: 'bg-coral-soft text-primary', reliefKey: 'hot flashes' },
  { id: 'Mood swings', label: 'Mood swings', category: 'mood', icon: Annoyed, tone: 'bg-lavender-soft text-lavender', reliefKey: 'mood swings' },
  { id: 'Irritability', label: 'Irritability', category: 'mood', icon: Angry, tone: 'bg-coral-soft text-primary', reliefKey: 'irritability' },
  { id: 'Anxiety', label: 'Anxiety', category: 'mood', icon: Zap, tone: 'bg-muted text-foreground', reliefKey: 'anxiety' },
  { id: 'Low mood', label: 'Low mood', category: 'mood', icon: CloudRain, tone: 'bg-lavender-soft text-lavender', reliefKey: 'low mood' },
  { id: 'Acne', label: 'Acne', category: 'skin', icon: Meh, tone: 'bg-blush text-peach', reliefKey: 'acne' },
  { id: 'Insomnia', label: 'Insomnia', category: 'sleep', icon: Moon, tone: 'bg-lavender-soft text-lavender', reliefKey: 'insomnia' },
];

export const SYMPTOM_CATEGORIES: { id: SymptomCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pain', label: 'Pain' },
  { id: 'physical', label: 'Physical' },
  { id: 'mood', label: 'Mood' },
  { id: 'skin', label: 'Skin' },
  { id: 'sleep', label: 'Sleep' },
];

export function symptomById(id: string): SymptomDef | undefined {
  return SYMPTOM_LIBRARY.find((s) => s.id.toLowerCase() === id.toLowerCase());
}
