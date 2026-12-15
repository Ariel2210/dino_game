export interface GameSettings {
  reducedMotion: boolean;
  muted: boolean;
}

const SETTINGS_KEY = 'dustbound:settings:v1';
export const SETTINGS_EVENT = 'dustbound:settings';

export const DEFAULT_SETTINGS: GameSettings = {
  reducedMotion: false,
  muted: false,
};

export function readSettings(): GameSettings {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (parsed && typeof parsed === 'object') {
      const value = parsed as Partial<GameSettings>;
      return {
        reducedMotion: typeof value.reducedMotion === 'boolean' ? value.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
        muted: typeof value.muted === 'boolean' ? value.muted : DEFAULT_SETTINGS.muted,
      };
    }
  } catch {
    // Corrupted or unavailable storage: fall back to defaults.
  }
  return { ...DEFAULT_SETTINGS };
}

export function writeSettings(next: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode, quota); settings still apply this session.
  }
  window.dispatchEvent(new CustomEvent<GameSettings>(SETTINGS_EVENT, { detail: next }));
}

export function subscribeSettings(listener: (settings: GameSettings) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<GameSettings>).detail);
  window.addEventListener(SETTINGS_EVENT, handler);
  return () => window.removeEventListener(SETTINGS_EVENT, handler);
}
