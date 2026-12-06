import type { ArchetypeId } from '../../shared/report.ts';
import { NARROWEST, WIDEST } from '../components/fit.ts';
import { MARK_ROWS, MARK_SIZE, MARKS } from '../slides/marks.ts';
import type { CardModel } from './card-model.ts';
import { setLine, type Box, type Line, type Part } from './card-type.ts';

const WIDTH = 1080;
const HEIGHT = 1920;
const COLUMN = { x: 56, width: WIDTH - 112 };
const TITLE_HEIGHT = 70;
const INVITATION_HEIGHT = 26;
const COMMAND_HEIGHT = 52;
/** Between the year and the captions next to it. */
const BAND_GAP = 36;

interface Layout {
  title: Box;
  field: { top: number; bottom: number };
  invitation: Box;
  command: Box;
}

/**
 * The year shows half of its height at each edge; the captions and the field
 * take everything between, so the numbers get the room.
 */
function layoutFor(band: number): Layout {
  const title = { ...COLUMN, y: band + BAND_GAP, height: TITLE_HEIGHT };
  const command = {
    ...COLUMN,
    y: HEIGHT - band - BAND_GAP - COMMAND_HEIGHT,
    height: COMMAND_HEIGHT,
  };
  const invitation = {
    ...COLUMN,
    y: command.y - 28 - INVITATION_HEIGHT,
    height: INVITATION_HEIGHT,
  };
  return {
    title,
    field: { top: title.y + TITLE_HEIGHT + 24, bottom: invitation.y - 28 },
    invitation,
    command,
  };
}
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

/**
 * The year, in its widest letters so it stays low, leaves at the bottom edge
 * and comes back at the top one; each edge shows half of it.
 */
async function wrapYear(ctx: Context, year: string, inks: Inks) {
  const line = await setLine(ctx, [bold(year, inks.accent)]);
  const height = line.heightAt(WIDTH, WIDEST);
  const band = height / 2;
  const box = { x: 0, y: band - height, width: WIDTH, height };
  return {
    band,
    prints: [line.fit(box), line.fit({ ...box, y: HEIGHT - band })],
  };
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
async function setRows(
  ctx: Context,
  model: CardModel,
  inks: Inks,
  bottom: number,
) {
  const prints: Promise<Print>[] = [];
  const rows = await Promise.all(
    cardRows(model, inks).map(async ({ parts, small }) => {
      const line = await setLine(ctx, parts, '0');
      return small
        ? { line, height: SMALLEST_ROW, gap: DATES_GAP }
        : { line, height: rowHeight(line), gap: { above: 0, below: 0 } };
    }),
  );
  let y = bottom - 6;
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
  { top: fieldTop, bottom }: { top: number; bottom: number },
  inks: Inks,
) {
  const line = await setLine(ctx, [bold(text, inks.ink)]);
  const top = fieldTop + 36;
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

function paintGround(ctx: Context, inks: Inks, field: Layout['field']): void {
  ctx.fillStyle = inks.ink;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = inks.paper;
  ctx.fillRect(0, field.top, WIDTH, field.bottom - field.top);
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
  const year = await wrapYear(ctx, model.year, inks);
  const { title, field, invitation, command } = layoutFor(year.band);
  const rows = await setRows(ctx, model, inks, field.bottom);
  const caption = async (text: string, box: Box, gauge?: string) =>
    (await setLine(ctx, [bold(text, inks.paper)], gauge)).fit(box);
  const prints = await Promise.all([
    ...year.prints,
    ...rows.prints,
    setHero(ctx, model.hero, { top: field.top, bottom: rows.top - 40 }, inks),
    caption(model.title, title),
    caption(model.invitation, invitation, '0'),
    caption(model.command, command),
  ]);
  paintGround(ctx, inks, field);
  prints.forEach((print) => print());
}
