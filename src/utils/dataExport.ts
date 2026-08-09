import { PeriodEntry } from '@/types/period';
import { UserPreferences, DEFAULT_PREFERENCES } from '@/types/preferences';

export const EXPORT_VERSION = 2;

export interface SyncCycleExport {
  version: number;
  exportDate: string;
  app: 'SyncCycle';
  user: {
    uid: string;
    email: string | null;
    displayName: string | null;
  };
  entries: PeriodEntry[];
  preferences?: Partial<UserPreferences>;
  profile?: Record<string, unknown>;
}

export interface ImportPreview {
  version: number;
  entryCount: number;
  dateRange: { from: string | null; to: string | null };
  newCount: number;
  duplicateCount: number;
  invalidCount: number;
  validEntries: PeriodEntry[];
  duplicateEntries: PeriodEntry[];
  warnings: string[];
}

export function buildExportPayload(args: {
  uid: string;
  email: string | null;
  displayName: string | null;
  entries: PeriodEntry[];
  preferences?: UserPreferences;
  profile?: Record<string, unknown>;
}): SyncCycleExport {
  return {
    version: EXPORT_VERSION,
    exportDate: new Date().toISOString(),
    app: 'SyncCycle',
    user: {
      uid: args.uid,
      email: args.email,
      displayName: args.displayName,
    },
    entries: args.entries.map(({ id: _id, ...rest }) => rest as PeriodEntry),
    preferences: args.preferences || DEFAULT_PREFERENCES,
    profile: args.profile,
  };
}

function isValidDate(d: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d + 'T00:00:00').getTime());
}

function normalizeEntry(raw: unknown): PeriodEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  if (typeof e.date !== 'string' || !isValidDate(e.date)) return null;
  const flow = e.flow;
  const validFlow =
    flow === 'none' || flow === 'light' || flow === 'medium' || flow === 'heavy'
      ? flow
      : 'none';
  return {
    date: e.date,
    flow: validFlow,
    symptoms: Array.isArray(e.symptoms) ? e.symptoms.filter((s) => typeof s === 'string') : [],
    mood: typeof e.mood === 'string' ? e.mood : '',
    notes: typeof e.notes === 'string' ? e.notes : '',
    isFirstDayOfCycle: Boolean(e.isFirstDayOfCycle),
  };
}

export function parseExportJson(text: string): { data: SyncCycleExport | null; error?: string } {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { data: null, error: 'File is not a valid SyncCycle export.' };
    }
    // Support v1 (legacy cycleSense_data) and v2
    const entries = Array.isArray(parsed.entries) ? parsed.entries : null;
    if (!entries) {
      return { data: null, error: 'Missing entries array.' };
    }
    const version = typeof parsed.version === 'number' ? parsed.version : 1;
    const data: SyncCycleExport = {
      version,
      exportDate: typeof parsed.exportDate === 'string' ? parsed.exportDate : new Date().toISOString(),
      app: 'SyncCycle',
      user: {
        uid: parsed.user?.uid || '',
        email: parsed.user?.email ?? null,
        displayName: parsed.user?.displayName ?? null,
      },
      entries,
      preferences: parsed.preferences,
      profile: parsed.profile,
    };
    return { data };
  } catch {
    return { data: null, error: 'Could not parse JSON.' };
  }
}

export function previewImport(
  data: SyncCycleExport,
  existing: PeriodEntry[],
): ImportPreview {
  const existingKeys = new Set(
    existing.map((e) => `${e.date}|${e.flow}|${e.isFirstDayOfCycle}|${(e.symptoms || []).join(',')}|${e.mood}`),
  );
  const dateSet = new Set(existing.map((e) => e.date));

  const validEntries: PeriodEntry[] = [];
  const duplicateEntries: PeriodEntry[] = [];
  let invalidCount = 0;
  const warnings: string[] = [];

  if (data.version > EXPORT_VERSION) {
    warnings.push(`Export version ${data.version} is newer than this app — some fields may be ignored.`);
  }
  if (data.version < 2) {
    warnings.push('Legacy export (v1). Preferences were not included.');
  }

  for (const raw of data.entries) {
    const entry = normalizeEntry(raw);
    if (!entry) {
      invalidCount++;
      continue;
    }
    const key = `${entry.date}|${entry.flow}|${entry.isFirstDayOfCycle}|${entry.symptoms.join(',')}|${entry.mood}`;
    if (existingKeys.has(key) || (dateSet.has(entry.date) && existing.some((e) => e.date === entry.date && e.flow === entry.flow && e.mood === entry.mood))) {
      duplicateEntries.push(entry);
    } else {
      validEntries.push(entry);
    }
  }

  const allDates = [...validEntries, ...duplicateEntries].map((e) => e.date).sort();
  return {
    version: data.version,
    entryCount: data.entries.length,
    dateRange: {
      from: allDates[0] || null,
      to: allDates[allDates.length - 1] || null,
    },
    newCount: validEntries.length,
    duplicateCount: duplicateEntries.length,
    invalidCount,
    validEntries,
    duplicateEntries,
    warnings,
  };
}
