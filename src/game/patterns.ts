export type ObstacleKind = 'crystal' | 'monolith' | 'drone';

export interface SpawnStep {
  kind: ObstacleKind;
  delay: number;
}

export function nextPattern(score: number): SpawnStep[] {
  const r = Math.random();
  if (score >= 120) {
    if (r < 0.42) {
      const kind: ObstacleKind = r < 0.17 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.05 },
        { kind: 'drone', delay: 1.1 },
      ];
    }
    if (r < 0.77) {
      const kind: ObstacleKind = r < 0.595 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.0 },
        { kind, delay: 1.15 },
      ];
    }
    const k1: ObstacleKind = r < 0.885 ? 'crystal' : 'monolith';
    const k2: ObstacleKind = r < 0.95 ? 'drone' : k1;
    return [
      { kind: k1, delay: 1.05 },
      { kind: k2, delay: 1.1 },
    ];
  }
  if (score >= 45) {
    if (r < 0.3) {
      const kind: ObstacleKind = r < 0.15 ? 'crystal' : 'monolith';
      return [
        { kind, delay: 1.05 },
        { kind, delay: 1.2 },
      ];
    }
    if (r < 0.46) {
      return [
        { kind: 'drone', delay: 1.05 },
        { kind: 'crystal', delay: 1.15 },
      ];
    }
  }
  const singleKind: ObstacleKind = r < 0.34 ? 'crystal' : r < 0.67 ? 'monolith' : 'drone';
  return [{ kind: singleKind, delay: 1.0 }];
}