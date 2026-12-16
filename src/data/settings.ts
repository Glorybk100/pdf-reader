import { useQuery } from './useQuery';
import { db, notify } from './db';

/** Reader + app preferences. v2 adds theme and font choices on top of these. */
export type Settings = {
  fontSize: number; // reflow body size in px
  lineHeight: number; // multiplier
  margin: number; // horizontal padding in px
  justify: boolean;
  keepAwake: boolean;
  tapToTurn: boolean; // tap screen edges to scroll a page
  dictionaryOnline: boolean; // fall back to dictionaryapi.dev when the word isn't in the offline list
  homeScene: string;
  theme: string; // v2: oat | sage | chai | lamplight
  readingFont: string; // v2: sourceSerif | literata | atkinson | lora
  dailyGoalMinutes: number;
  cropMargins: boolean; // original pages
  hintSeen: boolean; // first-run highlight tip shown
};

export const DEFAULT_SETTINGS: Settings = {
  fontSize: 18,
  lineHeight: 1.6,
  margin: 24,
  justify: false,
  keepAwake: true,
  tapToTurn: true,
  dictionaryOnline: true,
  homeScene: 'rainyNook',
  theme: 'oat',
  readingFont: 'sourceSerif',
  dailyGoalMinutes: 20,
  cropMargins: true,
  hintSeen: false,
};

export function getSettings(): Settings {
  const rows = db.getAllSync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {}
  }
  return out as Settings;
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  db.runSync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    key,
    JSON.stringify(value)
  );
  notify('settings');
}

export function useSettings() {
  return useQuery(getSettings, ['settings']);
}
