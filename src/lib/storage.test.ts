import { describe, it, expect, beforeEach } from 'vitest';
import {
  sanitizeName,
  loadProfile,
  saveProfile,
  loadHighScore,
  saveHighScore,
  loadLocalLeaderboard,
  pushLocalScore,
  STORAGE_KEYS,
} from './storage';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  clear(): void {
    this.data.clear();
  }
}

beforeEach(() => {
  (globalThis as any).localStorage = new MemoryStorage();
});

describe('sanitizeName', () => {
  it('falls back to Pilote for blank input', () => {
    expect(sanitizeName('   ')).toBe('Pilote');
  });
  it('trims and caps at 20 characters', () => {
    expect(sanitizeName('  Nova  ')).toBe('Nova');
    expect(sanitizeName('a'.repeat(30))).toHaveLength(20);
  });
});

describe('profile persistence', () => {
  it('returns defaults when nothing is stored', () => {
    expect(loadProfile()).toEqual({ name: 'Pilote', avatarId: 'cyber_runner' });
  });

  it('round-trips a saved profile', () => {
    saveProfile('Orion', 'astro_fox');
    expect(loadProfile()).toEqual({ name: 'Orion', avatarId: 'astro_fox' });
    expect(localStorage.getItem(STORAGE_KEYS.avatarId)).toBe('astro_fox');
  });

  it('sanitizes the name when saving', () => {
    saveProfile('   ', 'mecha_dino');
    expect(loadProfile().name).toBe('Pilote');
  });
});

describe('high score', () => {
  it('starts at 0', () => {
    expect(loadHighScore()).toBe(0);
  });

  it('keeps the best score only', () => {
    expect(saveHighScore(120)).toBe(120);
    expect(saveHighScore(80)).toBe(120);
    expect(loadHighScore()).toBe(120);
  });

  it('floors decimal scores', () => {
    expect(saveHighScore(42.9)).toBe(42);
  });
});

describe('local leaderboard', () => {
  it('is empty by default', () => {
    expect(loadLocalLeaderboard()).toEqual([]);
  });

  it('sorts entries by score descending', () => {
    pushLocalScore({ player_name: 'A', avatar_id: 'cyber_runner', score: 10 });
    pushLocalScore({ player_name: 'B', avatar_id: 'astro_fox', score: 30 });
    pushLocalScore({ player_name: 'C', avatar_id: 'mecha_dino', score: 20 });
    expect(loadLocalLeaderboard().map((e) => e.player_name)).toEqual(['B', 'C', 'A']);
  });

  it('caps the board at 10 entries', () => {
    for (let i = 0; i < 15; i++) {
      pushLocalScore({ player_name: `P${i}`, avatar_id: 'cyber_runner', score: i });
    }
    const board = loadLocalLeaderboard();
    expect(board).toHaveLength(10);
    expect(board[0].score).toBe(14);
  });

  it('stamps entries with a date', () => {
    pushLocalScore({ player_name: 'A', avatar_id: 'cyber_runner', score: 5 });
    expect(loadLocalLeaderboard()[0].created_at).toBeTruthy();
  });
});
