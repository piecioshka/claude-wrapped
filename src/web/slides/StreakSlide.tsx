import type { WrappedReport } from '../../shared/report.ts';
import { BigNumber } from '../components/BigNumber.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { DatedText } from '../components/DatedText.tsx';
import { Tally } from '../components/Tally.tsx';
import { useI18n } from '../i18n/index.tsx';

export function StreakSlide({ report }: { report: WrappedReport }) {
  const { t, plural } = useI18n();
  const { longestStreak: streak, busiestDay } = report;
  if (!streak) {
    return null;
  }
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-row">
          <BigNumber value={streak.days} />{' '}
          <span className="poster-line">
            {plural('slide.streak.days', streak.days)}
          </span>
        </span>
      </h2>
      <Tally count={streak.days} />
      <p className="poster-note">
        {streak.days > 1 && (
          <DatedText
            text={`${t('slide.streak.range', { from: streak.from, to: streak.to })} `}
          />
        )}
        {busiestDay && (
          <DatedText
            text={plural('slide.streak.busiest', busiestDay.sessions, {
              date: busiestDay.date,
            })}
          />
        )}
      </p>
      <Coverage range={report.coverage.activity} />
    </div>
  );
}
