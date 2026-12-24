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
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `daily:${year}-${month}-${day}`;
}

export const BURYAT_QUICK_KEYS = ['ө', 'ү', 'һ'] as const;
