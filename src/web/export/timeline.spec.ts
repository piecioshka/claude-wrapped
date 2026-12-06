import { describe, expect, it } from 'vitest';
import {
  CARD_MS,
  framesOf,
  printedAt,
  SLIDE_MS,
  storyShots,
  type Shot,
} from './timeline.ts';

const total = (shots: Shot[]) =>
  shots.reduce((sum, shot) => sum + shot.duration, 0);

describe('storyShots', () => {
  it('gives every slide its share of time and ends on the card', () => {
    const shots = storyShots(3, 10);
    expect(total(shots)).toBeCloseTo(3 * SLIDE_MS + CARD_MS);
    expect(shots.at(-1)).toEqual({ kind: 'card', duration: CARD_MS });
  });

  it('prints a slide while it comes in, then holds the last picture', () => {
    const shots = storyShots(1, 10).filter((shot) => shot.kind === 'slide');
    expect(shots.map((shot) => shot.at)).toEqual([
      0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000,
    ]);
    expect(shots.at(-1)?.duration).toBe(SLIDE_MS - 1000);
  });

  it('never prints a moment after the entrance', () => {
    const ats = storyShots(2, 30).flatMap((shot) =>
      shot.kind === 'slide' ? [shot.at] : [],
    );
    expect(Math.max(...ats)).toBe(1000);
  });
});

describe('framesOf', () => {
  it('rounds a duration to whole frames, at least one', () => {
    expect(framesOf(1500, 30)).toBe(45);
    expect(framesOf(10, 30)).toBe(1);
  });
});

describe('printedAt', () => {
  it('waits, prints along the curve and stays printed', () => {
    expect(printedAt(0)).toBe(0);
    expect(printedAt(250)).toBe(0);
    expect(printedAt(600)).toBeCloseTo(0.5, 2);
    expect(printedAt(950)).toBe(1);
    expect(printedAt(5000)).toBe(1);
  });
});
