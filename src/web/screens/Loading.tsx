import { useI18n } from '../i18n/index.tsx';

/** Shown only while there is no report to show yet. */
export function Loading({ progress }: { progress: number }) {
  const { t, formatNumber } = useI18n();
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <section className="screen" aria-labelledby="loading-title">
      <h2 id="loading-title" className="screen-title">
        {t('loading.title')}
      </h2>
      <progress
        className="screen-progress"
        aria-label={t('loading.progress')}
        max={100}
        value={percent}
      />
      <p className="screen-note">{formatNumber(percent)}%</p>
      <p className="screen-note">{t('loading.hint')}</p>
    </section>
  );
}
