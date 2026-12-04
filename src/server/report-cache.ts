import {
  chmodSync,
  rmSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  REPORT_FORMAT,
  REPORT_YEAR,
  type WrappedReport,
} from '../shared/report.ts';

export interface CacheKey {
  directory: string;
  version: string;
  timeZone: string;
}

const FILE_NAME = 'report.json';

/** `$XDG_CACHE_HOME/claude-wrapped`, falling back to `~/.cache/claude-wrapped`. */
export function cacheDirectoryFor(
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): string {
  const base = env.XDG_CACHE_HOME || join(home, '.cache');
  return join(base, 'claude-wrapped');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReport(value: unknown): value is WrappedReport {
  return (
    isRecord(value) &&
    value.year === REPORT_YEAR &&
    typeof value.generatedAt === 'string' &&
    typeof value.sessions === 'number' &&
    Array.isArray(value.hours) &&
    value.hours.length === 24 &&
    isRecord(value.coverage)
  );
}

/** The cached report when it was built for exactly this key; otherwise null. */
export function readCachedReport(
  cacheDirectory: string,
  key: CacheKey,
): WrappedReport | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(cacheDirectory, FILE_NAME), 'utf8'));
  } catch {
    return null;
  }
  if (
    !isRecord(parsed) ||
    parsed.directory !== key.directory ||
    parsed.version !== key.version ||
    parsed.timeZone !== key.timeZone ||
    parsed.format !== REPORT_FORMAT ||
    !isReport(parsed.report)
  ) {
    return null;
  }
  return parsed.report;
}

/** Writes through a temporary name and renames; the file holds project names, so 0600. */
export function writeCachedReport(
  cacheDirectory: string,
  key: CacheKey,
  report: WrappedReport,
): void {
  mkdirSync(cacheDirectory, { recursive: true, mode: 0o700 });
  const target = join(cacheDirectory, FILE_NAME);
  const temporary = `${target}.${process.pid}.tmp`;
  writeFileSync(
    temporary,
    JSON.stringify({ ...key, format: REPORT_FORMAT, report }),
    {
      mode: 0o600,
    },
  );
  chmodSync(temporary, 0o600);
  try {
    renameSync(temporary, target);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

/** Removes the cached report, e.g. when its data is gone. */
export function clearCachedReport(cacheDirectory: string): void {
  rmSync(join(cacheDirectory, FILE_NAME), { force: true });
}
