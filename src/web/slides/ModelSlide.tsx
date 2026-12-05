import type { WrappedReport } from '../../shared/report.ts';
import { BigName } from '../components/BigName.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { useI18n } from '../i18n/index.tsx';

export function ModelSlide({ report }: { report: WrappedReport }) {
  const { t, formatShare } = useI18n();
  const { models } = report;
  const total = models.reduce((sum, model) => sum + model.count, 0);
  const [favorite, ...others] = models.map(({ name, count }) => ({
    name,
    share: total === 0 ? 0 : count / total,
  }));
  if (!favorite) {
    return null;
  }
  return (
    <div className="poster">
      <svg className="model-block print" aria-hidden="true">
        <rect width={`${favorite.share * 100}%`} height="100%" />
      </svg>
      <h2 className="poster-title">
        <span className="poster-line">{t('slide.model.before')}</span>{' '}
        <BigName text={favorite.name} />
      </h2>
      <p className="poster-note">
        {others.length > 0
          ? t('slide.model.share', { share: formatShare(favorite.share) })
          : t('slide.model.all')}
      </p>
      {others.length > 0 && (
        <ul className="model-others">
          {others.slice(0, 3).map(({ name, share }) => (
            <li key={name}>{`${name}: ${formatShare(share)}`}</li>
          ))}
        </ul>
      )}
      <Coverage range={report.coverage.transcripts} />
    </div>
  );
}
