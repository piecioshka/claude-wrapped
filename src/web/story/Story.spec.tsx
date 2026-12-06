import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/index.tsx';
import { Story } from './Story.tsx';

const SLIDES = ['one', 'two', 'three'].map((id) => ({
  id,
  title: `Title ${id}`,
  render: () => <h2>Body {id}</h2>,
}));

function setup() {
  render(
    <I18nProvider>
      <Story slides={SLIDES} />
    </I18nProvider>,
  );
  const stage = document.querySelector('.story-stage');
  if (!(stage instanceof HTMLElement)) {
    throw new Error('stage missing');
  }
  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 900, 600),
  );
  return stage;
}

describe('Story', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('leaves the heading to the slide and names the progress by title', () => {
    setup();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['Body one']);
    expect(screen.getByRole('button', { name: 'Title one' })).toBeTruthy();
  });

  it('goes back on the left third and forward on the rest', () => {
    const stage = setup();
    fireEvent.click(stage, { clientX: 800 });
    expect(screen.getByText('Body two')).toBeTruthy();
    fireEvent.click(stage, { clientX: 100 });
    expect(screen.getByText('Body one')).toBeTruthy();
    fireEvent.click(stage, { clientX: 400 });
    expect(screen.getByText('Body two')).toBeTruthy();
  });

  it('does not navigate when a control is clicked', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Body one')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('moves with the Previous and Next buttons', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Body two')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText('Body one')).toBeTruthy();
  });

  it('stops filling the progress while the tab is hidden', () => {
    setup();
    expect(document.querySelector('.story-paused')).toBeNull();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(document.querySelector('.story-paused')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    hidden.mockRestore();
  });

  it('opens the shortcuts dialog with ? and holds the story while it is open', () => {
    vi.useFakeTimers();
    try {
      setup();
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }));
      });
      const dialog = document.querySelector('dialog');
      expect(dialog?.hasAttribute('open')).toBe(true);
      expect(document.querySelector('.story-paused')).toBeTruthy();
      act(() => vi.advanceTimersByTime(20_000));
      expect(screen.getByText('Body one')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('stays on the slide on screen when a slide before it comes or goes', () => {
    const story = (slides: typeof SLIDES) => (
      <I18nProvider>
        <Story slides={slides} />
      </I18nProvider>
    );
    const { rerender } = render(story(SLIDES));
    fireEvent.keyDown(document, { key: 'End' });
    expect(screen.getByRole('heading', { name: 'Body three' })).toBeTruthy();
    rerender(story(SLIDES.filter(({ id }) => id !== 'two')));
    expect(screen.getByRole('heading', { name: 'Body three' })).toBeTruthy();
    rerender(story(SLIDES));
    expect(screen.getByRole('heading', { name: 'Body three' })).toBeTruthy();
  });

  it('shows the extra actions in the bar below the story', () => {
    render(
      <I18nProvider>
        <Story
          slides={SLIDES}
          actions={(index) => <button type="button">Share {index}</button>}
        />
      </I18nProvider>,
    );
    const bar = document.querySelector('.story-bar');
    expect(bar?.textContent).toContain('Share 0');
  });
});
