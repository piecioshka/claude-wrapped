import { Moon, Sun } from 'lucide-react';
import { APP } from '../../shared/app.ts';
import { useI18n } from '../i18n/index.tsx';
import { useTheme } from '../theme/useTheme.ts';
import { GithubIcon } from './GithubIcon.tsx';
import { RefreshButton, type RefreshControl } from './RefreshButton.tsx';

/** `refresh` is given only while a report is on screen. */
export function Topbar({ refresh }: { refresh?: RefreshControl | null }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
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
        {refresh ? <RefreshButton {...refresh} /> : null}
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
          href={APP.repositoryUrl}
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
