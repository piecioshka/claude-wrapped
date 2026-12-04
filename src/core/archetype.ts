import type { ArchetypeId } from '../shared/report.ts';

export interface ArchetypeInput {
  hours: number[];
  agents: number;
  transcriptSessions: number;
  longestStreakDays: number;
  projectCount: number;
}

export const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4];
export const MORNING_HOURS = [5, 6, 7, 8];

/** Part (0..1) of all sessions that started in the selected hours. */
export function hourShare(hours: number[], selected: number[]): number {
  const total = hours.reduce((sum, value) => sum + value, 0);
  const part = selected.reduce((sum, hour) => sum + (hours[hour] ?? 0), 0);
  return total === 0 ? 0 : part / total;
}

function hasSessions(input: ArchetypeInput): boolean {
  return (
    input.transcriptSessions > 0 ||
    input.longestStreakDays > 0 ||
    input.projectCount > 0 ||
    input.hours.some((value) => value > 0)
  );
}

/** The type whose value exceeds its threshold the most; null without sessions. */
export function pickArchetype(input: ArchetypeInput): ArchetypeId | null {
  if (!hasSessions(input)) {
    return null;
  }
  const scores: [ArchetypeId, number][] = [
    ['night-owl', hourShare(input.hours, NIGHT_HOURS) / 0.2],
    ['early-bird', hourShare(input.hours, MORNING_HOURS) / 0.2],
    [
      'conductor',
      input.transcriptSessions === 0
        ? 0
        : input.agents / input.transcriptSessions / 1,
    ],
    ['marathoner', input.longestStreakDays / 14],
    ['explorer', input.projectCount / 40],
  ];
  let best = scores[0];
  for (const score of scores) {
    if (best === undefined || score[1] > best[1]) {
      best = score;
    }
  }
  return best?.[0] ?? null;
}
