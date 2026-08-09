export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppLockSettings {
  enabled: boolean;
  /** SHA-256 hex of PIN; never store plaintext */
  pinHash: string | null;
  biometricEnabled: boolean;
  /** ISO timestamp of last unlock — session soft unlock window */
  unlockedUntil: string | null;
}

export interface ReminderPreferences {
  period: boolean;
  log: boolean;
  cycle: boolean;
  selfCare: boolean;
  /** Kept for backwards compat with older settings — UI labels it honestly */
  hydration?: boolean;
  mood?: boolean;
  symptoms?: boolean;
  connections?: boolean;
  frequency: 'low' | 'moderate' | 'high';
  quietHours: { start: string; end: string };
  browserNotifications: boolean;
}

export interface UserPreferences {
  theme: ThemePreference;
  /** Education-first home mode — same periodEntries, denser guidance */
  newHereMode: boolean;
  /**
   * First-run tutorial version last completed/skipped.
   * 0 = never seen. Compare to app `TUTORIAL_VERSION`.
   */
  tutorialVersionSeen: number;
  /**
   * What’s-new / welcome-back changelog version last acknowledged.
   * Compare to app `WHATS_NEW_VERSION`.
   */
  whatsNewVersionSeen: number;
  /** ISO — last time the signed-in app shell was active (for return detection). */
  lastActiveAt?: string;
  /** Legacy alias — treated like tutorialVersionSeen >= 1 when true. */
  onboardingCompleted?: boolean;
  appLock: AppLockSettings;
  reminders: ReminderPreferences;
  shareDefaults: {
    includeDay: boolean;
    includePhase: boolean;
    includeNextPeriod: boolean;
    /** Always false by default — sensitive fields never auto-shared */
    includeSymptoms: boolean;
    includeMood: boolean;
    includeNotes: boolean;
  };
  updatedAt?: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  newHereMode: false,
  tutorialVersionSeen: 0,
  whatsNewVersionSeen: 0,
  appLock: {
    enabled: false,
    pinHash: null,
    biometricEnabled: false,
    unlockedUntil: null,
  },
  reminders: {
    period: true,
    log: true,
    cycle: true,
    selfCare: true,
    hydration: false,
    mood: true,
    symptoms: true,
    connections: true,
    frequency: 'moderate',
    quietHours: { start: '22:00', end: '08:00' },
    browserNotifications: false,
  },
  shareDefaults: {
    includeDay: true,
    includePhase: true,
    includeNextPeriod: true,
    includeSymptoms: false,
    includeMood: false,
    includeNotes: false,
  },
};

/** Phase-2 optional private fields — reserved, not used in Phase 1 share/partner. */
export interface PrivateLogExtras {
  medications?: string[];
  menstrualProducts?: string[];
  sexualActivity?: string | null;
}
