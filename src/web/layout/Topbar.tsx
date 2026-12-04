import { Moon, RefreshCw, Sun } from 'lucide-react';
import { useI18n } from '../i18n/index.tsx';
import { useTheme } from '../theme/useTheme.ts';
import { GithubIcon } from './GithubIcon.tsx';

export const REPOSITORY_URL = 'https://github.com/piecioshka/claude-wrapped';

interface TopbarProps {
  /** Hidden until the first report state is known. */
  canRefresh: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

export function Topbar({ canRefresh, refreshing, onRefresh }: TopbarProps) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const refreshLabel = t(refreshing ? 'topbar.refreshing' : 'topbar.refresh');
  const themeLabel = t(
    theme === 'dark' ? 'topbar.themeToLight' : 'topbar.themeToDark',
  );

  return (
    <header className="topbar">
      <img
        className="topbar-icon"
        src="/icon.svg"
        alt=""
        width="28"
        height="28"
      />
      <h1 className="topbar-title">{t('app.name')}</h1>
      <div className="topbar-actions">
        {canRefresh && (
          <button
            type="button"
            className="icon-button"
            aria-label={refreshLabel}
            title={refreshLabel}
            aria-busy={refreshing}
            disabled={refreshing}
            onClick={onRefresh}
          >
            <RefreshCw
              className={refreshing ? 'icon icon-spin' : 'icon'}
              size={20}
              aria-hidden="true"
            />
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          aria-label={t('topbar.language')}
          title={t('topbar.language')}
          onClick={() => setLang(lang === 'en' ? 'pl' : 'en')}
        >
          <span className="flag" aria-hidden="true">
            {lang === 'en' ? '🇬🇧' : '🇵🇱'}
          </span>
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? (
            <Sun className="icon" size={20} aria-hidden="true" />
          ) : (
            <Moon className="icon" size={20} aria-hidden="true" />
          )}
        </button>
        <a
          className="icon-button"
          href={REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('topbar.github')}
          title={t('topbar.github')}
        >
          <GithubIcon />
        </a>
      </div>
    </header>
  );
}
