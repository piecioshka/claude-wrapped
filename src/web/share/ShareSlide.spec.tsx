import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, LANG_STORAGE_KEY } from '../i18n/index.tsx';
import { testReport } from '../test-report.ts';
import { drawCard } from './draw-card.ts';
import { ShareSlide } from './ShareSlide.tsx';

vi.mock('./draw-card.ts', () => ({ drawCard: vi.fn(() => Promise.resolve()) }));

function show(report = testReport(), showProjects = false) {
  const slide = (shown: boolean) => (
    <I18nProvider>
      <ShareSlide report={report} showProjects={shown} />
    </I18nProvider>
  );
  const { rerender } = render(slide(showProjects));
  return (shown: boolean) => rerender(slide(shown));
}

function drawnProjects(): string[] | undefined {
  return vi.mocked(drawCard).mock.lastCall?.[1].projects;
}

describe('ShareSlide', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('draws project names only while they are shown', () => {
    const showNames = show();
    expect(drawnProjects()).toEqual([]);
    showNames(true);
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
    const showNames = show();
    showNames(true);
    showNames(false);
    await act(async () => [2, 0, 1].forEach((index) => finish[index]?.()));
    expect(context.drawImage).toHaveBeenCalledOnce();
    expect(context.drawImage.mock.lastCall[0]).toBe(
      vi.mocked(drawCard).mock.calls[2]?.[0],
    );
    vi.mocked(drawCard).mockResolvedValue();
  });

  describe('when something fails', () => {
    const complaint = /Could not make the card/;

    it('tells the user when the picture cannot be drawn for the preview', async () => {
      vi.mocked(drawCard).mockRejectedValueOnce(new Error('no canvas'));
      show();
      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toMatch(complaint);
      expect(alert.textContent).toMatch(/try again|reload/i);
    });

    it('speaks Polish when that language is saved', async () => {
      localStorage.setItem(LANG_STORAGE_KEY, 'pl');
      vi.mocked(drawCard).mockRejectedValueOnce(new Error('no canvas'));
      show();
      expect((await screen.findByRole('alert')).textContent).toMatch(
        /Nie udało się/,
      );
      localStorage.clear();
    });
  });

  describe('text version of the card', () => {
    it('follows the privacy switch', () => {
      const showNames = show();
      expect(document.body.textContent).not.toContain('acme-api');
      expect(document.body.textContent).toContain('864 sessions');
      expect(document.body.textContent).toContain('2026-01-02 - 2026-11-28');
      showNames(true);
      expect(document.body.textContent).toContain('acme-api');
      showNames(false);
      expect(document.body.textContent).not.toContain('acme-api');
    });
  });
});
