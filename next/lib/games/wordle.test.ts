import { describe, expect, it } from 'vitest';
import {
  BURYAT_KEYBOARD_ROWS,
  buildShareText,
  mergeKeyStatuses,
  normalizeBuryatKey,
} from './wordle';

describe('wordle helpers', () => {
  it('includes Buryat letters Ө, Ү, Һ and Ё in keyboard layout', () => {
    const allKeys = BURYAT_KEYBOARD_ROWS.flat();
    expect(allKeys).toContain('Ө');
    expect(allKeys).toContain('Ү');
    expect(allKeys).toContain('Һ');
    expect(allKeys).toContain('Ё');
  });

  it('normalizes Russian and Buryat Cyrillic physical keys and rejects Latin', () => {
    expect(normalizeBuryatKey('а')).toBe('А');
    expect(normalizeBuryatKey('ү')).toBe('Ү');
    expect(normalizeBuryatKey('ө')).toBe('Ө');
    expect(normalizeBuryatKey('һ')).toBe('Һ');
    expect(normalizeBuryatKey('ё')).toBe('Ё');
    expect(normalizeBuryatKey('a')).toBeNull();
    expect(normalizeBuryatKey('Enter')).toBeNull();
  });

  it('merges keyboard statuses keeping highest priority (correct > present > absent)', () => {
    const statuses = mergeKeyStatuses([
      {
        guess: 'агаар',
        tiles: ['absent', 'present', 'correct', 'absent', 'present'],
      },
      {
        guess: 'абаха',
        tiles: ['present', 'absent', 'absent', 'absent', 'absent'],
      },
    ]);

    expect(statuses['А']).toBe('correct');
    expect(statuses['Г']).toBe('present');
    expect(statuses['Р']).toBe('present');
    expect(statuses['Б']).toBe('absent');
  });

  it('formats shareable emoji grid text', () => {
    const text = buildShareText(
      'daily:2026-12-24',
      [
        {
          guess: 'агаар',
          tiles: ['correct', 'present', 'absent', 'absent', 'correct'],
        },
        {
          guess: 'абаар',
          tiles: ['correct', 'correct', 'correct', 'correct', 'correct'],
        },
      ],
      true,
      6,
    );

    expect(text).toContain('Buryads Wordle (2026-12-24) 2/6');
    expect(text).toContain('🟩🟨⬜⬜🟩');
    expect(text).toContain('🟩🟩🟩🟩🟩');
    expect(text).toContain('https://bur.mn/ru/games/wordle');

    const burText = buildShareText(
      'daily:2026-12-24',
      [{ guess: 'абаар', tiles: ['correct', 'correct', 'correct', 'correct', 'correct'] }],
      true,
      6,
      'bur',
    );
    expect(burText).toContain('https://bur.mn/bur/games/wordle');
  });
});
