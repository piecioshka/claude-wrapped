import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { WrappedReport } from '../shared/report.ts';
import {
  cacheDirectoryFor,
  readCachedReport,
  writeCachedReport,
  type CacheKey,
} from './report-cache.ts';

const KEY: CacheKey = {
  directory: '/home/acme/.claude',
  version: '0.1.0',
  timeZone: 'Europe/Warsaw',
};

const REPORT: WrappedReport = {
  year: 2026,
  generatedAt: '2026-03-01T10:00:00.000Z',
  sessions: 1,
  activeDays: 1,
  longestStreak: null,
  busiestDay: null,
  outputTokens: 10,
  books: 0,
  models: [],
  hours: Array.from({ length: 24 }, () => 0),
  projects: [],
  projectCount: 0,
  tools: [],
  skills: [],
  agents: 0,
  archetype: null,
  coverage: { activity: null, usage: null, transcripts: null },
};

describe('report cache', () => {
  let directory = '';

  beforeEach(() => {
    mkdirSync(join(process.cwd(), 'tmp'), { recursive: true });
    directory = mkdtempSync(join(process.cwd(), 'tmp', 'cache-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('round-trips a report for the same key', () => {
    writeCachedReport(directory, KEY, REPORT);
    expect(readCachedReport(directory, KEY)).toEqual(REPORT);
  });

  it('writes the file with mode 0600', () => {
    writeCachedReport(directory, KEY, REPORT);
    const mode = statSync(join(directory, 'report.json')).mode % 0o1000;
    expect(mode).toBe(0o600);
  });

  it('creates a missing cache directory', () => {
    const nested = join(directory, 'a', 'b');
    writeCachedReport(nested, KEY, REPORT);
    expect(readCachedReport(nested, KEY)).toEqual(REPORT);
  });

  it.each([
    ['directory', { ...KEY, directory: '/other' }],
    ['version', { ...KEY, version: '0.2.0' }],
    ['time zone', { ...KEY, timeZone: 'America/New_York' }],
  ])('ignores a report cached for another %s', (_name, other) => {
    writeCachedReport(directory, KEY, REPORT);
    expect(readCachedReport(directory, other)).toBeNull();
  });

  it('ignores a file with another format number', () => {
    writeCachedReport(directory, KEY, REPORT);
    const file = join(directory, 'report.json');
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...parsed, format: -1 }));
    expect(readCachedReport(directory, KEY)).toBeNull();
  });

  it('ignores a report of another year or with wrong hours', () => {
    writeCachedReport(directory, KEY, { ...REPORT, year: 2025 });
    expect(readCachedReport(directory, KEY)).toBeNull();
    writeCachedReport(directory, KEY, { ...REPORT, hours: [1] });
    expect(readCachedReport(directory, KEY)).toBeNull();
  });

  it('removes the temporary file when the rename fails', () => {
    mkdirSync(join(directory, 'report.json'));
    expect(() => writeCachedReport(directory, KEY, REPORT)).toThrow();
    expect(readdirSync(directory)).toEqual(['report.json']);
  });

  it('returns null for a missing or corrupted file', () => {
    expect(readCachedReport(directory, KEY)).toBeNull();
    writeFileSync(join(directory, 'report.json'), '{not json');
    expect(readCachedReport(directory, KEY)).toBeNull();
    writeFileSync(join(directory, 'report.json'), '{"report":{}}');
    expect(readCachedReport(directory, KEY)).toBeNull();
  });

  it('prefers XDG_CACHE_HOME and falls back to ~/.cache', () => {
    expect(cacheDirectoryFor({ XDG_CACHE_HOME: '/x' }, '/home/acme')).toBe(
      join('/x', 'claude-wrapped'),
    );
    expect(cacheDirectoryFor({}, '/home/acme')).toBe(
      join('/home/acme', '.cache', 'claude-wrapped'),
    );
  });
});
