import type { ArchetypeId } from '../../shared/report.ts';
import { NARROWEST, WIDEST } from '../components/fit.ts';
import { MARK_ROWS, MARK_SIZE, MARKS } from '../slides/marks.ts';
import type { CardModel } from './card-model.ts';
import { setLine, type Box, type Line, type Part } from './card-type.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const COLUMN = { x: 56, width: WIDTH - 112 };
// Phone stories put their own controls above 250 and below 1580 px, so only the
// giant year, which the title repeats, reaches out there.
const TITLE = { ...COLUMN, y: 250, height: 70 };
const FIELD = { top: 344, bottom: 1440 };
const INVITATION = { ...COLUMN, y: 1468, height: 26 };
const COMMAND = { ...COLUMN, y: 1522, height: 52 };
const YEAR_BASELINE = 208;
const ROW_HEIGHT = 50;
const SMALLEST_ROW = 26;
/** Leaves the animal its room when the numbers are short. */
const TALLEST_ROW = 76;
/** Keeps the dates closer to the numbers below them than to those above. */
const DATES_GAP = { above: 20, below: 6 };

type Context = CanvasRenderingContext2D;
type Print = () => void;

function readInks() {
  const tokens = getComputedStyle(document.documentElement);
  const read = (name: string) => tokens.getPropertyValue(name).trim();
  return {
    paper: read('--ultramarine'),
    ink: read('--marigold'),
    accent: read('--vermilion'),
    label: read('--sky'),
  };
}
type Inks = ReturnType<typeof readInks>;

function bold(text: string, color: string): Part {
  return { text, weight: 900, color };
}

function drawMark(ctx: Context, id: ArchetypeId, box: Box, inks: Inks): void {
  const { top, bottom } = MARK_ROWS[id];
  const scale = Math.min(box.height / (bottom - top), box.width / MARK_SIZE);
  ctx.save();
  ctx.translate(
    (WIDTH - MARK_SIZE * scale) / 2,
    box.y + (box.height - (top + bottom) * scale) / 2,
  );
  ctx.scale(scale, scale);
  MARKS[id].forEach(({ ink, d, line = 0, round }) => {
    const path = new Path2D(d);
    ctx.fillStyle = inks[ink];
    ctx.strokeStyle = inks[ink];
    ctx.lineWidth = line;
    ctx.lineCap = round ? 'round' : 'butt';
    if (line) {
      ctx.stroke(path);
    } else {
      ctx.fill(path);
    }
  });
  ctx.restore();
}

/** The year leaves at the bottom edge and comes back at the top one. */
async function wrapYear(ctx: Context, year: string, inks: Inks) {
  const line = await setLine(ctx, [bold(year, inks.accent)]);
  const height = line.heightAt(WIDTH, NARROWEST);
  const box = { x: 0, y: YEAR_BASELINE - height, width: WIDTH, height };
  return [line.fit(box), line.fit({ ...box, y: box.y + HEIGHT })];
}

/** Short lines grow towards the full column, long ones stay legible. */
function rowHeight(line: Line): number {
  const filled = Math.min(TALLEST_ROW, line.heightAt(COLUMN.width, WIDEST));
  const longest = line.heightAt(COLUMN.width, 80);
  return Math.max(
    SMALLEST_ROW,
    Math.min(longest, Math.max(ROW_HEIGHT, filled)),
  );
}

interface Row {
  parts: Part[];
  /** Dates stay small, whatever room they have. */
  small?: boolean;
}

function cardRows(model: CardModel, inks: Inks): Row[] {
  const label = (text: string) => ({ text, weight: 700, color: inks.label });
  const rows = model.groups.flatMap(({ dates, stats }): Row[] => [
    ...(dates === null ? [] : [{ parts: [label(dates)], small: true }]),
    ...stats.map((stat) => ({
      parts: [bold(`${stat.value} `, inks.ink), label(stat.label)],
    })),
  ]);
  const projects = [
    label(`${model.projectsLabel} `),
    bold(model.projects.join(', '), inks.ink),
  ];
  return model.projects.length > 0 ? [...rows, { parts: projects }] : rows;
}

/** Sets the numbers from the bottom of the field up; returns where they start. */
async function setRows(ctx: Context, model: CardModel, inks: Inks) {
  const prints: Promise<Print>[] = [];
  const rows = await Promise.all(
    cardRows(model, inks).map(async ({ parts, small }) => {
      const line = await setLine(ctx, parts, '0');
      return small
        ? { line, height: SMALLEST_ROW, gap: DATES_GAP }
        : { line, height: rowHeight(line), gap: { above: 0, below: 0 } };
    }),
  );
  let y = FIELD.bottom - 6;
  rows.reverse().forEach(({ line, height, gap }) => {
    // Room for descenders, which grow with the letters.
    y -= height * 1.36 + 13 + gap.below;
    prints.push(line.fit({ ...COLUMN, y, height }));
    y -= gap.above;
  });
  return { prints, top: y };
}

/** The hero takes all the room that the numbers leave. */
async function setHero(
  ctx: Context,
  { text, mark }: CardModel['hero'],
  bottom: number,
  inks: Inks,
) {
  const line = await setLine(ctx, [bold(text, inks.ink)]);
  const top = FIELD.top + 36;
  const height = mark
    ? Math.max(150, line.heightAt(COLUMN.width, WIDEST))
    : Math.min(bottom - top, line.heightAt(COLUMN.width, NARROWEST));
  const y = mark ? bottom - height : (top + bottom - height) / 2;
  const name = await line.fit({ ...COLUMN, y, height });
  return () => {
    name();
    if (mark) {
      drawMark(ctx, mark, { ...COLUMN, y: top, height: y - 28 - top }, inks);
    }
  };
}

/** Prints the card on a canvas of 1080 x 1920 px. */
export async function drawCard(
  canvas: HTMLCanvasElement,
  model: CardModel,
): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('The canvas has no 2d context');
  }
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const inks = readInks();
  const rows = await setRows(ctx, model, inks);
  const caption = async (text: string, box: Box, gauge?: string) =>
    (await setLine(ctx, [bold(text, inks.paper)], gauge)).fit(box);
  const prints = await Promise.all([
    ...(await wrapYear(ctx, model.year, inks)),
    ...rows.prints,
    setHero(ctx, model.hero, rows.top - 40, inks),
    caption(model.title, TITLE),
    caption(model.invitation, INVITATION, '0'),
    caption(model.command, COMMAND),
  ]);
  ctx.fillStyle = inks.ink;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = inks.paper;
  ctx.fillRect(0, FIELD.top, WIDTH, FIELD.bottom - FIELD.top);
  prints.forEach((print) => print());
}
