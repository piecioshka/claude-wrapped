// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { WrappedReport } from '../../shared/report.ts';
import { I18nProvider, LANG_STORAGE_KEY, useI18n } from '../i18n/index.tsx';
import { testReport } from '../test-report.ts';
import { APP } from '../../shared/app.ts';
import { cardModel, type CardModel } from './card-model.ts';

function model(
  overrides: Partial<WrappedReport> = {},
  showProjects = false,
): CardModel {
  const { result } = renderHook(() => useI18n(), { wrapper: I18nProvider });
  return cardModel(testReport(overrides), result.current, { showProjects });
}

function stats(overrides: Partial<WrappedReport> = {}): string[] {
  return model(overrides)
    .groups.flatMap((group) => group.stats)
    .map(({ value, label }) => `${value} ${label}`);
}

/** The dates of each group with the first words under them. */
function dated(overrides: Partial<WrappedReport> = {}, showProjects = false) {
  return model(overrides, showProjects).groups.map((group) => [
    group.dates,
    group.stats[0]?.label,
  ]);
}

const PROJECTS = ['acme-api', 'acme-web', 'octo-notes', 'infra'].map(
  (name, index) => ({ name, count: 118 - index }),
);

describe('cardModel', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('keeps every project name out until asked', () => {
    const text = JSON.stringify(model({ projects: PROJECTS }));
    PROJECTS.forEach(({ name }) => expect(text).not.toContain(name));
  });

  it('shows the top three projects when asked', () => {
    expect(model({ projects: PROJECTS }, true).projects).toEqual([
      'acme-api',
      'acme-web',
      'octo-notes',
    ]);
  });

  it('carries no path, user name or directory', () => {
    const projects = [
      '/Users/octocat/work/acme-api',
      'C:\\Users\\octocat\\acme-web\\',
      'work/acme-api',
      '/',
    ].map((name) => ({ name, count: 1 }));
    const card = model({ projects }, true);
    expect(card.projects).toEqual(['acme-api', 'acme-web']);
    expect(JSON.stringify(card)).not.toMatch(/octocat|Users|work/);
  });

  it('tells the year, the type, the numbers and how to make one', () => {
    const card = model();
    expect(card.title).toBe('My 2026 with Claude Code');
    expect(card.hero).toEqual({ text: 'Marathoner', mark: 'marathoner' });
    expect(stats()).toEqual([
      '864 sessions',
      '142 active days',
      '21 days in a row',
      '1350 books of text',
      'Opus 5.5 favorite model',
    ]);
    expect(card.command).toBe('npx github:piecioshka/claude-wrapped');
  });

  it('makes the year the hero when there is no type', () => {
    const card = model({ archetype: null });
    expect(card.title).toBe('My year with Claude Code');
    expect(card.hero).toEqual({ text: '2026', mark: null });
  });

  it('leaves out every number that is missing', () => {
    expect(
      stats({ sessions: 0, activeDays: 0, books: 0, longestStreak: null }),
    ).toEqual(['Opus 5.5 favorite model']);
    expect(stats({ models: [] }).join()).not.toContain('favorite');
    const streak = { days: 1, from: '2026-05-04', to: '2026-05-04' };
    expect(stats({ longestStreak: streak }).join()).not.toContain('in a row');
  });

  it('speaks Polish with the right plurals', () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, 'pl');
    expect(model().title).toBe('Mój rok 2026 z Claude Code');
    expect(stats({ books: 1 })).toContain('1 książka tekstu');
    expect(stats({ books: 3 })).toContain('3 książki tekstu');
    expect(stats({ books: 5 })).toContain('5 książek tekstu');
  });

  it('drops names that become equal after shortening', () => {
    const start = 'a-very-long-project-name-';
    const projects = [`${start}one`, `${start}two`, 'acme-web'].map((name) => ({
      name,
      count: 1,
    }));
    const names = model({ projects }, true).projects;
    expect(new Set(names).size).toBe(names.length);
    expect(names).toHaveLength(2);
  });

  it('never names a model that is not from Claude', () => {
    const models = [
      { name: 'acme-gateway', count: 9, isClaude: false },
      { name: 'Opus 5.5', count: 1, isClaude: true },
    ];
    const text = JSON.stringify(model({ models }));
    expect(text).not.toContain('acme-gateway');
    expect(text).not.toContain('favorite');
  });

  describe('dates', () => {
    const activity = { from: '2026-01-02', to: '2026-11-28', activeDays: 142 };
    const transcripts = { ...activity, from: '2026-10-01', activeDays: 40 };
    const coverage = { activity, hours: activity, transcripts };

    it('stand above the numbers they belong to', () => {
      expect(dated({ coverage })).toEqual([
        ['2026-01-02 - 2026-11-28', 'sessions'],
        ['2026-10-01 - 2026-11-28', 'books of text'],
      ]);
    });

    it('appear once when all numbers share them', () => {
      expect(
        dated({ coverage: { ...coverage, transcripts: activity } }),
      ).toEqual([['2026-01-02 - 2026-11-28', 'sessions']]);
    });

    it('stay away without a number, and come back with the projects', () => {
      const overrides = { coverage, books: 0, models: [] };
      expect(dated(overrides)).toHaveLength(1);
      expect(dated(overrides, true)).toEqual([
        ['2026-01-02 - 2026-11-28', 'sessions'],
        ['2026-10-01 - 2026-11-28', undefined],
      ]);
    });
  });

  it('keeps the app facts in one place', () => {
    expect(model().command).toBe(APP.command);
  });
});
