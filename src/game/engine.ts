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

// ---------------------------------------------------------------------------
// Environments: the world shifts every ENV_STEP points.
// ---------------------------------------------------------------------------

export const ENV_STEP = 250;

export interface Environment {
  id: string;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  ground: string;
  accent: string;
  planet: string;
}

export const ENVIRONMENTS: Environment[] = [
  {
    id: 'nebula',
    name: 'Nébuleuse d’Azur',
    skyTop: '#09090b',
    skyMid: '#0b1a24',
    skyBottom: '#12303f',
    ground: '#22d3ee',
    accent: 'rgba(34, 211, 238, 0.35)',
    planet: 'rgba(34, 211, 238, 0.12)',
  },
  {
    id: 'forge',
    name: 'Forge Solaire',
    skyTop: '#120806',
    skyMid: '#241009',
    skyBottom: '#3d1a0a',
    ground: '#fb923c',
    accent: 'rgba(251, 146, 60, 0.35)',
    planet: 'rgba(248, 113, 113, 0.14)',
  },
  {
    id: 'forest',
    name: 'Forêt Quantique',
    skyTop: '#04120b',
    skyMid: '#072317',
    skyBottom: '#0d3524',
    ground: '#34d399',
    accent: 'rgba(52, 211, 153, 0.35)',
    planet: 'rgba(16, 185, 129, 0.14)',
  },
  {
    id: 'void',
    name: 'Vide Pourpre',
    skyTop: '#0d0616',
    skyMid: '#1c0b2e',
    skyBottom: '#2e1245',
    ground: '#c084fc',
    accent: 'rgba(192, 132, 252, 0.35)',
    planet: 'rgba(217, 70, 239, 0.14)',
  },
];

export function getEnvironmentIndex(score: number): number {
  return Math.floor(score / ENV_STEP) % ENVIRONMENTS.length;
}

export function getEnvironment(score: number): Environment {
  return ENVIRONMENTS[getEnvironmentIndex(score)];
}

// ---------------------------------------------------------------------------
// Power-ups
// ---------------------------------------------------------------------------

export type PowerUpKind = 'shield' | 'magnet' | 'warp' | 'double';

export interface PowerUpInfo {
  name: string;
  description: string;
  duration: number; // seconds
  color: string;
}

export const POWER_UPS: Record<PowerUpKind, PowerUpInfo> = {
  shield: { name: 'Bouclier Nova', description: 'Absorbe un impact', duration: 10, color: '#38bdf8' },
  magnet: { name: 'Aimant Quantique', description: 'Attire les reliques', duration: 6, color: '#a78bfa' },
  warp: { name: 'Distorsion', description: 'Ralentit le temps', duration: 5, color: '#34d399' },
  double: { name: 'Double Flux', description: 'Score ×2', duration: 7, color: '#fbbf24' },
};

const POWER_UP_ORDER: PowerUpKind[] = ['shield', 'magnet', 'warp', 'double'];

export function pickPowerUp(random: number): PowerUpKind {
  const clamped = Math.min(Math.max(random, 0), 0.9999);
  return POWER_UP_ORDER[Math.floor(clamped * POWER_UP_ORDER.length)];
}
