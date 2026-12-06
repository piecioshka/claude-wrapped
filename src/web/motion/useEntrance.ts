import { useContext, useEffect, useState } from 'react';
import { SlideClock } from './clock.ts';
import { prefersReducedMotion } from './reduced-motion.ts';

/** How long a slide takes to come in. */
export const ENTRANCE_MS = 1000;

function easeOut(time: number): number {
  return 1 - (1 - time) ** 4;
}

/** Entrance progress at a moment of a slide, from 0 to 1. */
export function entranceAt(elapsedMs: number): number {
  return easeOut(Math.min(1, Math.max(0, elapsedMs / ENTRANCE_MS)));
}

/** Runs once from 0 to 1 when a slide appears, then stays still. */
export function useEntrance(): number {
  const clock = useContext(SlideClock);
  const [progress, setProgress] = useState(() =>
    prefersReducedMotion() ? 1 : 0,
  );

  useEffect(() => {
    if (clock !== null || prefersReducedMotion()) {
      return undefined;
    }
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step() {
      const time = Math.min(1, (performance.now() - startedAt) / ENTRANCE_MS);
      setProgress(easeOut(time));
      if (time < 1) {
        frame = requestAnimationFrame(step);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [clock]);

  return clock === null ? progress : entranceAt(clock);
}
