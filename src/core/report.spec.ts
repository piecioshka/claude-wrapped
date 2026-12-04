import { describe, expect, it } from 'vitest';
import type { StatsCache } from './stats-cache.ts';
import type { TranscriptData } from './transcripts.ts';
import { buildReport } from './report.ts';

const NOW = new Date(2026, 11, 4, 12);

function at(month: number, day: number, hour = 12, year = 2026): string {
  return new Date(year, month - 1, day, hour).toISOString();
}

function date(month: number, day: number, year = 2026): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function stats(overrides: Partial<StatsCache> = {}): StatsCache {
  return {
    firstSessionDate: at(1, 1),
    dailySessions: new Map(),
    dailyMessages: new Map(),
    outputTokensByModel: new Map(),
    hourCounts: Array.from({ length: 24 }, () => 0),
    ...overrides,
  };
}

function transcripts(overrides: Partial<TranscriptData> = {}): TranscriptData {
  return { sessions: [], messages: [], tools: [], ...overrides };
}

function session(id: string, startedAt: string, cwd: string | null = null) {
  return { id, startedAt, cwd };
}

function tool(name: string, skill: string | null = null, month = 3) {
  return { timestamp: at(month, 3), name, skill };
}

describe('buildReport', () => {
  it('returns null without activity in the report year', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([[date(5, 1, 2025), 3]]),
      }),
      transcripts: transcripts({
        sessions: [session('a', at(2, 1, 12, 2027))],
      }),
      now: NOW,
    });
    expect(report).toBeNull();
  });

  it('takes days up to the cutoff from stats and later days from transcripts', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([
          [date(1, 5), 2],
          [date(1, 10), 3],
        ]),
      }),
      transcripts: transcripts({
        sessions: [
          session('dup', at(1, 5)),
          session('dup2', at(1, 10, 20)),
          session('late', at(1, 12)),
          session('late2', at(1, 12, 15)),
        ],
      }),
      now: NOW,
    });
    expect(report?.sessions).toBe(7);
    expect(report?.activeDays).toBe(3);
    expect(report?.busiestDay).toEqual({ date: date(1, 10), sessions: 3 });
    expect(report?.coverage.activity).toEqual({
      from: date(1, 5),
      to: date(1, 12),
      activeDays: 3,
    });
  });

  it('builds everything from transcripts without stats', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [
          session('a', at(3, 1, 9)),
          session('b', at(3, 1, 23)),
          session('c', at(3, 2, 9)),
        ],
        messages: [
          {
            timestamp: at(3, 1),
            model: 'claude-opus-4-5-20251101',
            outputTokens: 900,
          },
        ],
      }),
      now: NOW,
    });
    expect(report?.sessions).toBe(3);
    expect(report?.activeDays).toBe(2);
    expect(report?.outputTokens).toBe(900);
    expect(report?.models).toEqual([{ name: 'Opus 4.5', count: 900 }]);
    expect(report?.hours[9]).toBe(2);
    expect(report?.hours[23]).toBe(1);
    expect(report?.coverage.usage).toEqual({
      from: date(3, 1),
      to: date(3, 2),
      activeDays: 2,
    });
    expect(report?.generatedAt).toBe(NOW.toISOString());
    expect(report?.year).toBe(2026);
  });

  it('adds lifetime totals to later transcripts when the history starts in 2026', async () => {
    const hourCounts = Array.from({ length: 24 }, () => 0);
    hourCounts[10] = 4;
    const report = await buildReport({
      stats: stats({
        firstSessionDate: at(2, 1),
        dailySessions: new Map([[date(2, 10), 4]]),
        outputTokensByModel: new Map([['claude-opus-5', 1000]]),
        hourCounts,
      }),
      transcripts: transcripts({
        sessions: [session('a', at(2, 9, 10)), session('b', at(2, 11, 10))],
        messages: [
          { timestamp: at(2, 9), model: 'claude-opus-5', outputTokens: 500 },
          { timestamp: at(2, 11), model: 'claude-opus-5', outputTokens: 200 },
          { timestamp: at(2, 12), model: 'claude-fable-5-2', outputTokens: 50 },
        ],
      }),
      now: NOW,
    });
    expect(report?.outputTokens).toBe(1250);
    expect(report?.models).toEqual([
      { name: 'Opus 5', count: 1200 },
      { name: 'Fable 5.2', count: 50 },
    ]);
    expect(report?.hours[10]).toBe(5);
    expect(report?.coverage.usage).toEqual(report?.coverage.activity);
    expect(report?.coverage.usage?.from).toBe(date(2, 10));
    expect(report?.coverage.usage?.to).toBe(date(2, 12));
  });

  it('uses transcripts alone when the history started before 2026', async () => {
    const report = await buildReport({
      stats: stats({
        firstSessionDate: at(6, 1, 12, 2025),
        dailySessions: new Map([[date(2, 10), 4]]),
        outputTokensByModel: new Map([['claude-opus-5', 99999]]),
      }),
      transcripts: transcripts({
        sessions: [session('a', at(2, 11, 10))],
        messages: [
          { timestamp: at(2, 9), model: 'claude-opus-5', outputTokens: 500 },
          { timestamp: at(2, 11), model: 'claude-opus-5', outputTokens: 200 },
        ],
      }),
      now: NOW,
    });
    expect(report?.outputTokens).toBe(700);
    expect(report?.coverage.usage).toEqual({
      from: date(2, 9),
      to: date(2, 11),
      activeDays: 2,
    });
  });

  it('ignores 2025 and 2027 entries everywhere', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [
          session('a', at(3, 1)),
          session('old', at(12, 31, 12, 2025), '/x/old'),
          session('new', at(1, 1, 12, 2027), '/x/new'),
        ],
        messages: [
          { timestamp: at(12, 31, 12, 2025), model: 'm', outputTokens: 5 },
          { timestamp: at(1, 1, 12, 2027), model: 'm', outputTokens: 5 },
        ],
        tools: [
          { timestamp: at(12, 31, 12, 2025), name: 'Bash', skill: null },
          { timestamp: at(1, 1, 12, 2027), name: 'Agent', skill: null },
        ],
      }),
      now: NOW,
    });
    expect(report?.sessions).toBe(1);
    expect(report?.outputTokens).toBe(0);
    expect(report?.tools).toEqual([]);
    expect(report?.agents).toBe(0);
    expect(report?.projectCount).toBe(0);
  });

  it('counts the longest streak across a daylight saving change and a month end', async () => {
    const days = [
      [3, 6],
      [3, 7],
      [3, 8],
      [3, 9],
      [3, 30],
      [3, 31],
      [4, 1],
      [4, 2],
    ];
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map(days.map(([m, d]) => [date(m ?? 1, d ?? 1), 1])),
      }),
      transcripts: transcripts(),
      now: NOW,
    });
    expect(report?.longestStreak).toEqual({
      days: 4,
      from: date(3, 6),
      to: date(3, 9),
    });
  });

  it('spans a month end and prefers the earlier of tied streaks', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([
          [date(1, 30), 1],
          [date(1, 31), 1],
          [date(2, 1), 1],
          [date(5, 1), 1],
          [date(5, 2), 1],
          [date(5, 3), 1],
        ]),
      }),
      transcripts: transcripts(),
      now: NOW,
    });
    expect(report?.longestStreak).toEqual({
      days: 3,
      from: date(1, 30),
      to: date(2, 1),
    });
  });

  it('converts output tokens to books', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [session('a', at(3, 1))],
        messages: [{ timestamp: at(3, 1), model: 'm', outputTokens: 360000 }],
      }),
      now: NOW,
    });
    expect(report?.books).toBe(Math.round((360000 * 0.75) / 90000));
    expect(report?.books).toBe(3);
  });

  it('groups projects by resolved root and disambiguates equal names', async () => {
    const roots: Record<string, string | null> = {
      '/a/x/api': '/a/x/api',
      '/a/x/api/sub': '/a/x/api',
      '/b/y/api': '/b/y/api',
      '/c/web': '/c/web',
      '/gone': null,
    };
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [
          session('1', at(3, 1), '/a/x/api'),
          session('2', at(3, 2), '/a/x/api/sub'),
          session('3', at(3, 3), '/b/y/api'),
          session('4', at(3, 4), '/c/web'),
          session('5', at(3, 5), '/c/web'),
          session('6', at(3, 6), '/c/web'),
          session('7', at(3, 7), '/gone'),
          session('8', at(3, 8), null),
        ],
      }),
      now: NOW,
      resolveRoot: async (cwd) => roots[cwd] ?? null,
    });
    expect(report?.projectCount).toBe(3);
    expect(report?.projects).toEqual([
      { name: 'web', count: 3 },
      { name: 'x/api', count: 2 },
      { name: 'y/api', count: 1 },
    ]);
  });

  it('ranks tools, skills and agents', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [session('a', at(3, 1))],
        tools: [
          tool('Bash'),
          tool('Bash'),
          tool('Read'),
          tool('mcp__github__create_issue'),
          tool('Skill', 'brainstorming'),
          tool('Skill', 'brainstorming'),
          tool('Skill', 'tdd'),
          tool('Skill'),
          tool('Agent'),
          tool('Task'),
          tool('Task'),
        ],
      }),
      now: NOW,
    });
    expect(report?.agents).toBe(3);
    expect(report?.skills).toEqual([
      { name: 'brainstorming', count: 2 },
      { name: 'tdd', count: 1 },
    ]);
    const names = report?.tools.map((item) => item.name);
    expect(names).toContain('github: create_issue');
    expect(names).not.toContain('Skill');
    expect(report?.tools[0]).toEqual({ name: 'Bash', count: 2 });
    expect(report?.coverage.transcripts?.from).toBe(date(3, 1));
  });

  it('picks an archetype', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [session('a', at(3, 1, 23)), session('b', at(3, 2, 1))],
      }),
      now: NOW,
    });
    expect(report?.archetype).toBe('night-owl');
  });
});

