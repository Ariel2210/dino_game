export type ObstacleKind = 'crystal' | 'monolith' | 'drone';

export interface SpawnStep {
  kind: ObstacleKind;
  delay: number;
}

export function nextPattern(score: number): SpawnStep[] {
  const r = Math.random();
  if (score >= 150) {
    if (r < 0.34) {
      const kind: ObstacleKind = r < 0.17 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.05 },
        { kind: 'drone', delay: 1.1 },
      ];
    }
    if (r < 0.67) {
      const kind: ObstacleKind = r < 0.505 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.0 },
        { kind, delay: 1.15 },
      ];
    }
    const k1: ObstacleKind = r < 0.835 ? 'crystal' : 'monolith';
    const k2: ObstacleKind = r < 0.9 ? 'drone' : k1;
    return [
      { kind: k1, delay: 1.05 },
      { kind: k2, delay: 1.1 },
    ];
  }
  if (score >= 60) {
    if (r < 0.22) {
      const kind: ObstacleKind = r < 0.11 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.05 },
        { kind, delay: 1.2 },
      ];
    }
    if (r < 0.36) {
      return [
        { kind: 'drone', delay: 1.05 },
        { kind: 'crystal', delay: 1.15 },
      ];
    }
  }
  const singleKind: ObstacleKind = r < 0.34 ? 'crystal' : r < 0.67 ? 'monolith' : 'drone';
  return [{ kind: singleKind, delay: 1.0 }];
}