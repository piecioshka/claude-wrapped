import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportState } from '../shared/report.ts';
import { App } from './App.tsx';
import { testReport } from './test-report.ts';

describe('App', () => {
  const answers: (ReportState | Error)[] = [];

  beforeEach(() => {
    answers.length = 0;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        const next = init?.method === 'POST' ? undefined : answers.shift();
        return next instanceof Error
          ? Promise.reject(next)
          : Promise.resolve(new Response(JSON.stringify(next ?? {})));
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the story and says so when a refresh fails', async () => {
    answers.push({ status: 'ready', report: testReport() });
    render(<App />);
    const refresh = await screen.findByRole('button', {
      name: /^Refresh data/,
    });
    answers.push(new Error('offline'));
    fireEvent.click(refresh);
    expect(
      await screen.findByRole(
        'button',
        {
          name: /^Refresh data\. The last refresh failed.*read 2026-12-01 09:05/,
        },
        { timeout: 2000 },
      ),
    ).toBeTruthy();
    expect(
      within(screen.getByRole('banner')).getByRole('status').textContent,
    ).toMatch(/The last refresh failed/);
    expect(screen.queryByText('Something went wrong')).toBeNull();
  });

  it('shows the failure screen only when there is no report', async () => {
    answers.push(new Error('offline'));
    await act(async () => void render(<App />));
    expect(await screen.findByText('Something went wrong')).toBeTruthy();
  });
});
