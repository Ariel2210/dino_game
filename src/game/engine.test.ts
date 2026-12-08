import { describe, it, expect } from 'vitest';
import { aabbCollision, playerHitbox, obstacleHitbox, computeDifficulty, pickSpawnKind } from './engine';

describe('aabbCollision', () => {
  it('detects overlapping boxes', () => {
    expect(aabbCollision({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
  });

  it('rejects boxes that are only adjacent', () => {
    expect(aabbCollision({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 10, height: 10 })).toBe(false);
  });

  it('rejects boxes far apart', () => {
    expect(aabbCollision({ x: 0, y: 0, width: 10, height: 10 }, { x: 50, y: 50, width: 10, height: 10 })).toBe(false);
  });

  it('respects the vertical axis', () => {
    expect(aabbCollision({ x: 0, y: 0, width: 10, height: 10 }, { x: 0, y: 11, width: 10, height: 10 })).toBe(false);
  });
});

describe('hitboxes', () => {
  it('pads the player box inward for fair collisions', () => {
    expect(playerHitbox(80, 100, 46, 52)).toEqual({ x: 80, y: 104, width: 38, height: 44 });
  });

  it('pads the obstacle box inward', () => {
    expect(obstacleHitbox(100, 200, 32, 45)).toEqual({ x: 104, y: 204, width: 24, height: 37 });
  });

  it('does not collide when the player stands right above a ground obstacle', () => {
    // Player resting on the ground, obstacle 80px away horizontally
    const player = playerHitbox(80, 300, 46, 52);
    const obstacle = obstacleHitbox(180, 300, 32, 45);
    expect(aabbCollision(player, obstacle)).toBe(false);
  });
});

describe('computeDifficulty', () => {
  it('starts at multiplier 1 with the base spawn interval', () => {
    const d = computeDifficulty(0);
    expect(d.multiplier).toBe(1);
    expect(d.spawnInterval).toBe(140);
  });

  it('increases speed every 300 points', () => {
    expect(computeDifficulty(299).multiplier).toBe(1);
    expect(computeDifficulty(300).multiplier).toBeCloseTo(1.15);
    expect(computeDifficulty(600).multiplier).toBeCloseTo(1.3);
  });

  it('shortens the spawn interval every 50 points, with a floor at 70', () => {
    expect(computeDifficulty(50).spawnInterval).toBe(130);
    expect(computeDifficulty(1000).spawnInterval).toBe(70);
  });
});

describe('pickSpawnKind', () => {
  it('maps random values to fixed probabilities', () => {
    expect(pickSpawnKind(0)).toBe('crystal');
    expect(pickSpawnKind(0.59)).toBe('crystal');
    expect(pickSpawnKind(0.6)).toBe('drone');
    expect(pickSpawnKind(0.84)).toBe('drone');
    expect(pickSpawnKind(0.85)).toBe('coin');
    expect(pickSpawnKind(0.99)).toBe('coin');
  });
});
