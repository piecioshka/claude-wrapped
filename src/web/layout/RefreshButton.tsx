import { RefreshCw, RefreshCwOff } from 'lucide-react';
import { localDateTime } from '../../core/local-time.ts';
import { useI18n } from '../i18n/index.tsx';

export interface RefreshControl {
  /** When the shown report was built (ISO). */
  readAt: string;
  refreshing: boolean;
  /** The last refresh failed, so the story shows older data. */
  failed: boolean;
  refresh: () => void;
}

/** Reads the Claude Code folder again instead of waiting for the cache to expire. */
export function RefreshButton({
  readAt,
  refreshing,
  failed,
  refresh,
}: RefreshControl) {
  const { t } = useI18n();
  const time = localDateTime(readAt);
  const label = refreshing
    ? t('topbar.refreshing')
    : t(failed ? 'topbar.refreshFailed' : 'topbar.refresh', { time });
  const Icon = failed && !refreshing ? RefreshCwOff : RefreshCw;
  return (
    <>
      <button
        type="button"
        className={failed ? 'refresh-button refresh-failed' : 'refresh-button'}
        aria-label={label}
        title={label}
        disabled={refreshing}
        aria-busy={refreshing}
        onClick={refresh}
      >
        <Icon
          className={refreshing ? 'icon icon-spin' : 'icon'}
          size={20}
          aria-hidden="true"
        />
        <span className="refresh-label" aria-hidden="true">
          {t(refreshing ? 'topbar.refreshing' : 'topbar.refreshLabel')}
        </span>
      </button>
      <span className="visually-hidden" role="status">
        {failed && !refreshing ? label : ''}
      </span>
    </>
  );
}
