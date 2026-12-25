// Shared API types ported from orshuulagsha-ui/repository.
// Mirrors the Laravel backend response shapes consumed by the legacy Nuxt client.

export type TranslationLanguage = 'bur' | 'ru';
export type TranslationType = 'ru2bur' | 'bur2ru';
export type Locales = 'ru' | 'bur' | 'en';

export interface WordImage {
  id: number;
  filepath: string;
  ruword_id?: number;
  burword_id?: number;
  url: string;
}

export interface WordVoiceActing {
  id: number;
  filepath: string;
  ruword_id?: number;
  burword_id?: number;
  url: string;
}

export interface Translation {
  id: number;
  name: string;
}

export interface RuWord {
  id: number;
  name: string;
}

export interface WordPivot {
  bur_word_image_id: number | null;
  burword_id: number;
  pack_id: number;
}

export interface Word {
  id: number;
  slug: string | null;
  name: string;
  images: WordImage[];
  speechs: WordVoiceActing[];
  translations: Translation[];
  ru_words: RuWord[];
  pivot?: WordPivot;
}

// Alias used by some callers — Bur-language word entries reuse the same shape.
export type BurWord = Word;

export interface MetaResponse {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: MetaResponse;
}

export interface TrainingPackQuiz {
  answers: {
    data: Word[];
  };
  correctAnswer: Word;
  yourAnswer?: number;
}

// --- Auth ---

export interface TokenResponse {
  token_type: string;
  token: string;
  // Backend serialises as ISO date string.
  expires_at: string;
}

// --- User ---

export interface IRole {
  id: number;
  level: number;
  name: string;
  slug: string;
  description: string;
}

export interface IUser {
  id: number;
  email: string;
  name: string;
  roles: IRole[];
}

export interface Pack {
  id: number;
  slug: string;
  user_id: number;
  // Comes from MySQL tinyint (0/1).
  is_private: number;
  name: string;
  description: string;
  is_attached: boolean;
  burWords: Word[];
}

// Same shape as Word.pivot when the backend embeds bur words inside a pack.
export type PackWord = Word;

export interface PackInput {
  name: string;
  description: string;
  is_private: boolean;
}

export interface FoundWord {
  id: number;
  name: string;
}

// --- Translate ---

export interface TranslateBucketSubword {
  id: number;
  name: string;
  slug: string | null;
}

export interface LemmaMatch {
  surface: string;
  lemma: string;
  tags: string[];
  pos: string | null;
}

export interface TranslateBucketItem {
  id: number;
  slug: string | null;
  name: string;
  images: WordImage[];
  speechs: WordVoiceActing[];
  translations: Translation[];
  // Present only when the bucket entry is a Russian word (ru2bur direction):
  // backend serialises the linked Buryat words with their slugs so the UI can
  // open the dictionary page for the chosen translation directly.
  bur_words?: TranslateBucketSubword[];
  // Present on bur2ru dictionary hits resolved via morphological lemma fallback.
  lemma_match?: LemmaMatch;
}

export interface TranslateResponse {
  result: TranslateBucketItem[];
  include: TranslateBucketItem[];
  match: TranslateBucketItem[];
  fuzzy: TranslateBucketItem[];
}

// Legacy aliases retained for any historical consumers; new code should use
// `TranslateResponse` / `TranslateBucketItem` directly.
export interface TranslationApiPayload {
  result: Word[];
  include: Word[];
  fuzzy: Word[];
}

export interface TranslationResult {
  exactTranslations: Word[];
  occurrences: Word[];
  possibleTranslations: Word[];
}

// --- Quiz ---

export interface QuizQuestion {
  question: string;
  answers: string[];
  correctAnswer: number;
  yourAnswer?: number;
}

export interface QuizQuestionsResponse {
  questions: QuizQuestion[];
  count: number;
}

export interface ListenItem {
  token: string;
  audioUrl: string;
  options: string[];
}

export interface ListenSeriesMeta {
  available: boolean;
  eligible: number;
  min: number;
  count: number;
}

export interface ListenSeriesResponse {
  items: ListenItem[];
  meta: ListenSeriesMeta;
}

export interface ListenAnswerResult {
  correct: boolean;
  correctIndex: number;
  correctText: string;
  ru: string | null;
}

// --- Statistic ---

export interface TranslationsAmountResponse {
  count: number;
}

// --- Admin ---

export type TranslationLogMethod =
  | 'App\\Services\\BurToRuTranslateService'
  | 'App\\Services\\RuToBurTranslateService';

