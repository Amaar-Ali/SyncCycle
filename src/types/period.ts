export interface PeriodEntry {
  id?: string;
  userId?: string;
  date: string;
  flow: 'none' | 'light' | 'medium' | 'heavy';
  symptoms: string[];
  mood: string;
  notes: string;
  isFirstDayOfCycle: boolean;
  /** Phase 2 — private optional fields; never shared with partner by default */
  medications?: string[];
  menstrualProducts?: string[];
  sexualActivity?: string | null;
}

export interface CycleData {
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string;
  averageCycleLength: number;
}

export interface DayInfo {
  date: string;
  phase: 'period' | 'follicular' | 'ovulation' | 'luteal' | 'pms' | null;
  isPeriod: boolean;
  isOvulation: boolean;
  isFertile: boolean;
  dayOfCycle: number;
}

export interface LogEntry {
  id?: string;
  userId: string;
  timestamp: Date;
  level: 'info' | 'warning' | 'error';
  message: string;
  details?: any;
  component?: string;
}
