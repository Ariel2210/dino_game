import { createClient } from '@supabase/supabase-js';
import { loadLocalLeaderboard, pushLocalScore } from './storage';
import type { StoredScore } from './storage';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// The anon key is a public key protected by Row Level Security policies.
// Never put the service_role key in the frontend.
export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('your-supabase')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type ScoreEntry = StoredScore;

export async function fetchLeaderboard(): Promise<ScoreEntry[]> {
  if (!supabase) return loadLocalLeaderboard();

  try {
    const { data, error } = await supabase
      .from('stellar_scores')
      .select('*')
      .order('score', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Supabase fetch error:', error.message);
      return loadLocalLeaderboard();
    }
    return (data as ScoreEntry[]) || [];
  } catch (err) {
    console.error('Leaderboard connection error:', err);
    return loadLocalLeaderboard();
  }
}

export async function submitScore(entry: ScoreEntry): Promise<boolean> {
  // Always keep a local copy first: it is the offline fallback and the backup.
  pushLocalScore(entry);

  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('stellar_scores')
      .insert([{
        player_name: entry.player_name,
        avatar_id: entry.avatar_id,
        score: entry.score,
      }]);

    if (error) {
      console.error('Supabase insert error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Submit score error:', err);
    return false;
  }
}
