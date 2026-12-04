import { useI18n } from '../i18n/index.tsx';

interface FailureProps {
  message: string;
  busy: boolean;
  onRetry: () => void;
}

export function Failure({ message, busy, onRetry }: FailureProps) {
  const { t } = useI18n();
  return (
    <section className="screen" aria-labelledby="failure-title">
      <h2 id="failure-title" className="screen-title">
        {t('failure.title')}
      </h2>
      <p className="screen-note screen-message" role="alert">
        {message}
      </p>
      <button
        type="button"
        className="button"
        disabled={busy}
        aria-busy={busy}
        onClick={onRetry}
      >
        {t(busy ? 'failure.busy' : 'failure.action')}
      </button>
    </section>
  );
}
