import type { WrappedReport } from '../../shared/report.ts';
import type { I18n, MessageKey } from '../i18n/index.tsx';
import { ShareSlide } from '../share/ShareSlide.tsx';
import type { StorySlide } from '../story/Story.tsx';
import { ActivitySlide } from './ActivitySlide.tsx';
import { ArchetypeSlide } from './ArchetypeSlide.tsx';
import { HoursSlide } from './HoursSlide.tsx';
import { IntroSlide } from './IntroSlide.tsx';
import { ModelSlide } from './ModelSlide.tsx';
import { ProjectsSlide } from './ProjectsSlide.tsx';
import { StreakSlide } from './StreakSlide.tsx';
import { TokensSlide } from './TokensSlide.tsx';
import { ToolsSlide } from './ToolsSlide.tsx';

export type Slide = StorySlide;

export interface SlideOptions {
  /** Hidden names leave out the slide that ranks the projects, and the card's line. */
  showProjects: boolean;
}

interface PosterProps extends SlideOptions {
  report: WrappedReport;
}

interface Entry {
  id: string;
  title: MessageKey;
  hasData: (report: WrappedReport, options: SlideOptions) => boolean;
  Poster: (props: PosterProps) => React.ReactNode;
}

const ENTRIES: Entry[] = [
  {
    id: 'intro',
    title: 'slide.intro.title',
    hasData: () => true,
    Poster: IntroSlide,
  },
  {
    id: 'activity',
    title: 'slide.activity.title',
    hasData: (report) => report.sessions > 0,
    Poster: ActivitySlide,
  },
  {
    id: 'tokens',
    title: 'slide.tokens.title',
    hasData: (report) => report.outputTokens > 0,
    Poster: TokensSlide,
  },
  {
    id: 'model',
    title: 'slide.model.title',
    hasData: (report) => report.models.length > 0,
    Poster: ModelSlide,
  },
  {
    id: 'projects',
    title: 'slide.projects.title',
    hasData: (report, { showProjects }) =>
      showProjects && report.projects.length > 0,
    Poster: ProjectsSlide,
  },
  {
    id: 'tools',
    title: 'slide.tools.title',
    hasData: ({ tools, skills }) => tools.length + skills.length > 0,
    Poster: ToolsSlide,
  },
  {
    id: 'hours',
    title: 'slide.hours.title',
    hasData: (report) => report.hours.some((count) => count > 0),
    Poster: HoursSlide,
  },
  {
    id: 'streak',
    title: 'slide.streak.title',
    hasData: (report) => report.longestStreak !== null,
    Poster: StreakSlide,
  },
  {
    id: 'archetype',
    title: 'slide.archetype.title',
    hasData: (report) => report.archetype !== null,
    Poster: ArchetypeSlide,
  },
  {
    id: 'share',
    title: 'share.slide',
    hasData: () => true,
    Poster: ShareSlide,
  },
];

/** The story in order; a slide without data is left out. */
export function buildSlides(
  report: WrappedReport,
  i18n: I18n,
  options: SlideOptions,
): Slide[] {
  return ENTRIES.filter((entry) => entry.hasData(report, options)).map(
    ({ id, title, Poster }) => ({
      id,
      title: i18n.t(title),
      render: () => <Poster report={report} {...options} />,
    }),
  );
}