describe('buildReport edge cases', () => {
  it('makes lifetime usage coverage equal to activity coverage (stats only)', async () => {
    const report = await buildReport({
      stats: stats({
        firstSessionDate: at(1, 1),
        dailySessions: new Map([
          [date(1, 5), 1],
          [date(1, 9), 2],
        ]),
        outputTokensByModel: new Map([['claude-opus-5', 10]]),
      }),
      transcripts: transcripts(),
      now: NOW,
    });
    expect(report?.coverage.usage).toEqual(report?.coverage.activity);
    expect(report?.coverage.usage).toEqual({
      from: date(1, 5),
      to: date(1, 9),
      activeDays: 2,
    });
  });

  it('ignores lifetime totals when stats hold no days of the year', async () => {
    const report = await buildReport({
      stats: stats({
        firstSessionDate: at(1, 1),
        dailySessions: new Map([[date(5, 1, 2025), 3]]),
        outputTokensByModel: new Map([['claude-opus-5', 1000]]),
      }),
      transcripts: transcripts({
        sessions: [session('a', at(2, 11, 10))],
        messages: [
          { timestamp: at(2, 11), model: 'claude-opus-5', outputTokens: 200 },
        ],
      }),
      now: NOW,
    });
    expect(report?.outputTokens).toBe(200);
  });

  it('keeps the synthetic model out of lifetime totals', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([[date(1, 5), 1]]),
        outputTokensByModel: new Map([
          ['claude-opus-5', 10],
          ['<synthetic>', 99],
        ]),
      }),
      transcripts: transcripts(),
      now: NOW,
    });
    expect(report?.outputTokens).toBe(10);
    expect(report?.models).toEqual([{ name: 'Opus 5', count: 10 }]);
  });

  it('never merges different roots that share a display name', async () => {
    const report = await buildReport({
      stats: null,
      transcripts: transcripts({
        sessions: [
          session('1', at(3, 1), '/a/x/api'),
          session('2', at(3, 2), '/b/x/api'),
          session('3', at(3, 3), '/b/x/api'),
        ],
      }),
      now: NOW,
      resolveRoot: async (cwd) => cwd,
    });
    expect(report?.projectCount).toBe(2);
    expect(report?.projects).toEqual([
      { name: 'b/x/api', count: 2 },
      { name: 'a/x/api', count: 1 },
    ]);
  });

  it('takes the larger of stats and transcripts for the partial cutoff day', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([
          [date(1, 5), 5],
          [date(1, 10), 1],
        ]),
        outputTokensByModel: new Map([['claude-opus-5', 100]]),
      }),
      transcripts: transcripts({
        sessions: [
          session('a', at(1, 5, 9)),
          session('b', at(1, 10, 9)),
          session('c', at(1, 10, 10)),
          session('d', at(1, 10, 11)),
        ],
        messages: [
          { timestamp: at(1, 10), model: 'claude-opus-5', outputTokens: 40 },
        ],
      }),
      now: NOW,
    });
    expect(report?.sessions).toBe(5 + 3);
    expect(report?.outputTokens).toBe(100);
  });

  it('counts days with messages but no new session as active', async () => {
    const report = await buildReport({
      stats: stats({
        dailySessions: new Map([
          [date(1, 5), 1],
          [date(1, 6), 0],
          [date(1, 7), 1],
        ]),
        dailyMessages: new Map([
          [date(1, 5), 4],
          [date(1, 6), 9],
          [date(1, 7), 2],
        ]),
      }),
      transcripts: transcripts({
        messages: [
          { timestamp: at(1, 8), model: 'claude-opus-5', outputTokens: 1 },
        ],
      }),
      now: NOW,
    });
    expect(report?.sessions).toBe(2);
    expect(report?.activeDays).toBe(4);
    expect(report?.longestStreak).toEqual({
      days: 4,
      from: date(1, 5),
      to: date(1, 8),
    });
    expect(report?.busiestDay?.sessions).toBe(1);
    expect(report?.coverage.activity?.to).toBe(date(1, 8));
  });
});
