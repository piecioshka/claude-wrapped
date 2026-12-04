import { APP } from '../../shared/app.ts';
import type { ArchetypeId, WrappedReport } from '../../shared/report.ts';
import type { I18n } from '../i18n/index.tsx';

const TOP_PROJECTS = 3;
const LONGEST_NAME = 22;
const LONGEST_MODEL = 24;

export interface CardStat {
  value: string;
  label: string;
}

/** Everything the card says; nothing else from the report gets on it. */
export interface CardModel {
  year: string;
  title: string;
  /** The programmer type with its drawing, or the year when there is no type. */
  hero: { text: string; mark: ArchetypeId | null };
  stats: CardStat[];
  projectsLabel: string;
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

function cardStats(report: WrappedReport, i18n: I18n): CardStat[] {
  const { sessions, activeDays, books, longestStreak, models } = report;
  const streak = longestStreak?.days ?? 0;
  const counted = (
    [
      ['slide.activity.sessions', sessions],
      ['slide.activity.days', activeDays],
      ['share.books', books],
      // One day is not a streak.
      ['slide.streak.days', streak > 1 ? streak : 0],
    ] as const
  ).filter(([, count]) => count > 0);
  const favorite = models.slice(0, 1).map(({ name }) => ({
    value: shorten(name, LONGEST_MODEL),
    label: i18n.t('share.model'),
  }));
  return [
    ...counted.map(([key, count]) => ({
      value: i18n.formatNumber(count),
      label: i18n.plural(key, count),
    })),
    ...favorite,
  ];
}

export function cardModel(
  report: WrappedReport,
  i18n: I18n,
  { showProjects }: { showProjects: boolean },
): CardModel {
  const { archetype: mark, year } = report;
  return {
    year: String(year),
    title: i18n.t(mark ? 'share.title' : 'share.titleWithoutYear', { year }),
    hero: {
      text: mark ? i18n.t(`archetype.${mark}.name`) : String(year),
      mark,
    },
    stats: cardStats(report, i18n),
    projectsLabel: i18n.t('share.projects'),
    projects: showProjects ? projectNames(report) : [],
    invitation: i18n.t('share.invitation'),
    command: APP.command,
  };
}
