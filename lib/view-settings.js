// Reading view preferences, persisted in AsyncStorage (RN port of web/lib/view-settings.js).
// Loaded after mount, not in useState init, so the first paint uses defaults then rehydrates.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'mh_view_settings';

export const FONT_MIN = 0.8;
export const FONT_MAX = 1.8;
export const FONT_STEP = 0.1;

export const LINE_OPTIONS = [
  { value: 1.5, label: '좁게' },
  { value: 1.9, label: '보통' },
  { value: 2.4, label: '넓게' },
];

// versions: null → fall back to DEFAULT_VERSIONS (lib/versions)
export const DEFAULT_VIEW = { fontScale: 1, lineHeight: 1.9, versions: null };

export async function loadView() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_VIEW, ...JSON.parse(raw) } : { ...DEFAULT_VIEW };
  } catch {
    return { ...DEFAULT_VIEW };
  }
}

export async function saveView(s) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
}

export const clampFont = (n) => Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(n * 10) / 10));

// The base font size (px) that fontScale multiplies. Web used rem; RN needs an absolute base.
export const BASE_FONT_PX = 17;
