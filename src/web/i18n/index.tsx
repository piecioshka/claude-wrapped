import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type Messages } from './en.ts';
import { pl } from './pl.ts';

export type Lang = 'en' | 'pl';
export type MessageKey = keyof Messages;
type Values = Record<string, string | number>;

/** A key whose `.one`/`.few`/`.many`/`.other` forms exist. */
export type PluralKey = {
  [K in MessageKey]: K extends `${infer Base}.other` ? Base : never;
}[MessageKey];

export const LANG_STORAGE_KEY = 'claude-wrapped:lang';

const CATALOGS: Record<Lang, Record<string, string>> = { en, pl };
const NUMBER_LOCALES: Record<Lang, string> = { en: 'en-US', pl: 'pl-PL' };

export interface I18n {
  t: (key: MessageKey, values?: Values) => string;
  lang: Lang;
  setLang: (lang: Lang) => void;
  formatNumber: (value: number) => string;
  /** A part of a whole (0..1); a tiny part is still at least 1%. */
  formatShare: (value: number) => string;
  plural: (key: PluralKey, count: number, values?: Values) => string;
}

function fill(template: string, values: Values = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    String(values[name] ?? match),
  );
}

/** English unless the user saved Polish; the browser language is never read. */
function savedLang(): Lang {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'pl' ? 'pl' : 'en';
  } catch {
    return 'en';
  }
}

function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Private mode: the choice just lasts until the page is closed.
  }
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(savedLang);

  const setLang = useCallback((next: Lang) => {
    saveLang(next);
    document.documentElement.lang = next;
    setLangState(next);
  }, []);

  const value = useMemo<I18n>(() => {
    const catalog = CATALOGS[lang];
    const numbers = new Intl.NumberFormat(NUMBER_LOCALES[lang], {
      useGrouping: 'min2',
    });
    const rules = new Intl.PluralRules(lang);
    const t = (key: MessageKey, values?: Values) =>
      fill(catalog[key] ?? key, values);
    return {
      t,
      lang,
      setLang,
      formatNumber: (number) => numbers.format(number),
      formatShare: (part) =>
        `${part > 0 ? Math.max(1, Math.round(part * 100)) : 0}%`,
      plural: (key, count, values) => {
        const template =
          catalog[`${key}.${rules.select(count)}`] ?? catalog[`${key}.other`];
        return fill(template ?? key, {
          count: numbers.format(count),
          ...values,
        });
      },
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error('useI18n needs an I18nProvider');
  }
  return value;
}
