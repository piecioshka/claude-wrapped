import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/index.tsx';
import { testReport } from '../test-report.ts';
import { drawCard } from './draw-card.ts';
import { ShareSlide } from './ShareSlide.tsx';

vi.mock('./draw-card.ts', () => ({ drawCard: vi.fn(() => Promise.resolve()) }));

function show(report = testReport()) {
  render(
    <I18nProvider>
      <ShareSlide report={report} />
    </I18nProvider>,
  );
}

function drawnProjects(): string[] | undefined {
  return vi.mocked(drawCard).mock.lastCall?.[1].projects;
}

describe('ShareSlide', () => {
  const saved: string[] = [];

  beforeEach(() => {
    saved.length = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      (callback) => callback(new Blob(['png'])),
    );
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function click(this: HTMLAnchorElement) {
        saved.push(this.download);
      },
    );
    URL.createObjectURL = () => 'blob:card';
    URL.revokeObjectURL = () => undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides project names at first and draws them after the switch', () => {
    show();
    const toggle = screen.getByRole('switch', { name: 'Show project names' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(drawnProjects()).toEqual([]);
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(drawnProjects()).toEqual(['acme-api', 'acme-web']);
  });

  it('never shows a card that was drawn before the switch went off', async () => {
    const finish: (() => void)[] = [];
    const context = Object.create(null);
    context.drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context,
    );
    vi.mocked(drawCard)
      .mockClear()
      .mockImplementation(
        () => new Promise((resolve) => finish.push(() => resolve())),
      );
    show();
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    await act(async () => [2, 0, 1].forEach((index) => finish[index]?.()));
    expect(context.drawImage).toHaveBeenCalledOnce();
    expect(context.drawImage.mock.lastCall[0]).toBe(
      vi.mocked(drawCard).mock.calls[2]?.[0],
    );
    vi.mocked(drawCard).mockResolvedValue();
  });

  it('has no switch when there is no project to show', () => {
    show(testReport({ projects: [] }));
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('saves the picture under the name of the year', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Download PNG' }));
    await waitFor(() => expect(saved).toEqual(['claude-wrapped-2026.png']));
    expect(drawnProjects()).toEqual([]);
  });
});
