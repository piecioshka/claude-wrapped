import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportState } from '../shared/report.ts';
import { createReportService } from './report-service.ts';

const VERSION = 'test';
const ZONE = 'UTC';
const NOW = new Date('2026-06-01T12:00:00.000Z');

function sessionLines(): string {
  return [
    {
      type: 'user',
      sessionId: 's1',
      timestamp: '2026-05-30T10:00:00.000Z',
      message: { content: 'hi' },
    },
    {
      type: 'assistant',
      sessionId: 's1',
      timestamp: '2026-05-30T10:01:00.000Z',
      message: {
        id: 'm1',
        model: 'claude-opus-4-1',
        usage: { output_tokens: 50 },
        content: [],
      },
    },
  ]
    .map((entry) => JSON.stringify(entry))
    .join('\n');
}

const settled = (state: ReportState) => state.status !== 'scanning';

function writeTranscript(dataDirectory: string, content: string): void {
  mkdirSync(join(dataDirectory, 'projects', 'p'), { recursive: true });
  writeFileSync(join(dataDirectory, 'projects', 'p', 'a.jsonl'), content);
}

function useFixture() {
  const paths = { root: '', dataDirectory: '', cacheDirectory: '' };

  beforeEach(() => {
    mkdirSync(join(process.cwd(), 'tmp'), { recursive: true });
    paths.root = mkdtempSync(join(process.cwd(), 'tmp', 'service-'));
    paths.dataDirectory = join(paths.root, 'data');
    paths.cacheDirectory = join(paths.root, 'cache');
    writeTranscript(paths.dataDirectory, sessionLines());
  });

  afterEach(() => {
    rmSync(paths.root, { recursive: true, force: true });
  });

  const create = (
    extra: Partial<Parameters<typeof createReportService>[0]> = {},
  ) =>
    createReportService({
      dataDirectory: paths.dataDirectory,
      cacheDirectory: paths.cacheDirectory,
      now: () => NOW,
      version: VERSION,
      timeZone: ZONE,
      ...extra,
    });

  return { paths, create };
}

describe('createReportService', () => {
  const { paths, create } = useFixture();
  const root = () => paths.root;
  const dataDirectory = () => paths.dataDirectory;
  const cacheDirectory = () => paths.cacheDirectory;

  it('goes scanning then ready and writes the cache', async () => {
    const service = create();
    service.start();
    expect(service.getState().status).toBe('scanning');
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    const state = service.getState();
    expect(state.status).toBe('ready');
    if (state.status === 'ready') {
      expect(state.report.sessions).toBe(1);
    }
  });

  it('reports growing progress while scanning', async () => {
    const seen: number[] = [];
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const service = create({
      scan: async (_directory, onProgress) => {
        onProgress(0.25);
        seen.push(read(service.getState()));
        onProgress(0.5);
        seen.push(read(service.getState()));
        await gate;
        return { sessions: [], messages: [], tools: [] };
      },
    });
    const read = (state: ReportState) =>
      state.status === 'scanning' ? state.progress : -1;
    service.start();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen).toEqual([0.25, 0.5]);
    release();
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
  });

  it('serves a cached report younger than 12 hours without scanning', async () => {
    const first = create();
    first.start();
    await vi.waitFor(() => expect(settled(first.getState())).toBe(true));
    const scan = vi.fn();
    const later = new Date(NOW.getTime() + 11 * 3600 * 1000);
    const second = create({ scan, now: () => later });
    second.start();
    expect(second.getState().status).toBe('ready');
    expect(scan).not.toHaveBeenCalled();
  });

  it.each([
    ['older than 12 hours', { later: 13 * 3600 * 1000 }],
    ['from another version', { version: 'other' }],
    ['from another time zone', { timeZone: 'Asia/Tokyo' }],
    ['from another data directory', { dataDirectory: 'other' }],
  ])('rescans a cache %s', async (_name, change) => {
    const first = create();
    first.start();
    await vi.waitFor(() => expect(settled(first.getState())).toBe(true));
    const scan = vi.fn(async () => ({ sessions: [], messages: [], tools: [] }));
    const { later, ...options } = { later: 0, ...change };
    const second = create({
      ...options,
      scan,
      now: () => new Date(NOW.getTime() + later),
    });
    second.start();
    expect(second.getState().status).toBe('scanning');
    await vi.waitFor(() => expect(scan).toHaveBeenCalled());
  });

  it('rescans when the cache file is corrupted', async () => {
    mkdirSync(cacheDirectory(), { recursive: true });
    writeFileSync(join(cacheDirectory(), 'report.json'), 'garbage');
    const service = create();
    service.start();
    expect(service.getState().status).toBe('scanning');
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    expect(service.getState().status).toBe('ready');
  });

  it('refresh always rescans and ignores a second call during a scan', async () => {
    const fresh = create();
    fresh.start();
    await vi.waitFor(() => expect(settled(fresh.getState())).toBe(true));
    const scan = vi.fn(async () => ({ sessions: [], messages: [], tools: [] }));
    const service = create({ scan });
    service.start();
    expect(service.getState().status).toBe('ready');
    service.refresh();
    service.refresh();
    expect(service.getState().status).toBe('scanning');
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    expect(scan).toHaveBeenCalledTimes(1);
  });

  it('answers empty with the directory when it is missing', async () => {
    const missing = join(root(), 'nope');
    const service = create({ dataDirectory: missing });
    service.start();
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    expect(service.getState()).toEqual({ status: 'empty', directory: missing });
  });

  it('answers empty when there is no data from 2026', async () => {
    writeTranscript(
      dataDirectory(),
      sessionLines().replaceAll('2026-', '2025-'),
    );
    const service = create();
    service.start();
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    expect(service.getState()).toEqual({
      status: 'empty',
      directory: dataDirectory(),
    });
  });

  it('removes the cached report when the scan ends empty', async () => {
    const first = create();
    first.start();
    await vi.waitFor(() => expect(settled(first.getState())).toBe(true));
    expect(existsSync(join(cacheDirectory(), 'report.json'))).toBe(true);
    writeTranscript(dataDirectory(), '');
    const second = create();
    second.refresh();
    await vi.waitFor(() => expect(settled(second.getState())).toBe(true));
    expect(second.getState().status).toBe('empty');
    expect(existsSync(join(cacheDirectory(), 'report.json'))).toBe(false);
  });

  it('rescans when the cached file has another format number', async () => {
    const first = create();
    first.start();
    await vi.waitFor(() => expect(settled(first.getState())).toBe(true));
    const file = join(cacheDirectory(), 'report.json');
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...parsed, format: -1 }));
    const scan = vi.fn(async () => ({ sessions: [], messages: [], tools: [] }));
    const second = create({ scan });
    second.start();
    expect(second.getState().status).toBe('scanning');
    await vi.waitFor(() => expect(scan).toHaveBeenCalled());
  });

  it('answers error with a message when the scan throws', async () => {
    const service = create({
      scan: async () => {
        throw new Error('disk exploded');
      },
    });
    service.start();
    await vi.waitFor(() => expect(settled(service.getState())).toBe(true));
    expect(service.getState()).toEqual({
      status: 'error',
      message: 'disk exploded',
    });
  });
});
