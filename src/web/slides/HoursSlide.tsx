import type { WrappedReport } from '../../shared/report.ts';
import { BigNumber } from '../components/BigNumber.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { HoursChart } from '../components/HoursChart.tsx';
import { useI18n } from '../i18n/index.tsx';

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function HoursSlide({ report }: { report: WrappedReport }) {
  const { t, plural } = useI18n();
  const { hours } = report;
  const top = Math.max(...hours);
  const peak = hours.indexOf(top);
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-line">{t('slide.hours.before')}</span>{' '}
        <BigNumber value={peak} format={formatHour} anchor="top" />
      </h2>
      <p className="poster-note">{plural('slide.hours.note', top)}</p>
      <HoursChart hours={hours} peak={peak} label={t('slide.hours.chart')} />
      <Coverage range={report.coverage.hours} />
    </div>
  );
}
