export const REPORT_YEAR = 2026;
export const WORDS_PER_BOOK = 90_000;
export const WORDS_PER_TOKEN = 0.75;
/** Raise whenever WrappedReport or the counting rules change; it invalidates cached reports. */
export const REPORT_FORMAT = 2;
export interface RankedItem {
  name: string;
  count: number;
}
export interface RankedModel extends RankedItem {
  /** False for other models, whose names can be private. */
  isClaude: boolean;
}
export interface DateRange {
  from: string; // YYYY-MM-DD, local
  to: string;
  activeDays: number;
}
export type ArchetypeId =
  'night-owl' | 'early-bird' | 'conductor' | 'marathoner' | 'explorer';
export interface WrappedReport {
  year: number;
  generatedAt: string; // ISO timestamp
  sessions: number;
  activeDays: number;
  longestStreak: { days: number; from: string; to: string } | null;
  busiestDay: { date: string; sessions: number } | null;
  outputTokens: number;
  books: number;
  models: RankedModel[]; // by output tokens, descending, display names
  hours: number[]; // 24 entries, sessions started per local hour
  projects: RankedItem[]; // top 5 by sessions
  projectCount: number;
  tools: RankedItem[]; // top 5
  skills: RankedItem[]; // top 5
  agents: number;
  archetype: ArchetypeId | null;
  coverage: {
    activity: DateRange | null; // sessions, days, streak
    hours: DateRange | null;
    transcripts: DateRange | null; // tokens, models, projects, tools, skills, agents
  };
}
export type ReportState =
  | { status: 'scanning'; progress: number } // 0..1
  | { status: 'ready'; report: WrappedReport }
  | { status: 'empty'; directory: string }
  | { status: 'error'; message: string };
