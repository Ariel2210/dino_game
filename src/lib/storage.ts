// Local persistence helpers (profile, high score, offline leaderboard).
// Kept framework-free so they can be unit-tested with a stubbed localStorage.

export interface StoredScore {
  id?: string | number;
  player_name: string;
  avatar_id: string;
  score: number;
  created_at?: string;
}

export const STORAGE_KEYS = {
  playerName: 'stellar_player_name',
  avatarId: 'stellar_avatar_id',
  highScore: 'stellar_high_score',
  leaderboard: 'stellar_run_local_leaderboard',
} as const;

export function sanitizeName(raw: string): string {
  const clean = raw.trim().slice(0, 20);
  return clean || 'Pilote';
}

export function loadProfile(): { name: string; avatarId: string } {
  try {
    return {
      name: localStorage.getItem(STORAGE_KEYS.playerName) || 'Pilote',
      avatarId: localStorage.getItem(STORAGE_KEYS.avatarId) || 'cyber_runner',
    };
  } catch {
    return { name: 'Pilote', avatarId: 'cyber_runner' };
  }
}

export function saveProfile(name: string, avatarId: string): { name: string; avatarId: string } {
  const profile = { name: sanitizeName(name), avatarId };
  try {
    localStorage.setItem(STORAGE_KEYS.playerName, profile.name);
    localStorage.setItem(STORAGE_KEYS.avatarId, profile.avatarId);
  } catch {
    // Storage unavailable (private mode, quota): the game still works in memory.
  }
  return profile;
}

export function loadHighScore(): number {
  try {
    return Number(localStorage.getItem(STORAGE_KEYS.highScore) || 0) || 0;
  } catch {
    return 0;
  }
}

/** Saves the score only if it beats the current record. Returns the best score. */
export function saveHighScore(score: number): number {
  const best = Math.max(loadHighScore(), Math.floor(score));
  try {
    localStorage.setItem(STORAGE_KEYS.highScore, String(best));
  } catch {
    // ignore
  }
  return best;
}

export function loadLocalLeaderboard(): StoredScore[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.leaderboard);
    return raw ? (JSON.parse(raw) as StoredScore[]) : [];
  } catch {
    return [];
  }
}

/** Adds a score to the local board, keeps it sorted and capped at 10 entries. */
export function pushLocalScore(entry: StoredScore): StoredScore[] {
  const list = [...loadLocalLeaderboard(), { ...entry, created_at: new Date().toISOString() }];
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 10);
  try {
    localStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(top));
  } catch {
    // ignore
  }
  return top;
}
