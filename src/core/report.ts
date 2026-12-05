import {
  REPORT_YEAR,
  WORDS_PER_BOOK,
  WORDS_PER_TOKEN,
  type WrappedReport,
} from '../shared/report.ts';
import { pickArchetype } from './archetype.ts';
import { busiestDay, dateRange, longestStreak } from './days.ts';
import { localDay, localHour } from './local-time.ts';
import { resolveProject } from './projects.ts';
import {
  summarizeModels,
  summarizeProjects,
  summarizeTools,
} from './rankings.ts';
import type { StatsCache } from './stats-cache.ts';
import type { TranscriptData } from './transcripts.ts';

const PREFIX = `${REPORT_YEAR}-`;

export interface ReportInput {
  stats: StatsCache | null;
  transcripts: TranscriptData;
  now: Date;
  /** Project root lookup; defaults to the real file system resolver. */
  resolveRoot?: (cwd: string) => Promise<string | null>;
}

function inYear(timestamp: string): boolean {
  return localDay(timestamp).startsWith(PREFIX);
}

function yearOnly(data: TranscriptData): TranscriptData {
  return {
    sessions: data.sessions.filter((item) => inYear(item.startedAt)),
    messages: data.messages.filter((item) => inYear(item.timestamp)),
    tools: data.tools.filter((item) => inYear(item.timestamp)),
  };
}

function statsDays(stats: StatsCache | null): string[] {
  return [...(stats?.dailySessions.keys() ?? [])]
    .filter((day) => day.startsWith(PREFIX))
    .sort();
}

interface Days {
  /** Sessions per local day (only days with sessions). */
  perDay: Map<string, number>;
  /** Days with any activity, new sessions or not. */
  active: Set<string>;
  cutoff: string | null;
}

interface TranscriptActivity {
  sessions: Map<string, number>;
  days: Set<string>;
}

function transcriptActivity(data: TranscriptData): TranscriptActivity {
  const sessions = new Map<string, number>();
  for (const item of data.sessions) {
    addAll(sessions, localDay(item.startedAt), 1);
  }
  const stamps = [
    ...data.sessions.map((item) => item.startedAt),
    ...data.messages.map((item) => item.timestamp),
    ...data.tools.map((item) => item.timestamp),
  ];
  return { sessions, days: new Set(stamps.map(localDay)) };
}

function fromStats(
  stats: StatsCache | null,
  statDays: string[],
): { perDay: Map<string, number>; active: Set<string> } {
  const perDay = new Map<string, number>();
  const active = new Set<string>();
  for (const day of statDays) {
    const sessions = stats?.dailySessions.get(day) ?? 0;
    perDay.set(day, sessions);
    if (sessions > 0 || (stats?.dailyMessages.get(day) ?? 0) > 0) {
      active.add(day);
    }
  }
  return { perDay, active };
}

/**
 * Days up to the cutoff come from stats; the cutoff day is partial in stats,
 * so it takes the larger session count; later days come from transcripts.
 */
function activityDays(
  stats: StatsCache | null,
  transcript: TranscriptActivity,
): Days {
  const statDays = statsDays(stats);
  const cutoff = statDays[statDays.length - 1] ?? null;
  const { perDay, active } = fromStats(stats, statDays);
  const included = (day: string) => cutoff === null || day >= cutoff;
  [...transcript.days].filter(included).forEach((day) => active.add(day));
  for (const [day, count] of transcript.sessions) {
    if (included(day)) {
      perDay.set(day, Math.max(count, perDay.get(day) ?? 0));
    }
  }
  return { perDay, active, cutoff };
}

function addAll(target: Map<string, number>, key: string, value: number) {
  target.set(key, (target.get(key) ?? 0) + value);
}

/** Lifetime stats count only when the whole history lies in the year. */
function lifetimeStats(stats: StatsCache | null): StatsCache | null {
  return stats !== null &&
    stats.firstSessionDate !== null &&
    inYear(stats.firstSessionDate) &&
    stats.dailySessions.size > 0 &&
    [...stats.dailySessions.keys()].every((day) => day.startsWith(PREFIX))
    ? stats
    : null;
}

/** Lifetime hours with the sessions after them, else transcripts alone. */
function sessionHours(
  lifetime: StatsCache | null,
  sessions: TranscriptData['sessions'],
  cutoff: string | null,
): number[] {
  const hours = lifetime === null ? emptyHours() : [...lifetime.hourCounts];
  const counted = lifetime === null ? '' : (cutoff ?? '');
  for (const { startedAt } of sessions) {
    if (localDay(startedAt) > counted) {
      const hour = localHour(startedAt);
      hours[hour] = (hours[hour] ?? 0) + 1;
    }
  }
  return hours;
}

function emptyHours(): number[] {
  return Array.from({ length: 24 }, () => 0);
}

async function projectSessions(
  sessions: TranscriptData['sessions'],
  resolveRoot: (cwd: string) => Promise<string | null>,
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const item of sessions) {
    const root = item.cwd === null ? null : await resolveRoot(item.cwd);
    if (root !== null) {
      addAll(counts, root, 1);
    }
  }
  return counts;
}

/** Builds the yearly report; null when there is no activity in the year. */
export async function buildReport(
  input: ReportInput,
): Promise<WrappedReport | null> {
  const data = yearOnly(input.transcripts);
  const recorded = transcriptActivity(data);
  const { perDay, active, cutoff } = activityDays(input.stats, recorded);
  if (active.size === 0 && recorded.days.size === 0) {
    return null;
  }
  const lifetime = lifetimeStats(input.stats);
  const hours = sessionHours(lifetime, data.sessions, cutoff);
  const projects = summarizeProjects(
    await projectSessions(data.sessions, input.resolveRoot ?? resolveProject),
  );
  const toolSummary = summarizeTools(data.tools);
  const streak = longestStreak([...active]);
  // Stats repeat a message for each of its lines, so tokens never come from there.
  const outputTokens = data.messages.reduce((a, b) => a + b.outputTokens, 0);
  const activity = dateRange([...active]);
  const transcripts = dateRange([...recorded.days]);
  return {
    year: REPORT_YEAR,
    generatedAt: input.now.toISOString(),
    sessions: [...perDay.values()].reduce((a, b) => a + b, 0),
    activeDays: active.size,
    longestStreak: streak,
    busiestDay: busiestDay(perDay),
    outputTokens,
    books: Math.round((outputTokens * WORDS_PER_TOKEN) / WORDS_PER_BOOK),
    models: summarizeModels(data.messages),
    hours,
    ...projects,
    ...toolSummary,
    archetype: pickArchetype({
      hours,
      agents: toolSummary.agents,
      transcriptSessions: data.sessions.length,
      longestStreakDays: streak?.days ?? 0,
      projectCount: projects.projectCount,
    }),
    coverage: {
      activity,
      hours: lifetime === null ? transcripts : activity,
      transcripts,
    },
  };
}
