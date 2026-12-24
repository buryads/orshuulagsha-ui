import { apiCall } from './client';
import type { GamificationMe } from './types';

export type GameId = 'wordle' | 'alias' | 'bombparty' | 'scribble';
export type GameMode = 'daily' | 'practice' | 'party' | 'multiplayer';
export type TileState = 'correct' | 'present' | 'absent';

export interface WordleWordInfo {
  word: string;
  slug: string | null;
  translations: string[];
}

export interface WordleTodaySession {
  won: boolean;
  attempts: number | null;
  score: number;
  xp_awarded: number;
  word_info: WordleWordInfo | null;
}

export interface WordlePuzzleData {
  game: 'wordle';
  mode: 'daily' | 'practice';
  puzzle_key: string;
  word_length: number;
  max_attempts: number;
  already_completed: boolean;
  today_session: WordleTodaySession | null;
}

export interface WordleGuessResult {
  guess: string;
  tiles: TileState[];
  solved: boolean;
  finished: boolean;
  solution: string | null;
  word_info: WordleWordInfo | null;
}

export interface RecordGameSessionPayload {
  game: GameId;
  mode: GameMode;
  puzzle_key?: string | null;
  won: boolean;
  score?: number;
  attempts?: number;
  max_attempts?: number;
  duration_sec?: number;
  meta?: Record<string, unknown>;
}

export interface RecordGameSessionResult {
  guest: boolean;
  saved: boolean;
  duplicate?: boolean;
  session_id?: number;
  game: GameId;
  mode: GameMode;
  puzzle_key: string | null;
  won: boolean;
  score: number;
  xp_awarded: number;
  potential_xp?: number;
  stats: GamificationMe | null;
}

export interface GameStatBreakdown {
  played: number;
  won: number;
  win_rate: number;
  current_streak: number;
  best_streak: number;
  best_score: number;
  total_xp: number;
  guess_distribution?: Record<string, number>;
}

export interface GamesStatsResponse {
  games: Record<GameId, GameStatBreakdown>;
  total_played: number;
  total_xp: number;
  stats: GamificationMe;
}

export async function getWordlePuzzle(
  mode: 'daily' | 'practice' = 'daily',
): Promise<WordlePuzzleData> {
  const body = await apiCall<{ data: WordlePuzzleData }>(
    'GET',
    `/api/games/wordle/puzzle?mode=${mode}`,
  );
  return body.data;
}

export async function submitWordleGuess(payload: {
  puzzle_key: string;
  guess: string;
  attempt: number;
}): Promise<WordleGuessResult> {
  const body = await apiCall<{ data: WordleGuessResult }>(
    'POST',
    '/api/games/wordle/guess',
    { data: payload },
  );
  return body.data;
}

export async function recordGameSession(
  payload: RecordGameSessionPayload,
): Promise<RecordGameSessionResult> {
  const body = await apiCall<{ data: RecordGameSessionResult }>(
    'POST',
    '/api/games/sessions',
    { data: payload },
  );
  return body.data;
}

export async function getGamesStats(): Promise<GamesStatsResponse> {
  const body = await apiCall<{ data: GamesStatsResponse }>(
    'GET',
    '/api/games/stats',
  );
  return body.data;
}
