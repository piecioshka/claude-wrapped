import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium, type Browser, type Page } from '@playwright/test';
import { createApp } from '../src/server/app.ts';
import { printAnimals, printBanner } from './images/posters.ts';
import { REPORT } from './images/report.ts';

const run = promisify(execFile);
const path = (name: string) =>
  fileURLToPath(new URL(`../${name}`, import.meta.url));

const FRAMES = path('tmp/images');
const TOPBAR = 56;
/** The player and share bar below the story. */
const BAR = 56;
const SLIDES = [
  'intro',
  'activity',
  'tokens',
  'model',
  'tools',
  'hours',
  'streak',
  'archetype',
  'share',
];
const SCREENSHOTS = ['hours', 'streak', 'archetype'];

const FPS = 20;
const FRAME_MS = 1000 / FPS;
const SLIDE_FRAMES = 44;
/** The animal and the card get more time than the numbers. */
const LONG_FRAMES = 64;
const LONG_SLIDES = ['archetype', 'share'];
/** The first slide starts printed, so the demo never opens on an empty page. */
const SKIPPED_FRAMES = 8;
const POSTER_SLIDE = 'tokens';

async function openStory(
  browser: Browser,
  url: string,
  size: { width: number; height: number },
  reducedMotion: 'reduce' | 'no-preference',
): Promise<Page> {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height + TOPBAR + BAR },
    colorScheme: 'light',
    timezoneId: 'UTC',
    reducedMotion,
    deviceScaleFactor: reducedMotion === 'reduce' ? 1 : 2,
  });
  if (reducedMotion === 'no-preference') {
    await page.clock.install({ time: new Date(REPORT.generatedAt) });
    await page.clock.pauseAt(new Date(Date.parse(REPORT.generatedAt) + 1000));
  }
  await page.goto(url);
  await page.locator('.story').waitFor();
  return page;
}

async function compress(file: string): Promise<void> {
  await run('pngquant', ['--force', '--ext', '.png', '--strip', '128', file]);
}

async function saveCard(page: Page): Promise<void> {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('button', { name: 'This slide (PNG)' }).click();
  const card = path('docs/screenshots/card.png');
  await (await download).saveAs(card);
  await compress(card);
}

async function printScreenshots(browser: Browser, url: string): Promise<void> {
  const size = { width: 540, height: 960 };
  const page = await openStory(browser, url, size, 'reduce');
  for (const id of SLIDES) {
    const story = page.locator(`.story-on-${id}`);
    await story.waitFor();
    if (SCREENSHOTS.includes(id)) {
      const file = path(`docs/screenshots/${id}.png`);
      await story.screenshot({ path: file });
      await compress(file);
    }
    await page.keyboard.press('ArrowRight');
  }
  await saveCard(page);
  await page.close();
}

/** Moves the CSS animations along with the stopped clock of the page. */
async function step(page: Page, frame: number, frames: number): Promise<void> {
  await page.clock.runFor(FRAME_MS);
  await page.evaluate(
    ({ time, progress }) => {
      document.getAnimations().forEach((animation) => {
        animation.pause();
        const fills =
          animation instanceof CSSAnimation &&
          animation.animationName === 'story-fill';
        animation.currentTime = fills ? progress * 6000 : time;
      });
    },
    { time: frame * FRAME_MS, progress: frame / frames },
  );
}

/** Adds the frames of one slide after the `count` frames saved so far. */
async function recordSlide(
  page: Page,
  id: string,
  count: number,
): Promise<number> {
  const story = page.locator(`.story-on-${id}`);
  const frames = LONG_SLIDES.includes(id) ? LONG_FRAMES : SLIDE_FRAMES;
  const skipped = id === 'intro' ? SKIPPED_FRAMES : 0;
  for (let frame = 1; frame <= frames; frame += 1) {
    await step(page, frame, frames);
    if (frame > skipped) {
      const name = String(count + frame - skipped).padStart(4, '0');
      await story.screenshot({ path: `${FRAMES}/${name}.png`, scale: 'css' });
    }
  }
  return count + frames - skipped;
}

async function recordDemo(browser: Browser, url: string): Promise<void> {
  const size = { width: 450, height: 800 };
  const page = await openStory(browser, url, size, 'no-preference');
  let count = 0;
  for (const id of SLIDES) {
    count = await recordSlide(page, id, count);
    if (id === POSTER_SLIDE) {
      await page.locator('.story').screenshot({
        path: path('docs/demo-poster.png'),
      });
    }
    await page.keyboard.press('ArrowRight');
  }
  await page.close();
  await encodeDemo();
}

async function encodeDemo(): Promise<void> {
  const demo = path('docs/demo.gif');
  await run('ffmpeg', [
    ...['-y', '-v', 'error', '-framerate', String(FPS)],
    ...['-i', `${FRAMES}/%04d.png`, '-filter_complex'],
    'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    demo,
  ]);
  await run('gifsicle', ['-O3', '--batch', demo]);
  await compress(path('docs/demo-poster.png'));
}

async function printPosters(browser: Browser): Promise<void> {
  const page = await browser.newPage();
  const posters = { animals: printAnimals, banner: printBanner };
  for (const [name, printPoster] of Object.entries(posters)) {
    const file = path(`docs/${name}.png`);
    await printPoster(page, file);
    await compress(file);
  }
  await page.close();
}

await rm(FRAMES, { recursive: true, force: true });
await mkdir(FRAMES, { recursive: true });
await mkdir(path('docs/screenshots'), { recursive: true });
const server = createApp({
  webRoot: path('dist/web'),
  getState: () => ({ status: 'ready', report: REPORT }),
  refresh: () => undefined,
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = server.address();
const port = typeof address === 'object' && address ? address.port : 0;
const url = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
try {
  await printPosters(browser);
  await printScreenshots(browser, url);
  await recordDemo(browser, url);
} finally {
  await browser.close();
  server.close();
}
