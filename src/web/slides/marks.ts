import type { ArchetypeId } from '../../shared/report.ts';

type Ink = 'ink' | 'accent' | 'paper';

/** A filled shape, or a line when it has a width. */
export interface MarkShape {
  ink: Ink;
  d: string;
  line?: number;
  round?: boolean;
}

export const MARK_SIZE = 400;

/** The rows of the sheet that each drawing covers. */
export const MARK_ROWS: Record<ArchetypeId, { top: number; bottom: number }> = {
  'night-owl': { top: 4, bottom: 396 },
  'early-bird': { top: 92, bottom: 372 },
  conductor: { top: 22, bottom: 398 },
  marathoner: { top: 84, bottom: 376 },
  explorer: { top: 30, bottom: 392 },
};

function disc(x: number, y: number, r: number): string {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

/** Two-ink drawings on a 400 x 400 sheet; `paper` cuts back to the field. */
export const MARKS: Record<ArchetypeId, MarkShape[]> = {
  // An owl with the moon behind it and a crescent in each eye.
  'night-owl': [
    { ink: 'accent', d: disc(268, 132, 128) },
    { ink: 'ink', d: 'M62 46L132 92H268L338 46V236A138 138 0 0 1 62 236Z' },
    { ink: 'paper', d: disc(137, 176, 58) },
    { ink: 'paper', d: disc(263, 176, 58) },
    {
      ink: 'ink',
      d: 'M150 136A42 42 0 1 0 176 190A34 34 0 1 1 150 136ZM276 136A42 42 0 1 0 302 190A34 34 0 1 1 276 136Z',
    },
    { ink: 'accent', d: 'M200 206L224 236L200 276L176 236Z' },
    {
      ink: 'paper',
      line: 8,
      d: 'M116 290q14 18 28 0M186 306q14 18 28 0M256 290q14 18 28 0M152 330q14 18 28 0M220 330q14 18 28 0',
    },
    { ink: 'ink', d: 'M10 378H390V396H10Z' },
    { ink: 'accent', line: 12, d: 'M160 366V386M240 366V386' },
  ],
  // A bird that beat the sun to the worm.
  'early-bird': [
    { ink: 'accent', d: 'M14 350A186 186 0 0 1 386 350Z' },
    { ink: 'ink', d: 'M0 350H400V372H0Z' },
    { ink: 'ink', line: 12, d: 'M168 300V352M212 300V352' },
    { ink: 'ink', d: 'M8 118L96 158A112 112 0 1 1 90 254L34 204L64 190Z' },
    { ink: 'ink', d: 'M276 128L384 158L290 176Z' },
    { ink: 'ink', d: 'M288 184L352 196L282 218Z' },
    { ink: 'ink', line: 12, d: 'M350 164q22 16 4 34t4 34t-2 30' },
    { ink: 'paper', d: disc(238, 150, 32) },
    { ink: 'ink', d: disc(248, 144, 14) },
    {
      ink: 'paper',
      d: 'M84 196C150 180 206 196 226 226C196 284 112 272 84 196Z',
    },
  ],
  // An octopus: one conductor, many arms at work.
  conductor: [
    { ink: 'accent', d: disc(200, 180, 158) },
    {
      ink: 'ink',
      line: 28,
      round: true,
      d: 'M140 216C96 262 34 240 38 168M260 216C304 262 366 240 362 168M150 226C130 306 50 322 22 276M250 226C270 306 350 322 378 276M172 232C176 330 110 366 62 346M228 232C224 330 290 366 338 346M192 236C196 320 186 372 146 384M208 236C204 320 214 372 254 384',
    },
    { ink: 'ink', line: 12, d: 'M44 190L10 52M356 190L390 52' },
    {
      ink: 'ink',
      d: 'M96 132A104 104 0 0 1 304 132C304 190 276 250 200 250S96 190 96 132Z',
    },
    { ink: 'paper', d: disc(156, 140, 36) },
    { ink: 'paper', d: disc(244, 140, 36) },
    { ink: 'ink', d: disc(164, 130, 15) },
    { ink: 'ink', d: disc(252, 130, 15) },
    { ink: 'paper', line: 8, d: 'M180 190q20 18 40 0' },
    { ink: 'paper', d: 'M200 238L162 218V260ZM200 238L238 218V260Z' },
  ],
  // A tortoise in a headband: never fast, always on the way.
  marathoner: [
    { ink: 'accent', d: 'M0 84H400V116H0ZM0 150H400V182H0ZM0 216H400V248H0Z' },
    {
      ink: 'ink',
      line: 44,
      round: true,
      d: 'M76 290L52 338M112 290L130 338M196 290L178 338M234 290L262 338M248 280L322 190',
    },
    { ink: 'ink', line: 12, d: 'M300 124L246 98M300 126L240 132' },
    { ink: 'ink', d: disc(338, 152, 54) },
    { ink: 'paper', line: 16, d: 'M280 134L396 112' },
    { ink: 'paper', d: disc(354, 158, 21) },
    { ink: 'ink', d: disc(360, 153, 9) },
    { ink: 'paper', line: 8, d: 'M338 188q18 8 36 -4' },
    { ink: 'ink', d: 'M0 300L22 264A134 134 0 0 1 290 264L300 302H30Z' },
    {
      ink: 'paper',
      line: 8,
      d: 'M20 264H292M116 188L156 160L196 188V230L156 258L116 230ZM116 230L74 262M196 230L238 262M116 188L60 170M196 188L252 170M156 160V126',
    },
    { ink: 'ink', d: 'M0 358H400V376H0Z' },
  ],
  // A cat in a box, because it had to see inside.
  explorer: [
    { ink: 'ink', d: 'M92 30L150 78H250L308 30V270H92Z' },
    { ink: 'paper', d: disc(152, 144, 42) },
    { ink: 'paper', d: disc(248, 144, 42) },
    {
      ink: 'ink',
      d: 'M164 108a14 36 0 0 1 0 72a14 36 0 0 1 0 -72ZM260 108a14 36 0 0 1 0 72a14 36 0 0 1 0 -72Z',
    },
    { ink: 'accent', d: 'M182 188H218L200 208Z' },
    {
      ink: 'paper',
      line: 8,
      d: 'M92 190L136 196M92 216L136 212M308 190L264 196M308 216L264 212',
    },
    {
      ink: 'accent',
      d: 'M52 236H348V392H52ZM58 236L6 182L34 158L106 236ZM342 236L394 182L366 158L294 236Z',
    },
    {
      ink: 'ink',
      d: 'M106 222H162V262A28 28 0 0 1 106 262ZM238 222H294V262A28 28 0 0 1 238 262Z',
    },
    {
      ink: 'paper',
      line: 8,
      d: 'M126 264V288M144 264V288M258 264V288M274 264V288M284 374V330M270 344L284 328L298 344M318 374V330M304 344L318 328L332 344M262 376H340',
    },
  ],
};
