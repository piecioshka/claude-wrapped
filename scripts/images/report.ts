import type { WrappedReport } from '../../src/shared/report.ts';

/** An invented busy year. Every image in docs/ is made from it. */
export const REPORT: WrappedReport = {
  year: 2026,
  generatedAt: '2026-12-04T09:12:00.000Z',
  sessions: 864,
  activeDays: 142,
  longestStreak: { days: 21, from: '2026-05-04', to: '2026-05-24' },
  busiestDay: { date: '2026-07-14', sessions: 37 },
  outputTokens: 162_004_210,
  books: 1350,
  models: [
    { name: 'Opus 5.5', count: 118_000_000, isClaude: true },
    { name: 'Sonnet 5', count: 30_004_210, isClaude: true },
    { name: 'Haiku 4.5', count: 14_000_000, isClaude: true },
  ],
  // Adds up to the 864 sessions above.
  hours: [
    6, 3, 1, 0, 0, 2, 8, 24, 56, 71, 84, 68, 55, 72, 80, 74, 66, 52, 40, 36, 30,
    18, 11, 7,
  ],
  projects: [
    { name: 'acme-api', count: 118 },
    { name: 'acme-web', count: 64 },
    { name: 'octo-notes', count: 47 },
    { name: 'design-system', count: 29 },
    { name: 'infra', count: 18 },
  ],
  projectCount: 36,
  tools: [
    { name: 'Bash', count: 38_420 },
    { name: 'Read', count: 7215 },
    { name: 'Edit', count: 4680 },
    { name: 'Write', count: 3105 },
    { name: 'Agent', count: 1890 },
  ],
  skills: [
    { name: 'code-review', count: 214 },
    { name: 'tdd', count: 163 },
    { name: 'frontend-design', count: 96 },
    { name: 'research', count: 71 },
    { name: 'release-notes', count: 32 },
  ],
  agents: 1480,
  archetype: 'conductor',
  coverage: {
    activity: { from: '2026-01-05', to: '2026-12-04', activeDays: 142 },
    hours: { from: '2026-01-05', to: '2026-12-04', activeDays: 142 },
    transcripts: { from: '2026-09-07', to: '2026-12-04', activeDays: 41 },
  },
};
