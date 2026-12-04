import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface StatsCache {
  firstSessionDate: string | null;
  dailySessions: Map<string, number>;
  dailyMessages: Map<string, number>;
  outputTokensByModel: Map<string, number>;
  hourCounts: number[];
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function readDaily(
  raw: unknown,
  field: 'sessionCount' | 'messageCount',
): Map<string, number> {
  const result = new Map<string, number>();
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (isRecord(entry) && typeof entry.date === 'string') {
      result.set(entry.date, toNumber(entry[field]));
    }
  }
  return result;
}

function readModelTokens(raw: unknown): Map<string, number> {
  const result = new Map<string, number>();
  for (const [model, usage] of Object.entries(isRecord(raw) ? raw : {})) {
    result.set(model, isRecord(usage) ? toNumber(usage.outputTokens) : 0);
  }
  return result;
}

function readHours(raw: unknown): number[] {
  const source = isRecord(raw) ? raw : {};
  return Array.from({ length: 24 }, (_, hour) => toNumber(source[hour]));
}

/** Reads `stats-cache.json`; null when missing or malformed. */
export async function readStatsCache(
  directory: string,
): Promise<StatsCache | null> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      await readFile(join(directory, 'stats-cache.json'), 'utf8'),
    );
  } catch {
    return null;
  }
  if (!isRecord(parsed)) {
    return null;
  }
  return {
    firstSessionDate:
      typeof parsed.firstSessionDate === 'string'
        ? parsed.firstSessionDate
        : null,
    dailySessions: readDaily(parsed.dailyActivity, 'sessionCount'),
    dailyMessages: readDaily(parsed.dailyActivity, 'messageCount'),
    outputTokensByModel: readModelTokens(parsed.modelUsage),
    hourCounts: readHours(parsed.hourCounts),
  };
}
