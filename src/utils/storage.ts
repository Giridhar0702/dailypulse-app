import type { AppData } from '../types';
import { DEFAULT_SETTINGS, STARTER_REMINDERS } from '../data/presets';

const STORAGE_KEY = 'dailypulse_data_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        reminders: STARTER_REMINDERS,
        completions: {},
        snoozes: {},
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : STARTER_REMINDERS,
      completions: parsed.completions && typeof parsed.completions === 'object' ? parsed.completions : {},
      snoozes: parsed.snoozes && typeof parsed.snoozes === 'object' ? parsed.snoozes : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return {
      reminders: STARTER_REMINDERS,
      completions: {},
      snoozes: {},
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Handle storage quota silently
  }
}

export function exportAppDataJson(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedData(raw: string): AppData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!Array.isArray(parsed.reminders)) return null;
    return {
      reminders: parsed.reminders,
      completions: parsed.completions && typeof parsed.completions === 'object' ? parsed.completions : {},
      snoozes: {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return null;
  }
}
