import latin from '@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2?url';
import latinExt from '@fontsource-variable/anybody/files/anybody-latin-ext-wdth-normal.woff2?url';
import { fitLine, NARROWEST, WIDEST } from '../components/fit.ts';

const PROBE_SIZE = 100;
const FILES = [
  { url: latin, unicodeRange: 'U+0000-00FF, U+2000-206F' },
  { url: latinExt, unicodeRange: 'U+0100-02AF' },
];

export interface Part {
  text: string;
  weight: number;
  color: string;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const registered = new Map<number, Promise<string>>();

/**
 * A canvas cannot set the width axis of a variable font, so every width in use
 * becomes a family of its own, pinned to that width.
 */
function familyAt(stretch: number): Promise<string> {
  const family = `Card ${stretch}`;
  const load = async () => {
    FILES.forEach(({ url, unicodeRange }) =>
      document.fonts.add(
        new FontFace(family, `url("${url}")`, {
          stretch: `${stretch}%`,
          weight: '100 900',
          unicodeRange,
        }),
      ),
    );
    // Without the typeface the card is still worth having, in a system font.
    await document.fonts
      .load(`900 1em "${family}"`, 'Aż')
      .catch(() => undefined);
    return family;
  };
  const ready = registered.get(stretch) ?? load();
  registered.set(stretch, ready);
  return ready;
}

function setFont(
  ctx: CanvasRenderingContext2D,
  weight: number,
  size: number,
  family: string,
): void {
  ctx.font = `${weight} ${size}px "${family}", system-ui, sans-serif`;
}

function widthOf(
  ctx: CanvasRenderingContext2D,
  parts: Part[],
  family: string,
): number {
  return parts.reduce((sum, { text, weight }) => {
    setFont(ctx, weight, PROBE_SIZE, family);
    return sum + ctx.measureText(text).width / PROBE_SIZE;
  }, 0);
}

export interface Line {
  /** How tall the line is when it fills the width at this letter width. */
  heightAt: (width: number, stretch: number) => number;
  /** Stretches the line until it fills the box; the result paints it. */
  fit: (box: Box) => Promise<() => void>;
}

/** `gauge` is the text whose height counts, the line itself when omitted. */
export async function setLine(
  ctx: CanvasRenderingContext2D,
  parts: Part[],
  gauge = parts.map(({ text }) => text).join(''),
): Promise<Line> {
  const narrowest = await familyAt(NARROWEST);
  const widest = await familyAt(WIDEST);
  const widths = {
    narrow: widthOf(ctx, parts, narrowest),
    wide: widthOf(ctx, parts, widest),
  };
  setFont(ctx, 900, PROBE_SIZE, narrowest);
  const ink = ctx.measureText(gauge);
  const descent = ink.actualBoundingBoxDescent / PROBE_SIZE;
  const glyphHeight = ink.actualBoundingBoxAscent / PROBE_SIZE + descent;
  return {
    heightAt: (width, stretch) => {
      const position = (stretch - NARROWEST) / (WIDEST - NARROWEST);
      const em = widths.narrow + position * (widths.wide - widths.narrow);
      return (width / em) * glyphHeight;
    },
    fit: async (box) => {
      const { fontSize, stretch } = fitLine(box, widths, glyphHeight);
      const family = await familyAt(Math.floor(stretch));
      return () => {
        let { x } = box;
        const baseline = box.y + box.height - descent * fontSize;
        parts.forEach(({ text, weight, color }) => {
          setFont(ctx, weight, fontSize, family);
          ctx.fillStyle = color;
          ctx.fillText(text, x, baseline);
          x += ctx.measureText(text).width;
        });
      };
    },
  };
}
