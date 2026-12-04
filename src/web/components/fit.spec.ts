import { describe, expect, it } from 'vitest';
import { bestLines, fitLine } from './fit.ts';

// Advance widths per 1 px of font size at the two ends of the width axis.
const widths = { narrow: 1, wide: 3 };

describe('fitLine', () => {
  it('stretches type of full height until it fills the width', () => {
    // 100 px tall box and 0.5 em tall glyphs: 200 px type, 2 em wide at 100%.
    expect(fitLine({ width: 400, height: 100 }, widths, 0.5)).toEqual({
      fontSize: 200,
      stretch: 100,
      width: 400,
    });
  });

  it('stops at the widest cut and leaves the rest of the line empty', () => {
    expect(fitLine({ width: 4000, height: 100 }, widths, 0.5)).toEqual({
      fontSize: 200,
      stretch: 150,
      width: 600,
    });
  });

  it('shrinks the type when even the narrowest cut is too wide', () => {
    expect(fitLine({ width: 100, height: 100 }, widths, 0.5)).toEqual({
      fontSize: 100,
      stretch: 50,
      width: 100,
    });
  });
});

describe('bestLines', () => {
  const measure = (text: string) => ({
    narrow: text.length / 2,
    wide: text.length,
  });

  it('keeps a wide sheet on one line', () => {
    const box = { width: 1000, height: 200 };
    const lines = bestLines(box, ['Opus', '5.5'], ' ', measure, 1);
    expect(lines.map((line) => line.text)).toEqual(['Opus 5.5']);
  });

  it('breaks the line on a tall sheet, where the type gets bigger', () => {
    const box = { width: 200, height: 400 };
    const lines = bestLines(box, ['Opus', '5.5'], ' ', measure, 1);
    expect(lines.map((line) => line.text)).toEqual(['Opus', '5.5']);
    expect(lines[0]?.fontSize).toBe(100);
  });

  it('prefers two lines that cover the sheet over one slightly taller', () => {
    const box = { width: 450, height: 220 };
    const lines = bestLines(box, ['Opus', '5.5'], ' ', measure, 1);
    expect(lines).toHaveLength(2);
  });
});
