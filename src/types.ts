export type GameStatus = 'ready' | 'running' | 'paused' | 'over';

export type AvatarId = 'sprout' | 'comet' | 'ember' | 'moss' | 'byte' | 'luna' | 'pebble' | 'volt';

export interface AvatarDefinition {
  id: AvatarId;
  name: string;
  tagline: string;
  emoji: string;
  colors: string[];
}

export interface PlayerAvatar {
  id: AvatarId;
  color: string;
}

export interface ScoreEntry {
  id: string;
  player_name: string;
  score: number;
  avatar_id: AvatarId;
  avatar_color: string;
  created_at: string;
}

export const AVATARS: AvatarDefinition[] = [
  { id: 'sprout', name: 'Sprout', tagline: 'Petit mais tenace', emoji: '🌱', colors: ['#b8ec72', '#74d9b5', '#f3c46d', '#f28e85'] },
  { id: 'comet', name: 'Comet', tagline: 'Toujours plus loin', emoji: '☄️', colors: ['#9bd9ff', '#b5a1ff', '#f7a7d2', '#f8c878'] },
  { id: 'ember', name: 'Ember', tagline: 'Né de la chaleur', emoji: '🔥', colors: ['#ff986f', '#ffbf69', '#f27b9b', '#c7a2ff'] },
  { id: 'moss', name: 'Moss', tagline: 'Calme et sauvage', emoji: '🍃', colors: ['#8bd3a8', '#b8d77a', '#76c9c3', '#e7bd74'] },
  { id: 'byte', name: 'Byte', tagline: "Un pixel d'avance", emoji: '🤖', colors: ['#91d7df', '#a9b8ff', '#f19bb7', '#c1d17c'] },
  { id: 'luna', name: 'Luna', tagline: 'Vient de la nuit', emoji: '🌙', colors: ['#b9a7ff', '#8db9ed', '#e4a7d9', '#e4c77d'] },
  { id: 'pebble', name: 'Pebble', tagline: 'Solide comme la roche', emoji: '🪨', colors: ['#c3b4a5', '#91b8b6', '#d8aa76', '#b4a0db'] },
  { id: 'volt', name: 'Volt', tagline: 'Une énergie folle', emoji: '⚡', colors: ['#e6df76', '#9ce1b9', '#f2a16c', '#a9baff'] },
];

export const DEFAULT_AVATAR: PlayerAvatar = { id: 'sprout', color: '#b8ec72' };
