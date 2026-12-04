import { useEffect, useState } from 'react';
import { prefersReducedMotion } from './reduced-motion.ts';

const ENTRANCE_MS = 1000;

function easeOut(time: number): number {
  return 1 - (1 - time) ** 4;
}

/** Runs once from 0 to 1 when a slide appears, then stays still. */
export function useEntrance(): number {
  const [progress, setProgress] = useState(() =>
    prefersReducedMotion() ? 1 : 0,
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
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
  }, []);

  return progress;
}
