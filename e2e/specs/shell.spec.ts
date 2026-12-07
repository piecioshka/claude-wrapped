import { APP } from '../../src/shared/app.ts';
import { expect, test, type Page } from '@playwright/test';

const SLIDE_MS = 6000;
const INTRO = 'Your 2026 with Claude Code';
const ACTIVITY = /^\d+ sessions \d+ active days$/;

async function openStory(page: Page): Promise<void> {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 2, name: INTRO }),
  ).toBeVisible();
}

async function expectSlide(page: Page, title: string | RegExp): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 2, name: title }),
  ).toBeVisible();
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    page:
      document.documentElement.scrollHeight -
      document.documentElement.clientHeight,
    horizontal:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  }));
  expect(overflow).toEqual({ page: 0, horizontal: 0 });
}

async function clickStage(page: Page, side: 'left' | 'right'): Promise<void> {
  const stage = await page.locator('.story-stage').boundingBox();
  if (!stage) {
    throw new Error('no stage');
  }
  const x = side === 'left' ? stage.x + 10 : stage.x + stage.width - 10;
  await page.mouse.click(x, stage.y + stage.height / 2);
}

test.describe('topbar', () => {
  test('is 56 px tall with the controls in the agreed order', async ({
    page,
  }) => {
    await openStory(page);
    const topbar = page.locator('.topbar');
    expect((await topbar.boundingBox())?.height).toBe(56);
    await expect(page.locator('h1')).toHaveText('Claude Wrapped');
    const labels = await page
      .locator('.topbar-actions > :is(button, a)')
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute('aria-label')),
      );
    expect(labels.shift()).toMatch(
      /^Refresh data \(read \d{4}-\d\d-\d\d \d\d:\d\d\)$/,
    );
    expect(labels).toEqual([
      'Language: English. Switch to Polski',
      'Switch to dark theme',
      'Claude Wrapped on GitHub',
    ]);
    await expect(
      page.getByRole('link', { name: 'Claude Wrapped on GitHub' }),
    ).toHaveAttribute('href', APP.repositoryUrl);
  });

  test('saves the theme and the language', async ({ page }) => {
    await openStory(page);
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: /^Language: English/ }).click();
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Twój rok 2026 z Claude Code',
      }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    expect(
      await page.evaluate(() => localStorage.getItem('claude-wrapped:lang')),
    ).toBe('pl');
  });

  test('refreshes without leaving the story', async ({ page }) => {
    await openStory(page);
    const refresh = page
      .getByRole('banner')
      .getByRole('button', { name: /^Refresh data/ });
    const posted = page.waitForRequest(
      (request) =>
        request.url().endsWith('/api/refresh') && request.method() === 'POST',
    );
    await refresh.click();
    await posted;
    await expect(
      page.getByRole('heading', { level: 2, name: INTRO }),
    ).toBeVisible();
    await expect(refresh).toBeEnabled();
  });
});

test.describe('story player', () => {
  test('advances by itself and can be paused', async ({ page }) => {
    await page.clock.install();
    await openStory(page);
    await page.clock.fastForward(SLIDE_MS + 100);
    await expect(
      page.getByRole('heading', { level: 2, name: ACTIVITY }),
    ).toBeVisible();
    await page.keyboard.press('Home');
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await page.clock.fastForward(SLIDE_MS * 3);
    await expect(
      page.getByRole('heading', { level: 2, name: INTRO }),
    ).toBeVisible();
  });

  test('moves with arrow keys, clicks and the shortcuts dialog', async ({
    page,
  }) => {
    await openStory(page);
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expectSlide(page, ACTIVITY);
    await clickStage(page, 'left');
    await expectSlide(page, INTRO);
    await clickStage(page, 'right');
    await expectSlide(page, ACTIVITY);

    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('layout', () => {
  test('on a phone the story fills the viewport below the topbar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 700 });
    await openStory(page);
    const story = await page.locator('.story').boundingBox();
    expect(story).toEqual({ x: 0, y: 56, width: 400, height: 588 });
    const bar = await page.locator('.story-bar').boundingBox();
    expect(bar).toEqual({ x: 0, y: 644, width: 400, height: 56 });
    await expectNoPageOverflow(page);
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    test(`on a ${size.width}x${size.height} screen the story is a centered phone-shaped frame`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openStory(page);
      const story = await page.locator('.story').boundingBox();
      if (!story) {
        throw new Error('no story');
      }
      const gap = 24;
      const barHeight = 56;
      expect(story.y).toBe(56 + gap);
      expect(story.height).toBe(size.height - 56 - 2 * gap - barHeight);
      expect(story.width).toBeCloseTo((story.height * 9) / 16, 0);
      expect(story.x + story.width / 2).toBeCloseTo(size.width / 2, 0);
      const bar = await page.locator('.story-bar').boundingBox();
      expect(bar).toEqual({
        x: story.x,
        y: story.y + story.height,
        width: story.width,
        height: barHeight,
      });
      await expectNoPageOverflow(page);
    });
  }

  test('has no console errors, so the CSP lets the whole shell load', async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        problems.push(message.text());
      }
    });
    await openStory(page);
    expect(problems).toEqual([]);
  });
});
