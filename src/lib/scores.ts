import { AVATARS, type AvatarId, type PlayerAvatar, type ScoreEntry } from '../types';
import { supabase } from './supabase';

const LOCAL_KEY = 'dustbound:scores:v1';

function readLocalScores(): ScoreEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as ScoreEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalScore(entry: ScoreEntry): void {
  const scores = [entry, ...readLocalScores()]
    .sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at))
    .slice(0, 20);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(scores));
}

function sanitizeName(name: string): string {
  return name.trim().replace(/[<>]/g, '').slice(0, 18) || 'Runner';
}

export async function getScores(): Promise<{ scores: ScoreEntry[]; source: 'online' | 'local' }> {
  if (supabase) {
    const { data, error } = await supabase
      .from('scores')
      .select('id, player_name, score, avatar_id, avatar_color, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(10);
    if (!error && data) return { scores: data as ScoreEntry[], source: 'online' };
    console.warn('Supabase leaderboard unavailable; showing local scores.', error?.message);
  }
  return { scores: readLocalScores().slice(0, 10), source: 'local' };
}

export async function saveScore(input: { name: string; score: number; avatar: PlayerAvatar }): Promise<{ entry: ScoreEntry; source: 'online' | 'local'; warning?: string }> {
  const avatarId = (AVATARS.some((avatar) => avatar.id === input.avatar.id) ? input.avatar.id : 'sprout') as AvatarId;
  const payload = {
    player_name: sanitizeName(input.name),
    score: Math.max(0, Math.floor(input.score)),
    avatar_id: avatarId,
    avatar_color: input.avatar.color,
  };

  if (supabase) {
    const { data, error } = await supabase.from('scores').insert(payload).select().single();
    if (!error && data) return { entry: data as ScoreEntry, source: 'online' };
    console.warn('Could not save score online; saved locally instead.', error?.message);
    const localEntry: ScoreEntry = { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() };
    writeLocalScore(localEntry);
    return { entry: localEntry, source: 'local', warning: 'Le classement en ligne est indisponible. Ton score a été conservé sur cet appareil.' };
  }

  const localEntry: ScoreEntry = { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() };
  writeLocalScore(localEntry);
  return { entry: localEntry, source: 'local', warning: 'Mode local : configure Supabase pour partager ton score avec tout le monde.' };
}
