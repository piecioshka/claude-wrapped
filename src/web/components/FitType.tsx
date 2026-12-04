import { useEffect, useRef, useState } from 'react';
import {
  bestLines,
  NARROWEST,
  WIDEST,
  type AdvanceWidths,
  type FittedLine,
} from './fit.ts';

// Share of the font size that a line takes above and below its baseline.
const DIGITS = { ascent: 0.69, descent: 0.01 };
const DIGITS_WITH_COMMA = { ascent: 0.69, descent: 0.17 };
const WORDS = { ascent: 0.83, descent: 0.24 };
const PROBE_SIZE = 100;

interface FitTypeProps {
  /** Text that may break into one line for each part on a tall sheet. */
  parts: string[];
  joint?: string;
  /** 0..1, how far the letters have stretched to their final width. */
  progress: number;
  /** What a line shows right now, while a number counts up. */
  printed?: (line: string) => string;
  /** Where the type stands when it cannot fill the height. */
  anchor?: 'top' | 'bottom';
}

interface Layout {
  height: number;
  lines: FittedLine[];
}

function metricsOf(text: string) {
  if (/\p{L}/u.test(text)) {
    return WORDS;
  }
  return text.includes(',') ? DIGITS_WITH_COMMA : DIGITS;
}

function measureIn(svg: SVGSVGElement, text: string): AdvanceWidths {
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  probe.textContent = text;
  probe.setAttribute('font-size', String(PROBE_SIZE));
  svg.append(probe);
  const widthAt = (stretch: number) => {
    probe.setAttribute('font-stretch', `${stretch}%`);
    return probe.getComputedTextLength() / PROBE_SIZE;
  };
  const widths = { narrow: widthAt(NARROWEST), wide: widthAt(WIDEST) };
  probe.remove();
  return widths;
}

/** Poster type that stretches until it fills its box. */
export function FitType({
  parts,
  joint = ' ',
  progress,
  printed = (line) => line,
  anchor = 'bottom',
}: FitTypeProps) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const text = parts.join(joint);
  const { ascent, descent } = metricsOf(text);
  const lineHeight = ascent + descent;
  // Parts are a new array on every render; their text is what matters.
  const key = JSON.stringify(parts);

  useEffect(() => {
    const box = boxRef.current;
    const svg = svgRef.current;
    if (!box || !svg) {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      const size = { width: box.clientWidth, height: box.clientHeight };
      if (size.width > 0 && size.height > 0) {
        const pieces: string[] = JSON.parse(key);
        const measure = (line: string) => measureIn(svg, line);
        setLayout({
          height: size.height,
          lines: bestLines(size, pieces, joint, measure, lineHeight),
        });
      }
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [key, joint, lineHeight]);

  const lines = layout?.lines ?? [
    { text, fontSize: 0, stretch: NARROWEST, width: 0 },
  ];
  const used = lines.reduce((sum, line) => sum + line.fontSize, 0) * lineHeight;
  const start = anchor === 'top' ? 0 : (layout?.height ?? 0) - used;
  return (
    <span className={`fit-type fit-type-${text.length}`} ref={boxRef}>
      <span className="visually-hidden">{text}</span>
      <svg className="fit-type-print" ref={svgRef} aria-hidden="true">
        {lines.map((line, index) => {
          const above = lines
            .slice(0, index)
            .reduce((sum, { fontSize }) => sum + fontSize * lineHeight, start);
          return (
            <text
              key={line.text}
              y={above + line.fontSize * ascent}
              fontSize={line.fontSize}
              fontStretch={`${NARROWEST + (line.stretch - NARROWEST) * progress}%`}
            >
              {printed(line.text)}
            </text>
          );
        })}
      </svg>
    </span>
  );
}
