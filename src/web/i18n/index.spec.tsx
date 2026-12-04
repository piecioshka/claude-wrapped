import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider, LANG_STORAGE_KEY, useI18n } from './index.tsx';

function wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider>{children}</I18nProvider>;
}

describe('useI18n', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('is English by default, whatever the browser language is', () => {
    Object.defineProperty(navigator, 'language', {
      configurable: true,
      value: 'pl-PL',
    });
    const { result } = renderHook(() => useI18n(), { wrapper });
    expect(result.current.lang).toBe('en');
    expect(result.current.t('story.next')).toBe('Next');
  });

  it('reads Polish only from the saved choice', () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, 'pl');
    const { result } = renderHook(() => useI18n(), { wrapper });
    expect(result.current.t('story.next')).toBe('Dalej');
  });

  it('saves the language when it is switched', () => {
    const { result } = renderHook(() => useI18n(), { wrapper });
    act(() => result.current.setLang('pl'));
    expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe('pl');
    expect(document.documentElement.lang).toBe('pl');
  });

  it('fills placeholders and formats numbers', () => {
    const { result } = renderHook(() => useI18n(), { wrapper });
    expect(result.current.t('story.progress', { current: 2, total: 5 })).toBe(
      'Slide 2 of 5',
    );
    expect(result.current.formatNumber(1234567)).toBe('1,234,567');
  });

  it('picks the Polish plural form', () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, 'pl');
    const { result } = renderHook(() => useI18n(), { wrapper });
    const forms = [1, 3, 5, 22].map((count) =>
      result.current.plural('slide.sessions.count', count),
    );
    expect(forms).toEqual(['1 sesja', '3 sesje', '5 sesji', '22 sesje']);
  });
});
