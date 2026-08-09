export interface MoodOption {
  emoji: string;
  label: string;
  value: string;
  color: string;
}

export const moodOptions: MoodOption[] = [
  { emoji: '😊', label: 'Happy', value: 'happy', color: '#10b981' },
  { emoji: '😌', label: 'Calm', value: 'calm', color: '#3b82f6' },
  { emoji: '😢', label: 'Sad', value: 'sad', color: '#8b5cf6' },
  { emoji: '😠', label: 'Angry', value: 'angry', color: '#ef4444' },
  { emoji: '😰', label: 'Anxious', value: 'anxious', color: '#f59e0b' },
  { emoji: '😴', label: 'Tired', value: 'tired', color: '#6b7280' },
  { emoji: '🤗', label: 'Loving', value: 'loving', color: '#ec4899' },
  { emoji: '😤', label: 'Irritated', value: 'irritated', color: '#f97316' },
  { emoji: '🥲', label: 'Emotional', value: 'emotional', color: '#a855f7' },
  { emoji: '😍', label: 'Excited', value: 'excited', color: '#22c55e' },
  { emoji: '🤯', label: 'Overwhelmed', value: 'overwhelmed', color: '#dc2626' },
  { emoji: '😎', label: 'Confident', value: 'confident', color: '#2563eb' }
];

export const getMoodInfo = (moodValue: string): MoodOption | null => {
  return moodOptions.find(mood => mood.value === moodValue) || null;
};

export const getMoodEmoji = (moodValue: string): string => {
  const mood = getMoodInfo(moodValue);
  return mood?.emoji || '😶';
};

export const getMoodLabel = (moodValue: string): string => {
  const mood = getMoodInfo(moodValue);
  return mood?.label || 'Unknown';
};

export const getMoodColor = (moodValue: string): string => {
  const mood = getMoodInfo(moodValue);
  return mood?.color || '#6b7280';
};

// Create lookup objects for backwards compatibility
export const moodEmojis: Record<string, string> = moodOptions.reduce((acc, mood) => {
  acc[mood.value] = mood.emoji;
  return acc;
}, {} as Record<string, string>);

export const moodColors: Record<string, string> = moodOptions.reduce((acc, mood) => {
  acc[mood.value] = mood.color;
  return acc;
}, {} as Record<string, string>);

export const moodLabels: Record<string, string> = moodOptions.reduce((acc, mood) => {
  acc[mood.value] = mood.label;
  return acc;
}, {} as Record<string, string>);