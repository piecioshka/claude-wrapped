/** Ends of the width axis of the poster typeface, in percent. */
export const NARROWEST = 50;
export const WIDEST = 150;

interface Box {
  width: number;
  height: number;
}

/** Text width in em at both ends of the width axis. */
export interface AdvanceWidths {
  narrow: number;
  wide: number;
}

export interface Fit {
  fontSize: number;
  stretch: number;
  /** Printed width in px. */
  width: number;
}

/**
 * Picks the font size and letter width that make a line fill the box. The
 * advance widths of the typeface are linear along its width axis.
 */
export function fitLine(
  box: Box,
  { narrow, wide }: AdvanceWidths,
  glyphHeight: number,
): Fit {
  const fontSize = Math.min(box.height / glyphHeight, box.width / narrow);
  const position = (box.width / fontSize - narrow) / (wide - narrow);
  const reached = Math.min(1, position);
  return {
    fontSize,
    stretch: NARROWEST + reached * (WIDEST - NARROWEST),
    width: fontSize * (narrow + reached * (wide - narrow)),
  };
}

export interface FittedLine extends Fit {
  text: string;
}

/** One line, or one for each part when that covers more of the box. */
export function bestLines(
  box: Box,
  parts: string[],
  joint: string,
  measure: (text: string) => AdvanceWidths,
  glyphHeight: number,
): FittedLine[] {
  const [single, stacked] = [[parts.join(joint)], parts].map((texts) =>
    texts.map((text) => {
      const lineBox = { width: box.width, height: box.height / texts.length };
      return { text, ...fitLine(lineBox, measure(text), glyphHeight) };
    }),
  );
  const area = (lines: FittedLine[] = []) =>
    lines.reduce((sum, line) => sum + line.width * line.fontSize, 0);
  return (area(stacked) > area(single) ? stacked : single) ?? [];
}
