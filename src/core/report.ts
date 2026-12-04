import {
  REPORT_YEAR,
  type DateRange,
  type WrappedReport,
} from '../shared/report.ts';
import { pickArchetype } from './archetype.ts';
import { busiestDay, dateRange, longestStreak } from './days.ts';
import { localDay, localHour } from './local-time.ts';
import { modelName } from './model-name.ts';
import { resolveProject } from './projects.ts';
import { rank, summarizeProjects, summarizeTools } from './rankings.ts';
import type { StatsCache } from './stats-cache.ts';
import type { TranscriptData } from './transcripts.ts';

const WORDS_PER_TOKEN = 0.75;
const WORDS_PER_BOOK = 90000;
const SYNTHETIC_MODEL = '<synthetic>';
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

function transcriptActivity(data: TranscriptData): {
  sessions: Map<string, number>;
  days: Set<string>;
} {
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
function activityDays(stats: StatsCache | null, data: TranscriptData): Days {
  const transcript = transcriptActivity(data);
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

interface Usage {
  tokens: Map<string, number>;
  hours: number[];
  range: DateRange | null;
}

/** Lifetime stats count only when the whole history lies in the year. */
function lifetimeStats(stats: StatsCache | null): StatsCache | null {
  return stats !== null &&
    stats.firstSessionDate !== null &&
    inYear(stats.firstSessionDate)
    ? stats
    : null;
}

function usageFrom(
  stats: StatsCache | null,
  data: TranscriptData,
  days: Days,
): Usage {
  const { cutoff } = days;
  const lifetime = cutoff === null ? null : lifetimeStats(stats);
  const tokens = new Map<string, number>(lifetime?.outputTokensByModel);
  tokens.delete(SYNTHETIC_MODEL);
  const hours = lifetime === null ? emptyHours() : [...lifetime.hourCounts];
  const after = (timestamp: string) =>
    cutoff === null || lifetime === null || localDay(timestamp) > cutoff;
  for (const message of data.messages.filter((m) => after(m.timestamp))) {
    addAll(tokens, message.model, message.outputTokens);
  }
  for (const item of data.sessions.filter((s) => after(s.startedAt))) {
    const hour = localHour(item.startedAt);
    hours[hour] = (hours[hour] ?? 0) + 1;
  }
  const seen = [
    ...data.messages.map((m) => m.timestamp),
    ...data.sessions.map((s) => s.startedAt),
  ].map(localDay);
  const range = dateRange(lifetime === null ? seen : [...days.active]);
  return { tokens, hours, range };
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
  const days = activityDays(input.stats, data);
  const { perDay } = days;
  const activeDays = [...days.active];
  const transcriptDays = [
    ...data.sessions.map((item) => item.startedAt),
    ...data.messages.map((item) => item.timestamp),
    ...data.tools.map((item) => item.timestamp),
  ].map(localDay);
  if (activeDays.length === 0 && transcriptDays.length === 0) {
    return null;
  }
  const usage = usageFrom(input.stats, data, days);
  const projects = summarizeProjects(
    await projectSessions(data.sessions, input.resolveRoot ?? resolveProject),
  );
  const toolSummary = summarizeTools(data.tools);
  const streak = longestStreak(activeDays);
  const outputTokens = [...usage.tokens.values()].reduce((a, b) => a + b, 0);
  const models = new Map<string, number>();
  usage.tokens.forEach((value, id) => addAll(models, modelName(id), value));
  return {
    year: REPORT_YEAR,
    generatedAt: input.now.toISOString(),
    sessions: [...perDay.values()].reduce((a, b) => a + b, 0),
    activeDays: activeDays.length,
    longestStreak: streak,
    busiestDay: busiestDay(perDay),
    outputTokens,
    books: Math.round((outputTokens * WORDS_PER_TOKEN) / WORDS_PER_BOOK),
    models: rank(models, models.size),
    hours: usage.hours,
    projects: projects.projects,
    projectCount: projects.projectCount,
    tools: toolSummary.tools,
    skills: toolSummary.skills,
    agents: toolSummary.agents,
    archetype: pickArchetype({
      hours: usage.hours,
      agents: toolSummary.agents,
      transcriptSessions: data.sessions.length,
      longestStreakDays: streak?.days ?? 0,
      projectCount: projects.projectCount,
    }),
    coverage: {
      activity: dateRange(activeDays),
      usage: usage.range,
      transcripts: dateRange(transcriptDays),
    },
  };
}
