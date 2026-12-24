import { describe, expect, it } from 'vitest';
import {
  calculateBombPartyPoints,
  createAliasTeams,
  resolveAliasWinners,
  todayDailyPuzzleKey,
} from './phase2';

describe('phase2 game helpers', () => {
  it('creates 2 to 4 alias teams clamped to bounds', () => {
    expect(createAliasTeams(1, 'Team')).toHaveLength(2);
    expect(createAliasTeams(3, 'Команда').map((t) => t.name)).toEqual([
      'Команда 1',
      'Команда 2',
      'Команда 3',
    ]);
    expect(createAliasTeams(9, 'Team')).toHaveLength(4);
  });

  it('resolves single winner or ties correctly', () => {
    const solo = resolveAliasWinners([
      { id: 1, name: 'A', score: 8 },
      { id: 2, name: 'B', score: 12 },
    ]);
    expect(solo.map((t) => t.name)).toEqual(['B']);

    const tie = resolveAliasWinners([
      { id: 1, name: 'A', score: 10 },
      { id: 2, name: 'B', score: 10 },
      { id: 3, name: 'C', score: 5 },
    ]);
    expect(tie.map((t) => t.name)).toEqual(['A', 'B']);
  });

  it('computes bombparty streak bonus with cap', () => {
    expect(calculateBombPartyPoints(12, 1)).toBe(12);
    expect(calculateBombPartyPoints(12, 3)).toBe(16);
    expect(calculateBombPartyPoints(12, 20)).toBe(22);
  });

  it('formats daily puzzle key as UTC daily:YYYY-MM-DD', () => {
    const key = todayDailyPuzzleKey(new Date('2026-12-24T01:30:00+08:00'));
    expect(key).toBe('daily:2026-12-23');
  });
});
