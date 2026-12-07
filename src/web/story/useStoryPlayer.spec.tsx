import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLIDE_DURATION_MS, useStoryPlayer } from './useStoryPlayer.ts';

function press(key: string, target: EventTarget = document): void {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
    set: () => undefined,
  });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function stubReducedMotion(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches })),
  );
}

describe('useStoryPlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubReducedMotion(false);
  });

  afterEach(() => {
    setHidden(false);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function render(count = 3, dialogOpen = false) {
    return renderHook((props) => useStoryPlayer(props), {
      initialProps: { count, dialogOpen },
    });
  }

  describe('auto advance', () => {
    it('advances after 6000 ms', () => {
      const { result } = render();
      expect(SLIDE_DURATION_MS).toBe(6000);
      act(() => vi.advanceTimersByTime(5999));
      expect(result.current.index).toBe(0);
      act(() => vi.advanceTimersByTime(1));
      expect(result.current.index).toBe(1);
    });

    it('gives a slide its full time again after going back from the end', () => {
      const { result } = render(3);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS));
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS));
      expect(result.current.index).toBe(2);
      press('ArrowLeft');
      expect(result.current.index).toBe(1);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS - 1));
      expect(result.current.index).toBe(1);
      press('ArrowLeft');
      expect(result.current.index).toBe(0);
    });

    it('stops on the last slide', () => {
      const { result } = render(2);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS * 5));
      expect(result.current.index).toBe(1);
    });

    it('keeps the time already spent on a slide across a pause', () => {
      const { result } = render();
      act(() => vi.advanceTimersByTime(4000));
      press(' ');
      expect(result.current.paused).toBe(true);
      act(() => vi.advanceTimersByTime(60_000));
      expect(result.current.index).toBe(0);
      press(' ');
      act(() => vi.advanceTimersByTime(1999));
      expect(result.current.index).toBe(0);
      act(() => vi.advanceTimersByTime(1));
      expect(result.current.index).toBe(1);
    });
  });

  describe('keyboard', () => {
    it('moves with the arrow keys and stays inside the range', () => {
      const { result } = render();
      press('ArrowLeft');
      expect(result.current.index).toBe(0);
      press('ArrowRight');
      press('ArrowRight');
      press('ArrowRight');
      expect(result.current.index).toBe(2);
      press('ArrowLeft');
      expect(result.current.index).toBe(1);
    });

    it('jumps with Home and End', () => {
      const { result } = render(5);
      press('End');
      expect(result.current.index).toBe(4);
      press('Home');
      expect(result.current.index).toBe(0);
    });

    it('toggles pause with Space', () => {
      const { result } = render();
      press(' ');
      expect(result.current.paused).toBe(true);
      press(' ');
      expect(result.current.paused).toBe(false);
    });

    it('ignores keys typed inside form controls', () => {
      const { result } = render();
      const input = document.createElement('input');
      document.body.append(input);
      press('ArrowRight', input);
      press(' ', input);
      input.remove();
      expect(result.current.index).toBe(0);
      expect(result.current.paused).toBe(false);
    });

    it('ignores keys while the shortcuts dialog is open', () => {
      const { result } = render(3, true);
      press('ArrowRight');
      expect(result.current.index).toBe(0);
    });
  });

  describe('pausing from outside', () => {
    it('pauses while the tab is hidden', () => {
      const { result } = render();
      setHidden(true);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS * 2));
      expect(result.current.index).toBe(0);
      setHidden(false);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS));
      expect(result.current.index).toBe(1);
    });

    it('pauses while the shortcuts dialog is open', () => {
      const { result, rerender } = render(3, true);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS * 2));
      expect(result.current.index).toBe(0);
      rerender({ count: 3, dialogOpen: false });
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS));
      expect(result.current.index).toBe(1);
    });

    it('starts paused with prefers-reduced-motion', () => {
      stubReducedMotion(true);
      const { result } = render();
      expect(result.current.paused).toBe(true);
      act(() => vi.advanceTimersByTime(SLIDE_DURATION_MS * 2));
      expect(result.current.index).toBe(0);
    });
  });
});
