import type { WrappedReport } from '../../shared/report.ts';
import type { I18n } from '../i18n/index.tsx';
import type { StorySlide } from '../story/Story.tsx';

/** Minimal slides so the player is usable; the real ones replace this file. */
export function buildSlides(report: WrappedReport, i18n: I18n): StorySlide[] {
  const { t, plural } = i18n;
  return [
    {
      id: 'intro',
      title: t('slide.intro'),
      render: () => (
        <p className="slide-lead">
          {t('slide.intro.heading', { year: report.year })}
        </p>
      ),
    },
    {
      id: 'sessions',
      title: t('slide.sessions'),
      render: () => (
        <>
          <p className="slide-lead">
            {plural('slide.sessions.count', report.sessions)}
          </p>
          <p className="slide-note">
            {t('slide.sessions.days', { days: report.activeDays })}
          </p>
        </>
      ),
    },
  ];
}
