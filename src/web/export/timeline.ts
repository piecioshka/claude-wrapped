import { ENTRANCE_MS } from '../motion/useEntrance.ts';

/** A slide stays this long in a shared story, a third of the time it has live. */
export const SLIDE_MS = 2500;
/** The card closes the story and stays a little longer. */
export const CARD_MS = 3000;

/** One picture of the story and how long it stays on screen. */
export type Shot =
  | { kind: 'slide'; slide: number; at: number; duration: number }
  | { kind: 'card'; duration: number };

/**
 * The pictures to print, `fps` per second while a slide comes in. Once it has
 * come in nothing moves, so the last picture of a slide holds until the next.
 */
export function storyShots(slideCount: number, fps: number): Shot[] {
  const step = 1000 / fps;
  const moving = Math.ceil(ENTRANCE_MS / step);
  const slides = Array.from({ length: slideCount }, (_, slide) =>
    Array.from({ length: moving + 1 }, (__, frame): Shot => {
      const at = frame * step;
      const last = frame === moving;
      return {
        kind: 'slide',
        slide,
        at: Math.min(at, ENTRANCE_MS),
        duration: last ? SLIDE_MS - at : step,
      };
    }),
  ).flat();
  return [...slides, { kind: 'card', duration: CARD_MS }];
}

/** Splits a shot into frames of a steady rate, as a video file wants them. */
export function framesOf(duration: number, fps: number): number {
  return Math.max(1, Math.round((duration * fps) / 1000));
}

function bezier(a: number, b: number, t: number): number {
  return 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
}

/** CSS cubic-bezier(x1, y1, x2, y2) at progress x, by bisection. */
export function cubicBezier(
  [x1, y1, x2, y2]: [number, number, number, number],
  x: number,
): number {
  let low = 0;
  let high = 1;
  for (let round = 0; round < 30; round += 1) {
    const middle = (low + high) / 2;
    if (bezier(x1, x2, middle) < x) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return bezier(y1, y2, (low + high) / 2);
}

/** Mirrors `.print` in slides.css: 250 ms of waiting, then 700 ms of printing. */
const PRINT = { delay: 250, duration: 700 };
const PRINT_CURVE: [number, number, number, number] = [0.65, 0, 0.35, 1];

/** How much of a printed drawing shows at a moment of a slide, from 0 to 1. */
export function printedAt(elapsedMs: number): number {
  const time = (elapsedMs - PRINT.delay) / PRINT.duration;
  if (time <= 0) {
    return 0;
  }
  return time >= 1 ? 1 : cubicBezier(PRINT_CURVE, time);
}
