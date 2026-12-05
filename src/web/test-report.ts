import type { WrappedReport } from '../shared/report.ts';

/** A complete invented report; tests override the fields they care about. */
export function testReport(
  overrides: Partial<WrappedReport> = {},
): WrappedReport {
  return {
    year: 2026,
    generatedAt: '2026-12-01T09:05:00',
    sessions: 864,
    activeDays: 142,
    longestStreak: { days: 21, from: '2026-05-04', to: '2026-05-24' },
    busiestDay: { date: '2026-07-14', sessions: 37 },
    outputTokens: 162_004_210,
    books: 1350,
    models: [
      { name: 'Opus 5.5', count: 118_000_000, isClaude: true },
      { name: 'Sonnet 5', count: 44_004_210, isClaude: true },
    ],
    hours: [
      6, 3, 1, 0, 0, 2, 8, 24, 56, 71, 84, 68, 55, 72, 80, 74, 66, 52, 40, 36,
      30, 18, 11, 7,
    ],
    projects: [
      { name: 'acme-api', count: 118 },
      { name: 'acme-web', count: 64 },
    ],
    projectCount: 36,
    tools: [
      { name: 'Bash', count: 38_420 },
      { name: 'Read', count: 7215 },
    ],
    skills: [{ name: 'brainstorming', count: 120 }],
    agents: 1480,
    archetype: 'marathoner',
    coverage: {
      activity: { from: '2026-01-02', to: '2026-11-28', activeDays: 142 },
      hours: { from: '2026-01-03', to: '2026-11-29', activeDays: 141 },
      transcripts: { from: '2026-10-01', to: '2026-11-30', activeDays: 40 },
    },
    ...overrides,
  };
}
