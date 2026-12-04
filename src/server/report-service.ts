import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReport } from '../core/report.ts';
import { readStatsCache } from '../core/stats-cache.ts';
import { scanTranscripts } from '../core/transcripts.ts';
import type { ReportState } from '../shared/report.ts';
import {
  clearCachedReport,
  readCachedReport,
  writeCachedReport,
  type CacheKey,
} from './report-cache.ts';

const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface ReportServiceOptions {
  dataDirectory: string;
  cacheDirectory: string;
  now?: () => Date;
  /** App version stored in the cache key; defaults to package.json. */
  version?: string;
  /** Time zone stored in the cache key (days are local); defaults to the system one. */
  timeZone?: string;
  scan?: typeof scanTranscripts;
}

export interface ReportService {
  getState(): ReportState;
  refresh(): void;
  start(): void;
}

/** Reads the version from the package.json next to src/ or dist/. */
export function readAppVersion(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(join(here, '..', '..', 'package.json'), 'utf8'),
    );
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'version' in parsed &&
      typeof parsed.version === 'string'
    ) {
      return parsed.version;
    }
  } catch {
    // Fall through to the unknown version.
  }
  return 'unknown';
}

export function createReportService(
  options: ReportServiceOptions,
): ReportService {
  const now = options.now ?? (() => new Date());
  const scan = options.scan ?? scanTranscripts;
  const key = (): CacheKey => ({
    directory: options.dataDirectory,
    version: options.version ?? readAppVersion(),
    timeZone:
      options.timeZone ?? new Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  let state: ReportState = { status: 'scanning', progress: 0 };
  let scanning = false;

  async function run(): Promise<void> {
    try {
      const stats = await readStatsCache(options.dataDirectory);
      const transcripts = await scan(options.dataDirectory, (progress) => {
        state = { status: 'scanning', progress };
      });
      const report = await buildReport({ stats, transcripts, now: now() });
      if (report === null) {
        state = { status: 'empty', directory: options.dataDirectory };
        clearCachedReport(options.cacheDirectory);
        return;
      }
      state = { status: 'ready', report };
      try {
        writeCachedReport(options.cacheDirectory, key(), report);
      } catch {
        // A cache that cannot be written only costs a rescan next time.
      }
    } catch (error) {
      state = {
        status: 'error',
        message: error instanceof Error ? error.message : String(error),
      };
    }
  }

  function startScan(): void {
    if (scanning) {
      return;
    }
    scanning = true;
    state = { status: 'scanning', progress: 0 };
    void run().finally(() => {
      scanning = false;
    });
  }

  function start(): void {
    const cached = readCachedReport(options.cacheDirectory, key());
    const age = cached ? now().getTime() - Date.parse(cached.generatedAt) : NaN;
    if (cached && age >= 0 && age < MAX_AGE_MS) {
      state = { status: 'ready', report: cached };
      return;
    }
    startScan();
  }

  return { getState: () => state, refresh: startScan, start };
}
