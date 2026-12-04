import { REPORT_YEAR } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';

interface EmptyProps {
  directory: string;
  busy: boolean;
  onRetry: () => void;
}

export function Empty({ directory, busy, onRetry }: EmptyProps) {
  const { t } = useI18n();
  return (
    <section className="screen" aria-labelledby="empty-title">
      <h2 id="empty-title" className="screen-title">
        {t('empty.title')}
      </h2>
      <p className="screen-note">
        {t('empty.body', { year: REPORT_YEAR, directory })}
      </p>
      <button
        type="button"
        className="button"
        disabled={busy}
        aria-busy={busy}
        onClick={onRetry}
      >
        {t(busy ? 'empty.busy' : 'empty.action')}
      </button>
    </section>
  );
}
