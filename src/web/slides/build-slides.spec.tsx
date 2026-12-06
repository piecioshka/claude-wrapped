import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArchetypeId, WrappedReport } from '../../shared/report.ts';
import {
  I18nProvider,
  LANG_STORAGE_KEY,
  useI18n,
  type I18n,
} from '../i18n/index.tsx';
import { testReport } from '../test-report.ts';
import { buildSlides } from './build-slides.tsx';

function i18n(): I18n {
  return renderHook(() => useI18n(), { wrapper: I18nProvider }).result.current;
}

function ids(report: WrappedReport, showProjects = true): string[] {
  return buildSlides(report, i18n(), { showProjects }).map((slide) => slide.id);
}

function show(id: string, report: WrappedReport): string {
  cleanup();
  const slide = buildSlides(report, i18n(), { showProjects: true }).find(
    (item) => item.id === id,
  );
  if (!slide) {
    throw new Error(`no slide ${id}`);
  }
  const { container } = render(<I18nProvider>{slide.render()}</I18nProvider>);
  // Read it like a screen reader: the printed copy of big type is decoration.
  container.querySelectorAll('[aria-hidden]').forEach((node) => node.remove());
  return (container.textContent ?? '').replace(/\s+/g, ' ');
}

const ALL = [
  'intro',
  'activity',
  'tokens',
  'model',
  'projects',
  'tools',
  'hours',
  'streak',
  'archetype',
  'share',
];

describe('buildSlides', () => {
  beforeEach(() => {
    // Reduced motion: numbers show their final value at once.
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('gives the ten slides in order for a full report', () => {
    expect(ids(testReport())).toEqual(ALL);
  });

  it('leaves out the project ranking while project names are hidden', () => {
    expect(ids(testReport(), false)).toEqual(
      ALL.filter((id) => id !== 'projects'),
    );
  });

  it.each<[string, Partial<WrappedReport>]>([
    ['activity', { sessions: 0 }],
    ['tokens', { outputTokens: 0, books: 0 }],
    ['model', { models: [] }],
    ['projects', { projects: [] }],
    ['tools', { tools: [], skills: [] }],
    ['hours', { hours: Array.from({ length: 24 }, () => 0) }],
    ['streak', { longestStreak: null }],
    ['archetype', { archetype: null }],
  ])('leaves out only %s when it has no data', (id, overrides) => {
    expect(ids(testReport(overrides))).toEqual(
      ALL.filter((item) => item !== id),
    );
  });

  it.each(ALL)('has exactly one h2 on %s', (id) => {
    show(id, testReport());
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
  });

  it.each([
    ['activity', '2026-01-02 - 2026-11-28'],
    ['tokens', '2026-10-01 - 2026-11-30'],
    ['model', '2026-10-01 - 2026-11-30'],
    ['projects', '2026-10-01 - 2026-11-30'],
    ['tools', '2026-10-01 - 2026-11-30'],
    ['hours', '2026-01-03 - 2026-11-29'],
    ['streak', '2026-01-02 - 2026-11-28'],
    ['archetype', '2026-01-02 - 2026-11-28'],
  ])('states the dates that %s counts', (id, range) => {
    expect(show(id, testReport())).toContain(range);
  });

  it('shows when the data was read and a Refresh button on the intro', () => {
    expect(show('intro', testReport())).toContain('2026-12-01 09:05');
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
  });

  it('renders tools without skills', () => {
    const text = show('tools', testReport({ skills: [] }));
    expect(text).toContain('Bash');
    expect(text).not.toContain('Skills');
    expect(show('tools', testReport())).toContain('Skills');
  });

  it('renders skills without tools', () => {
    const text = show('tools', testReport({ tools: [] }));
    expect(text).toContain('brainstorming');
    expect(text).not.toContain('Tools');
  });

  it('counts sessions per active day, also without active days', () => {
    expect(show('activity', testReport())).toContain(
      'about 6 sessions per active day',
    );
    expect(show('activity', testReport({ activeDays: 0 }))).not.toContain(
      'That makes',
    );
  });

  it('counts tokens, not zero books, before the first book is full', () => {
    const text = show('tokens', testReport({ outputTokens: 40_000, books: 0 }));
    expect(text).toContain('40,000 tokens');
    expect(text).toContain('33% of your first book');
    expect(text).not.toMatch(/\b0 books/);
  });

  it.each<[ArchetypeId, string]>([
    ['night-owl', '4% of your sessions'],
    ['early-bird', '15% of your sessions'],
    ['conductor', '1480 agents'],
    ['marathoner', '21 days in a row'],
    ['explorer', '36 projects'],
  ])('backs %s with the number that earned it', (archetype, evidence) => {
    const counts: Record<number, number> = { 6: 15, 12: 81, 23: 4 };
    const hours = Array.from({ length: 24 }, (_, hour) => counts[hour] ?? 0);
    expect(show('archetype', testReport({ archetype, hours }))).toContain(
      evidence,
    );
  });

  it('uses the right Polish plurals', () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, 'pl');
    const texts = [1, 2, 5, 22].map((sessions) =>
      show('activity', testReport({ sessions })),
    );
    expect(texts[0]).toMatch(/\b1 sesja /);
    expect(texts[1]).toMatch(/\b2 sesje /);
    expect(texts[2]).toMatch(/\b5 sesji /);
    expect(texts[3]).toMatch(/\b22 sesje /);
    expect(show('activity', testReport())).toContain(
      '6 sesji na aktywny dzień',
    );
    const spines = [5000, 12_500].map((books) =>
      show('tokens', testReport({ books })),
    );
    expect(spines[0]).toContain('Jeden grzbiet to 2 książki.');
    expect(spines[1]).toContain('Jeden grzbiet to 5 książek.');
  });
});
