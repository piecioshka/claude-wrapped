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

/** Sessions per local day: stats up to the cutoff, transcripts after it. */
function sessionsPerDay(
  stats: StatsCache | null,
  sessions: TranscriptData['sessions'],
): { perDay: Map<string, number>; cutoff: string | null } {
  const perDay = new Map<string, number>();
  const days = statsDays(stats);
  const cutoff = days[days.length - 1] ?? null;
  for (const day of days) {
    perDay.set(day, stats?.dailySessions.get(day) ?? 0);
  }
  for (const item of sessions) {
    const day = localDay(item.startedAt);
    if (cutoff === null || day > cutoff) {
      addAll(perDay, day, 1);
    }
  }
  return { perDay, cutoff };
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
  cutoff: string | null,
): Usage {
  const lifetime = lifetimeStats(stats);
  const tokens = new Map<string, number>(lifetime?.outputTokensByModel);
  const hours = lifetime === null ? emptyHours() : [...lifetime.hourCounts];
  const after = (timestamp: string) =>
    lifetime === null || cutoff === null || localDay(timestamp) > cutoff;
  for (const message of data.messages.filter((m) => after(m.timestamp))) {
    addAll(tokens, message.model, message.outputTokens);
  }
  for (const item of data.sessions.filter((s) => after(s.startedAt))) {
    const hour = localHour(item.startedAt);
    hours[hour] = (hours[hour] ?? 0) + 1;
  }
  const days = [
    ...data.messages.map((m) => m.timestamp),
    ...data.sessions.map((s) => s.startedAt),
  ].map(localDay);
  const first = lifetime?.firstSessionDate;
  const from = first === null || first === undefined ? [] : [localDay(first)];
  return { tokens, hours, range: dateRange([...from, ...days]) };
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
  const { perDay, cutoff } = sessionsPerDay(input.stats, data.sessions);
  const activeDays = [...perDay].filter(([, n]) => n > 0).map(([day]) => day);
  const transcriptDays = [
    ...data.sessions.map((item) => item.startedAt),
    ...data.messages.map((item) => item.timestamp),
    ...data.tools.map((item) => item.timestamp),
  ].map(localDay);
  if (activeDays.length === 0 && transcriptDays.length === 0) {
    return null;
  }
  const usage = usageFrom(input.stats, data, cutoff);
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
