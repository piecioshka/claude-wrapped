import { formatRange } from '../../core/days.ts';
import { APP } from '../../shared/app.ts';
import type {
  ArchetypeId,
  DateRange,
  WrappedReport,
} from '../../shared/report.ts';
import type { I18n } from '../i18n/index.tsx';

const TOP_PROJECTS = 3;
const LONGEST_NAME = 22;

export interface CardStat {
  value: string;
  label: string;
}

/** Numbers counted from the same days. */
export interface CardGroup {
  dates: string | null;
  stats: CardStat[];
}

/** Everything the card says; nothing else from the report gets on it. */
export interface CardModel {
  year: string;
  title: string;
  /** The programmer type with its drawing, or the year when there is no type. */
  hero: { text: string; mark: ArchetypeId | null };
  groups: CardGroup[];
  projectsLabel: string;
  /** Counted from the days of the last group. */
  projects: string[];
  invitation: string;
  command: string;
}

function shorten(name: string, longest: number): string {
  return name.length > longest ? `${name.slice(0, longest - 1)}…` : name;
}

/** A label can be a whole path; only its last segment is fit for strangers. */
function projectNames({ projects }: WrappedReport): string[] {
  const names = projects.map(
    ({ name }) => name.split(/[\\/]/).filter(Boolean).at(-1) ?? '',
  );
  // Two long names can start alike, so duplicates go after shortening.
  const short = names
    .filter(Boolean)
    .map((name) => shorten(name, LONGEST_NAME));
  return [...new Set(short)].slice(0, TOP_PROJECTS);
}

function countStat(
  key:
    | 'slide.activity.sessions'
    | 'slide.activity.days'
    | 'slide.streak.days'
    | 'share.books',
  count: number,
  i18n: I18n,
): CardStat[] {
  return count > 0
    ? [{ value: i18n.formatNumber(count), label: i18n.plural(key, count) }]
    : [];
}

function activityStats(report: WrappedReport, i18n: I18n): CardStat[] {
  const streak = report.longestStreak?.days ?? 0;
  return [
    ...countStat('slide.activity.sessions', report.sessions, i18n),
    ...countStat('slide.activity.days', report.activeDays, i18n),
    // One day is not a streak.
    ...countStat('slide.streak.days', streak > 1 ? streak : 0, i18n),
  ];
}

function transcriptStats(report: WrappedReport, i18n: I18n): CardStat[] {
  // The name of any other model can be private.
  const favorite = report.models.slice(0, 1).filter((model) => model.isClaude);
  return [
    ...countStat('share.books', report.books, i18n),
    ...favorite.map(({ name }) => ({
      value: name,
      label: i18n.t('share.model'),
    })),
  ];
}

function datesOf(range: DateRange | null): string | null {
  return range === null ? null : formatRange(range);
}

/** One group when all numbers share their dates, else one for each source. */
function cardGroups(
  report: WrappedReport,
  i18n: I18n,
  hasProjects: boolean,
): CardGroup[] {
  const { activity, transcripts } = report.coverage;
  const first = {
    dates: datesOf(activity),
    stats: activityStats(report, i18n),
  };
  const last = {
    dates: datesOf(transcripts),
    stats: transcriptStats(report, i18n),
  };
  if (first.dates === last.dates) {
    return [{ ...first, stats: [...first.stats, ...last.stats] }];
  }
  return [
    ...(first.stats.length > 0 ? [first] : []),
    ...(last.stats.length > 0 || hasProjects ? [last] : []),
  ];
}

export function cardModel(
  report: WrappedReport,
  i18n: I18n,
  { showProjects }: { showProjects: boolean },
): CardModel {
  const { archetype: mark, year } = report;
  const projects = showProjects ? projectNames(report) : [];
  return {
    year: String(year),
    title: i18n.t(mark ? 'share.title' : 'share.titleWithoutYear', { year }),
    hero: {
      text: mark ? i18n.t(`archetype.${mark}.name`) : String(year),
      mark,
    },
    groups: cardGroups(report, i18n, projects.length > 0),
    projectsLabel: i18n.t('share.projects'),
    projects,
    invitation: i18n.t('share.invitation'),
    command: APP.command,
  };
}
