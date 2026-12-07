import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../motion/reduced-motion.ts';

export const SLIDE_DURATION_MS = 6000;

interface Options {
  count: number;
  dialogOpen: boolean;
}

export interface StoryPlayer {
  index: number;
  /** The viewer pressed pause. */
  paused: boolean;
  /** Time on the slide stands still: paused, hidden tab or open dialog. */
  held: boolean;
  isFirst: boolean;
  isLast: boolean;
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  togglePause: () => void;
}

function useDocumentHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return hidden;
}

export function isFormControl(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

// Space on a focused button already presses it, so the shortcut stays out.
function isPressable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && ['BUTTON', 'A'].includes(target.tagName)
  );
}

/** Moves to the next slide when its time is up; a pause keeps the time left. */
function useAutoAdvance(
  index: number,
  running: boolean,
  setIndex: (index: number) => void,
): void {
  // Time left on the slide, so a pause resumes where it stopped.
  const remaining = useRef({ index: 0, ms: SLIDE_DURATION_MS });

  // Every visit gets the full time, also a return to a slide that ran out.
  useEffect(() => {
    remaining.current = { index, ms: SLIDE_DURATION_MS };
  }, [index]);

  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const startedAt = Date.now();
    const timer = setTimeout(() => setIndex(index + 1), remaining.current.ms);
    return () => {
      clearTimeout(timer);
      if (remaining.current.index === index) {
        remaining.current.ms -= Date.now() - startedAt;
      }
    };
  }, [index, running]);
}

/** Slide index, auto advance and keyboard control of the story. */
export function useStoryPlayer({ count, dialogOpen }: Options): StoryPlayer {
  const last = Math.max(0, count - 1);
  const [rawIndex, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(prefersReducedMotion);
  const hidden = useDocumentHidden();
  const index = Math.min(rawIndex, last);
  const held = userPaused || hidden || dialogOpen;
  const running = !held && index < last;
  useAutoAdvance(index, running, setIndex);

  const goTo = useCallback(
    (target: number) => setIndex(Math.min(Math.max(0, target), last)),
    [last],
  );
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);
  const togglePause = useCallback(() => setUserPaused((value) => !value), []);

  useEffect(() => {
    const actions: Record<string, () => void> = {
      ArrowRight: next,
      ArrowLeft: prev,
      Home: () => goTo(0),
      End: () => goTo(last),
      ' ': togglePause,
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const action = actions[event.key];
      const blocked =
        dialogOpen ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isFormControl(event.target) ||
        (event.key === ' ' && isPressable(event.target));
      if (action && !blocked) {
        event.preventDefault();
        action();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen, goTo, last, next, prev, togglePause]);

  return {
    index,
    paused: userPaused,
    held,
    isFirst: index === 0,
    isLast: index === last,
    next,
    prev,
    goTo,
    togglePause,
  };
}
