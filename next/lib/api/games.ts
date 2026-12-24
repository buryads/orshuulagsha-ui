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

export interface AliasWordCard {
  word: string;
  hint: string;
  slug: string | null;
}

export interface AliasDeckData {
  game: 'alias';
  lang: 'bur' | 'ru';
  count: number;
  words: AliasWordCard[];
}

export interface BombPartyPromptData {
  game: 'bombparty';
  syllable: string;
  round: number;
  timer_sec: number;
  min_length: number;
}

export type BombPartyRejectReason =
  | 'invalid_word'
  | 'missing_syllable'
  | 'already_used'
  | 'word_not_found';

export interface BombPartyCheckResult {
  valid: boolean;
  reason: BombPartyRejectReason | null;
  word: string;
  syllable: string;
  points: number;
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

export async function getAliasWords(params?: {
  count?: number;
  lang?: 'bur' | 'ru';
}): Promise<AliasDeckData> {
  const search = new URLSearchParams();
  if (params?.count) search.set('count', String(params.count));
  if (params?.lang) search.set('lang', params.lang);
  const qs = search.toString();
  const body = await apiCall<{ data: AliasDeckData }>(
    'GET',
    `/api/games/alias/words${qs ? `?${qs}` : ''}`,
  );
  return body.data;
}

export async function getBombPartyPrompt(params?: {
  round?: number;
  exclude?: string[];
}): Promise<BombPartyPromptData> {
  const search = new URLSearchParams();
  if (params?.round) search.set('round', String(params.round));
  if (params?.exclude && params.exclude.length > 0) {
    search.set('exclude', params.exclude.join(','));
  }
  const qs = search.toString();
  const body = await apiCall<{ data: BombPartyPromptData }>(
    'GET',
    `/api/games/bombparty/prompt${qs ? `?${qs}` : ''}`,
  );
  return body.data;
}

export async function checkBombPartyWord(payload: {
  syllable: string;
  word: string;
  used_words?: string[];
}): Promise<BombPartyCheckResult> {
  const body = await apiCall<{ data: BombPartyCheckResult }>(
    'POST',
    '/api/games/bombparty/check',
    { data: payload },
  );
  return body.data;
}
