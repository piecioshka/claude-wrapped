import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportState, WrappedReport } from '../../shared/report.ts';
import { useReport } from './useReport.ts';

const REPORT: WrappedReport = {
  year: 2026,
  generatedAt: '2026-03-01T00:00:00.000Z',
  sessions: 4,
  activeDays: 3,
  longestStreak: null,
  busiestDay: null,
  outputTokens: 0,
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

function json(body: ReportState): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

describe('useReport', () => {
  const answers: ReportState[] = [];
  const calls: string[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    answers.length = 0;
    calls.length = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        calls.push(`${init?.method ?? 'GET'} ${url}`);
        if (init?.method === 'POST') {
          return Promise.resolve(new Response('Accepted', { status: 202 }));
        }
        const next = answers.shift();
        return Promise.resolve(json(next ?? { status: 'error', message: '?' }));
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('polls every 500 ms while scanning and then shows the report', async () => {
    answers.push(
      { status: 'scanning', progress: 0.2 },
      { status: 'scanning', progress: 0.7 },
      { status: 'ready', report: REPORT },
    );
    const { result } = renderHook(() => useReport());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.state).toEqual({ status: 'scanning', progress: 0.2 });
    expect(result.current.report).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(499));
    expect(calls).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(calls).toHaveLength(2);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(result.current.report).toEqual(REPORT);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(calls).toHaveLength(3);
  });

  it('keeps the last report while a refresh scans', async () => {
    answers.push({ status: 'ready', report: REPORT });
    const { result } = renderHook(() => useReport());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.refreshing).toBe(false);

    answers.push(
      { status: 'scanning', progress: 0.4 },
      { status: 'ready', report: { ...REPORT, sessions: 9 } },
    );
    act(() => result.current.refresh());
    expect(result.current.refreshing).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(calls).toContain('POST /api/refresh');
    expect(result.current.state?.status).toBe('scanning');
    expect(result.current.report).toEqual(REPORT);
    expect(result.current.refreshing).toBe(true);

    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(result.current.report?.sessions).toBe(9);
    expect(result.current.refreshing).toBe(false);
  });

  it('reports an unreachable server as an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    const { result } = renderHook(() => useReport());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.state).toEqual({
      status: 'error',
      message: 'offline',
    });
  });
});
