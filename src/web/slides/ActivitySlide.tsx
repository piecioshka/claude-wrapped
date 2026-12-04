import type { WrappedReport } from '../../shared/report.ts';
import { BigNumber } from '../components/BigNumber.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { useI18n } from '../i18n/index.tsx';

export function ActivitySlide({ report }: { report: WrappedReport }) {
  const { plural } = useI18n();
  const { sessions, activeDays } = report;
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-row">
          <BigNumber value={sessions} />{' '}
          <span className="poster-line">
            {plural('slide.activity.sessions', sessions)}
          </span>
        </span>{' '}
        <span className="poster-row">
          <BigNumber value={activeDays} />{' '}
          <span className="poster-line">
            {plural('slide.activity.days', activeDays)}
          </span>
        </span>
      </h2>
      {activeDays > 0 && sessions > activeDays && (
        <p className="poster-note">
          {plural('slide.activity.note', Math.round(sessions / activeDays))}
        </p>
      )}
      <Coverage range={report.coverage.activity} />
    </div>
  );
}