export interface TranslationLog {
  id: number;
  method: TranslationLogMethod;
  translation_source: string;
  results_count: number;
  created_at: string;
  updated_at: string;
  ignore: 0 | 1;
  location_name: string;
  user_agent: string;
}

export type TranslationSuggestionStatus = 'pending' | 'approved' | 'rejected';

export type WordRequestStatus = 'open' | 'answered' | 'added' | 'rejected';

export interface AdminWordRequest {
  id: number;
  query: string;
  direction: TranslationType;
  demand: number;
  status: WordRequestStatus;
}

export interface TranslationSuggestion {
  id: number;
  direction: TranslationType;
  word: string;
  translation: string;
  note: string | null;
  status: TranslationSuggestionStatus;
  created_at: string;
  word_request?: AdminWordRequest | null;
  example?: string | null;
  confirmations?: number;
  moderator_edited?: boolean;
  audio_uuid?: string | null;
  audio_url?: string | null;
}

export interface CreatedWord {
  id: number;
  slug: string;
  name: string;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
}

export interface TranslationLogParams {
  limit?: number;
  offset?: number;
  ignored?: '1' | null;
  status?: '1' | '0' | null;
  type?: TranslationType | null;
}

// --- Image ---

export interface UploadedImage {
  id: number;
  filepath: string;
  url: string;
  burword_id?: number;
  ruword_id?: number;
}

// --- Generic envelope used by most endpoints ---

export interface DataEnvelope<T> {
  data: T;
}

// --- AI Translate ---
// Контракт: POST /api/ai-translate, POST /api/ai-translate/{id}/feedback

export interface AiWordGloss {
  word: string;
  meanings: string[];
  burword_id?: number | null;
}

export interface AiExample {
  source: string;
  target: string | null;
  origin: 'corpus' | 'translation_memory';
}

export interface AiTranslateResponse {
  id: number;
  translation: string;
  word_gloss: AiWordGloss[];
  examples: AiExample[];
  google_candidate: string | null;
  notes: string;
  confidence: 'low' | 'medium' | 'high';
  degraded: boolean;
  remaining_today: number;
}

export type ExplainFrom = 'bur' | 'ru' | 'en';

export interface ExplainReading {
  analysis: string;
  lemma: string;
  tags: string[];
  labels: string[];
}

export interface ExplainWord {
  surface: string;
  known: boolean | null;
  check: boolean;
  readings: ExplainReading[];
  more: number;
  meanings: string[];
}

export interface ExplainResponse {
  from: ExplainFrom;
  phrase: string | null;
  words: ExplainWord[];
  morph_status: 'ok' | 'unavailable';
  explanation: string | null;
  explanation_meaning?: string | null;
  explanation_points?: string[];
  ai_status: 'ok' | 'limit' | 'unavailable';
  reliability?: 'ok' | 'low';
  omitted: number;
  ai: boolean;
  beta: boolean;
  source: string;
}

// --- MCP tokens ---

export interface McpToken {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export interface McpTokenCreated {
  id: number;
  name: string;
  created_at: string;
  token: string;
}

// --- Gamification ---

export interface GamificationMe {
  xp: number;
  level: number;
  streak: number;
  longest_streak: number;
  last_active_date: string | null;
  daily_goal_xp: number;
  xp_today: number;
  goal_met: boolean;
}

export interface LeaderboardRow {
  rank: number;
  user_id: number;
  name: string;
  xp: number;
  level: number;
}

export interface LeaderboardMe {
  rank: number;
  xp: number;
}

export interface LeaderboardResponse {
  rows: LeaderboardRow[];
  me: LeaderboardMe | null;
}

// --- Lessons ---

export interface LessonListItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  position: number;
  xp_reward: number;
  exercise_count: number;
  status: 'locked' | 'available' | 'completed';
  score: number | null;
  prerequisite_id: number | null;
}

export type ExerciseType = 'match' | 'type' | 'listen-pick' | 'image-pick';

export interface Exercise {
  id: number;
  type: ExerciseType;
  prompt: string;
  payload: Record<string, unknown>;
  position?: number;
}

export interface LessonDetail {
  id: number;
  slug: string;
  title: string;
  description?: string;
  position?: number;
  xp_reward?: number;
  prerequisite_id?: number | null;
  exercises: Exercise[];
}

export interface CheckAnswer {
  exercise_id: number;
  answer: unknown;
}

export interface CheckResult {
  exercise_id: number;
  correct: boolean;
}

export interface CheckResponse {
  results: CheckResult[];
  score: number;
  passed: boolean;
  xp_awarded: number;
  stats: GamificationMe;
}
