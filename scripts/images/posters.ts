import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { APP } from '../../src/shared/app.ts';
import type { ArchetypeId } from '../../src/shared/report.ts';
import {
  fitLine,
  NARROWEST,
  WIDEST,
  type AdvanceWidths,
} from '../../src/web/components/fit.ts';
import { en } from '../../src/web/i18n/en.ts';
import { MARK_ROWS, MARK_SIZE, MARKS } from '../../src/web/slides/marks.ts';

const FONT = '../../node_modules/@fontsource-variable/anybody/files/';
const TOKENS = '../../src/web/styles/tokens.css';
const PROBE_SIZE = 100;
// Cap height and descender of the typeface, in em.
const CAPITALS = 0.7;

export interface Size {
  width: number;
  height: number;
}

interface Box extends Size {
  x: number;
  y: number;
}

interface Panel {
  id: ArchetypeId;
  paper: string;
  ink: string;
  accent: string;
}

/** Every animal gets a poster of its own colors from the app. */
const PANELS: Panel[] = [
  {
    id: 'night-owl',
    paper: 'ultramarine',
    ink: 'marigold',
    accent: 'vermilion',
  },
  { id: 'early-bird', paper: 'sky', ink: 'ultramarine', accent: 'vermilion' },
  { id: 'conductor', paper: 'wine', ink: 'rose', accent: 'vermilion' },
  { id: 'marathoner', paper: 'mint', ink: 'bottle', accent: 'marigold' },
  { id: 'explorer', paper: 'rose', ink: 'night', accent: 'marigold' },
];

async function styles(): Promise<string> {
  const read = (path: string) => readFile(new URL(path, import.meta.url));
  const font = await read(`${FONT}anybody-latin-wdth-normal.woff2`);
  return `${(await read(TOKENS)).toString()}
    @font-face {
      font-family: 'Anybody Variable';
      font-weight: 100 900;
      font-stretch: 50% 150%;
      src: url(data:font/woff2;base64,${font.toString('base64')});
    }
    body { margin: 0; }
    svg { display: block; font-family: var(--font-sans); font-weight: 900; }`;
}

/** Text width in em at both ends of the width axis. */
async function measure(page: Page, text: string): Promise<AdvanceWidths> {
  const probes = [NARROWEST, WIDEST].map(
    (stretch) =>
      `<text font-size="${PROBE_SIZE}" font-stretch="${stretch}%">${text}</text>`,
  );
  await page.setContent(
    `<style>${await styles()}</style><svg>${probes.join('')}</svg>`,
  );
  await page.evaluate(() => document.fonts.ready);
  const [narrow = 1, wide = 1] = await page
    .locator('text')
    .evaluateAll((items) =>
      items.map((item) =>
        item instanceof SVGTextElement ? item.getComputedTextLength() : 0,
      ),
    );
  return { narrow: narrow / PROBE_SIZE, wide: wide / PROBE_SIZE };
}

/** A line stretched until its capitals fill the box. */
async function line(
  page: Page,
  text: string,
  box: Box,
  color: string,
): Promise<string> {
  const { fontSize, stretch } = fitLine(
    box,
    await measure(page, text),
    CAPITALS,
  );
  return `<text x="${box.x}" y="${box.y + box.height}" font-size="${fontSize}" font-stretch="${stretch}%" fill="var(--${color})">${text}</text>`;
}

function animal(panel: Panel, box: Box): string {
  const { top, bottom } = MARK_ROWS[panel.id];
  const scale = Math.min(box.width / MARK_SIZE, box.height / (bottom - top));
  const x = box.x + (box.width - MARK_SIZE * scale) / 2;
  const y = box.y + box.height - bottom * scale;
  const shapes = MARKS[panel.id].map(({ ink, d, line: width, round }) => {
    const color = `var(--${panel[ink]})`;
    const cap = round ? 'round' : 'butt';
    return width
      ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}"/>`
      : `<path d="${d}" fill="${color}"/>`;
  });
  return `<g transform="translate(${x} ${y}) scale(${scale})">${shapes.join('')}</g>`;
}

function field({ x, y, width, height }: Box, color: string): string {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="var(--${color})"/>`;
}

async function print(
  page: Page,
  { width, height }: Size,
  shapes: string[],
  path: string,
): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<style>${await styles()}</style><svg width="${width}" height="${height}">${shapes.join('')}</svg>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path });
}

/** The five animals side by side, each with its name. */
export async function printAnimals(page: Page, path: string): Promise<void> {
  const size = { width: 2000, height: 560 };
  const width = size.width / PANELS.length;
  const shapes: string[] = [];
  for (const [index, panel] of PANELS.entries()) {
    const x = index * width;
    const inner = { x: x + 36, width: width - 72 };
    const name = en[`archetype.${panel.id}.name`];
    shapes.push(
      field({ x, y: 0, width, height: size.height }, panel.paper),
      animal(panel, { ...inner, y: 50, height: 350 }),
      await line(page, name, { ...inner, y: 450, height: 56 }, panel.ink),
    );
  }
  await print(page, size, shapes, path);
}

/** The banner of the repository, also the preview of a shared link. */
export async function printBanner(page: Page, path: string): Promise<void> {
  const size = { width: 2560, height: 1280 };
  const column = { x: 160, width: size.width - 320 };
  const horizon = 730;
  const width = size.width / PANELS.length;
  const text = [
    await line(
      page,
      APP.name,
      { ...column, y: 130, height: 270 },
      'ultramarine',
    ),
    await line(
      page,
      'Which Claude Code animal are you?',
      { ...column, y: 560, height: 85 },
      'ultramarine',
    ),
  ];
  const animals = PANELS.flatMap((panel, index) => {
    const x = index * width;
    return [
      field(
        { x, y: horizon, width, height: size.height - horizon },
        panel.paper,
      ),
      animal(panel, { x: x + 70, width: width - 140, y: 800, height: 370 }),
    ];
  });
  await print(
    page,
    size,
    [field({ x: 0, y: 0, ...size }, 'marigold'), ...text, ...animals],
    path,
  );
}
