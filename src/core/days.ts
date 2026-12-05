import type { DateRange } from '../shared/report.ts';

const DAY_MS = 86_400_000;

function dayNumber(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Math.round(Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1) / DAY_MS);
}

/** Longest run of consecutive calendar days; ties go to the earlier run. */
export function longestStreak(
  days: string[],
): { days: number; from: string; to: string } | null {
  const sorted = [...new Set(days)].sort();
  let best: { days: number; from: string; to: string } | null = null;
  let start = 0;
  sorted.forEach((day, index) => {
    const previous = sorted[index - 1];
    if (previous === undefined || dayNumber(day) - dayNumber(previous) !== 1) {
      start = index;
    }
    const length = index - start + 1;
    if (best === null || length > best.days) {
      best = { days: length, from: sorted[start] ?? day, to: day };
    }
  });
  return best;
}

/** Day with the most sessions; ties go to the earlier day. */
export function busiestDay(
  counts: Map<string, number>,
): { date: string; sessions: number } | null {
  let best: { date: string; sessions: number } | null = null;
  for (const [date, sessions] of [...counts].sort()) {
    if (sessions > 0 && (best === null || sessions > best.sessions)) {
      best = { date, sessions };
    }
  }
  return best;
}

export function formatRange({ from, to }: DateRange): string {
  return `${from} - ${to}`;
}

/** First day, last day and number of distinct days; null for no days. */
export function dateRange(days: string[]): DateRange | null {
  const sorted = [...new Set(days)].sort();
  const from = sorted[0];
  const to = sorted[sorted.length - 1];
  return from === undefined || to === undefined
    ? null
    : { from, to, activeDays: sorted.length };
}
