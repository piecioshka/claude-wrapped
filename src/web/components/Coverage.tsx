import { formatRange } from '../../core/days.ts';
import type { DateRange } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';

/** The dates a slide counts, so a short history never looks like a full year. */
export function Coverage({ range }: { range: DateRange | null }) {
  const { t } = useI18n();
  if (range === null) {
    return null;
  }
  return (
    <p className="poster-foot">
      {t('slide.coverage')} <span className="nowrap">{formatRange(range)}</span>
    </p>
  );
}
