import type { WrappedReport } from '../../shared/report.ts';
import { FitType } from '../components/FitType.tsx';
import { useI18n } from '../i18n/index.tsx';
import { useEntrance } from '../motion/useEntrance.ts';

/** The year; on a tall sheet it breaks in the middle, 20 over 26. */
function Year({ year }: { year: number }) {
  const digits = String(year);
  return (
    <FitType
      parts={[digits.slice(0, 2), digits.slice(2)]}
      joint=""
      progress={useEntrance()}
    />
  );
}

export function IntroSlide({ report }: { report: WrappedReport }) {
  const { t } = useI18n();
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-line">{t('slide.intro.before')}</span>{' '}
        <Year year={report.year} />{' '}
        <span className="poster-line">{t('slide.intro.after')}</span>
      </h2>
      <div className="poster-foot" aria-hidden="true" />
    </div>
  );
}
