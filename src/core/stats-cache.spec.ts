import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readStatsCache } from './stats-cache.ts';

describe('readStatsCache', () => {
  let directory = '';

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'wrapped-stats-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('returns null when the file is missing', async () => {
    expect(await readStatsCache(directory)).toBeNull();
  });

  it('returns null when the file is malformed', async () => {
    await writeFile(join(directory, 'stats-cache.json'), '{ nope');
    expect(await readStatsCache(directory)).toBeNull();
  });

  it('reads sessions, models and hours, filling missing hours with 0', async () => {
    const stats = {
      firstSessionDate: '2026-01-04T08:00:00.000Z',
      dailyActivity: [
        { date: '2026-01-04', sessionCount: 3, messageCount: 10 },
        { date: '2026-01-05', sessionCount: 1, messageCount: 2 },
      ],
      modelUsage: {
        'claude-opus-4-1': { outputTokens: 500, inputTokens: 9 },
        'claude-haiku-4': { outputTokens: 20 },
      },
      hourCounts: { '9': 4, '23': 2 },
    };
    await writeFile(join(directory, 'stats-cache.json'), JSON.stringify(stats));
    const cache = await readStatsCache(directory);
    expect(cache?.firstSessionDate).toBe('2026-01-04T08:00:00.000Z');
    expect(cache?.dailySessions.get('2026-01-04')).toBe(3);
    expect(cache?.dailySessions.get('2026-01-05')).toBe(1);
    expect(cache?.outputTokensByModel.get('claude-opus-4-1')).toBe(500);
    expect(cache?.hourCounts).toHaveLength(24);
    expect(cache?.hourCounts[9]).toBe(4);
    expect(cache?.hourCounts[23]).toBe(2);
    expect(cache?.hourCounts[0]).toBe(0);
  });

  it('reads daily message counts', async () => {
    await writeFile(
      join(directory, 'stats-cache.json'),
      JSON.stringify({
        dailyActivity: [
          { date: '2026-01-04', sessionCount: 0, messageCount: 10 },
        ],
      }),
    );
    const cache = await readStatsCache(directory);
    expect(cache?.dailyMessages.get('2026-01-04')).toBe(10);
  });

  it('tolerates a file with none of the expected fields', async () => {
    await writeFile(join(directory, 'stats-cache.json'), '{}');
    const cache = await readStatsCache(directory);
    expect(cache?.firstSessionDate).toBeNull();
    expect(cache?.dailySessions.size).toBe(0);
    expect(cache?.hourCounts).toEqual(new Array(24).fill(0));
  });
});
