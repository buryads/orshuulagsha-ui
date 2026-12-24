export interface AliasTeam {
  id: number;
  name: string;
  score: number;
}

export function createAliasTeams(count: number, prefix: string): AliasTeam[] {
  const safeCount = Math.max(2, Math.min(4, count));
  return Array.from({ length: safeCount }, (_, index) => ({
    id: index + 1,
    name: `${prefix} ${index + 1}`,
    score: 0,
  }));
}

export function resolveAliasWinners(teams: AliasTeam[]): AliasTeam[] {
  if (teams.length === 0) return [];
  const maxScore = Math.max(...teams.map((t) => t.score));
  return teams.filter((t) => t.score === maxScore);
}

export function calculateBombPartyPoints(basePoints: number, streak: number): number {
  const bonus = Math.min(10, Math.max(0, streak - 1) * 2);
  return Math.max(0, basePoints) + bonus;
}

export function todayDailyPuzzleKey(date: Date = new Date()): string {
  return `daily:${date.toISOString().slice(0, 10)}`;
}

export const BURYAT_QUICK_KEYS = ['ө', 'ү', 'һ'] as const;
