import { describe, it, expect } from 'vitest';
import { AVATARS } from './game';

describe('avatar roster', () => {
  it('offers six distinct creatures', () => {
    expect(AVATARS).toHaveLength(6);
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(6);
    expect(new Set(AVATARS.map((a) => a.name)).size).toBe(6);
  });

  it('gives every creature a complete identity', () => {
    for (const avatar of AVATARS) {
      expect(avatar.name.length).toBeGreaterThan(0);
      expect(avatar.role.length).toBeGreaterThan(0);
      expect(avatar.description.length).toBeGreaterThan(0);
      expect(avatar.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(avatar.accentColor).toMatch(/^#[0-9a-f]{6}$/i);
      expect(avatar.glowColor).toMatch(/^rgba?\(/);
    }
  });

  it('includes the default avatar used by the storage fallback', () => {
    expect(AVATARS.some((a) => a.id === 'cyber_runner')).toBe(true);
  });
});
