// Pure game-engine helpers, kept independent from React so they can be unit-tested.

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Axis-aligned bounding-box collision test. */
export function aabbCollision(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Player hitbox with a small inner padding so collisions feel fair
 * (the visual sprite is bigger than the actual hit zone).
 */
export function playerHitbox(x: number, y: number, width: number, height: number): Box {
  return { x, y: y + 4, width: width - 8, height: height - 8 };
}

/** Obstacle hitbox with the same fairness padding. */
export function obstacleHitbox(x: number, y: number, width: number, height: number): Box {
  return { x: x + 4, y: y + 4, width: width - 8, height: height - 8 };
}

/** Difficulty curve: speed multiplier and spawn delay both scale with score. */
export function computeDifficulty(score: number): { multiplier: number; spawnInterval: number } {
  const multiplier = 1 + Math.floor(score / 300) * 0.15;
  const spawnInterval = Math.max(70, 140 - Math.floor(score / 50) * 10);
  return { multiplier, spawnInterval };
}

/** Pick a random obstacle kind with fixed probabilities. */
export function pickSpawnKind(random: number): 'crystal' | 'drone' | 'coin' {
  if (random < 0.6) return 'crystal';
  if (random < 0.85) return 'drone';
  return 'coin';
}
