import type { TileState } from '@/lib/api/games';
import { getSiteUrl } from '@/lib/site-url';

export interface WordleRow {
  guess: string;
  tiles: TileState[];
}

export const BURYAT_KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['Й', 'Ө', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Ү', 'Щ', 'З', 'Х', 'Ъ'],
  ['Һ', 'Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
  ['ENTER', 'Ё', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', 'DELETE'],
];

const BURYAT_LETTER_RE = /^[А-ЯЁҮӨҺ]$/u;

export function normalizeBuryatKey(raw: string): string | null {
  if (raw.length !== 1) return null;
  const upper = raw.toLocaleUpperCase('ru-RU');
  return BURYAT_LETTER_RE.test(upper) ? upper : null;
}

const STATE_PRIORITY: Record<TileState, number> = {
  absent: 1,
  present: 2,
  correct: 3,
};

export function mergeKeyStatuses(
  rows: readonly WordleRow[],
): Record<string, TileState> {
  const map: Record<string, TileState> = {};

  for (const row of rows) {
    const chars = Array.from(row.guess.toLocaleUpperCase('ru-RU'));
    chars.forEach((ch, idx) => {
      const next = row.tiles[idx];
      if (!next) return;
      const prev = map[ch];
      if (!prev || STATE_PRIORITY[next] > STATE_PRIORITY[prev]) {
        map[ch] = next;
      }
    });
  }

  return map;
}

const TILE_EMOJI: Record<TileState, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬜',
};

export function buildShareText(
  puzzleKey: string,
  rows: readonly WordleRow[],
  won: boolean,
  maxAttempts: number,
  locale: string = 'ru',
): string {
  const label = puzzleKey.startsWith('daily:')
    ? puzzleKey.replace('daily:', '')
    : 'Practice';
  const score = won ? `${rows.length}/${maxAttempts}` : `X/${maxAttempts}`;
  const grid = rows
    .map((r) => r.tiles.map((t) => TILE_EMOJI[t]).join(''))
    .join('\n');
  const safeLocale = locale === 'bur' || locale === 'en' ? locale : 'ru';
  const shareUrl = `${getSiteUrl()}/${safeLocale}/games/wordle`;

  return `Buryads Wordle (${label}) ${score}\n\n${grid}\n\n${shareUrl}`;
}
