import { RefreshCw } from 'lucide-react';
import { localDateTime } from '../../core/local-time.ts';
import type { WrappedReport } from '../../shared/report.ts';
import { DatedText } from '../components/DatedText.tsx';
import { FitType } from '../components/FitType.tsx';
import { useI18n } from '../i18n/index.tsx';
import { useEntrance } from '../motion/useEntrance.ts';
import { useRefresh } from '../report/refresh-context.ts';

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
  const { refreshing, failed, refresh } = useRefresh();
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-line">{t('slide.intro.before')}</span>{' '}
        <Year year={report.year} />{' '}
        <span className="poster-line">{t('slide.intro.after')}</span>
      </h2>
      <div className="poster-foot intro-foot">
        <button
          type="button"
          className="poster-button"
          disabled={refreshing}
          aria-busy={refreshing}
          onClick={refresh}
        >
          <RefreshCw
            className={refreshing ? 'icon icon-spin' : 'icon'}
            size={18}
            aria-hidden="true"
          />
          {t(refreshing ? 'slide.intro.refreshing' : 'slide.intro.refresh')}
        </button>
        <p className="intro-read" role="status">
          <DatedText
            text={
              failed
                ? t('slide.intro.failed')
                : t('slide.intro.read', {
                    time: localDateTime(report.generatedAt),
                  })
            }
          />
        </p>
      </div>
    </div>
  );
}
