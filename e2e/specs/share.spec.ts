import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { expect, test, type Download, type Page } from '@playwright/test';

const PNG_SIZE_OFFSET = 16;
const GIF_SIZE_OFFSET = 6;
const SAVED = process.env.E2E_SAVE_DIR;

function watchErrors(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  return problems;
}

async function openStory(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.story')).toBeVisible();
}

/** Reads a download; with E2E_SAVE_DIR it also keeps a copy to look at. */
async function bytesOf(download: Download): Promise<Buffer> {
  const path = await download.path();
  if (SAVED) {
    await mkdir(SAVED, { recursive: true });
    await copyFile(path, `${SAVED}/${download.suggestedFilename()}`);
  }
  return readFile(path);
}

async function share(page: Page, format: string): Promise<Buffer> {
  const download = page.waitForEvent('download', { timeout: 120_000 });
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('button', { name: format }).click();
  const file = await download;
  return bytesOf(file).then((bytes) => {
    expect(file.suggestedFilename()).toMatch(/^claude-wrapped-2026/);
    return bytes;
  });
}

test('saves the card as a PNG of 1080 x 1920 px from the last slide', async ({
  page,
}) => {
  const problems = watchErrors(page);
  await openStory(page);
  await page.keyboard.press('End');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('button', { name: 'This slide (PNG)' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('claude-wrapped-2026-card.png');
  const png = await bytesOf(file);
  expect(png.readUInt32BE(PNG_SIZE_OFFSET)).toBe(1080);
  expect(png.readUInt32BE(PNG_SIZE_OFFSET + 4)).toBe(1920);
  expect(problems).toEqual([]);
});

test('stays on the card while its controls are used', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 700 });
  await openStory(page);
  await page.keyboard.press('End');
  await page.locator('.share-card').click({ position: { x: 5, y: 100 } });
  await expect(page.locator('.story-on-share')).toBeVisible();
});

test('keeps project names hidden until the switch below the story', async ({
  page,
}) => {
  await openStory(page);
  const toggle = page.getByRole('button', { name: 'Project names' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Projects' })).toHaveCount(0);
  await page.keyboard.press('End');
  const card = page.getByRole('img', { name: 'Preview of the card' });
  await expect(card).toHaveAccessibleDescription(/Night owl/);
  await expect(card).not.toHaveAccessibleDescription(/mostly on/);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(card).toHaveAccessibleDescription(/mostly on api, web/);
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Project names' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('saves the slide on screen as a PNG', async ({ page }) => {
  const problems = watchErrors(page);
  await openStory(page);
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('button', { name: 'This slide (PNG)' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('claude-wrapped-2026-activity.png');
  const png = await bytesOf(file);
  expect(png.readUInt32BE(PNG_SIZE_OFFSET)).toBe(1080);
  expect(png.readUInt32BE(PNG_SIZE_OFFSET + 4)).toBe(1920);
  expect(problems).toEqual([]);
});

test('saves the story as a GIF', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = watchErrors(page);
  await openStory(page);
  const gif = await share(page, 'Animation (GIF)');
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(gif.readUInt16LE(GIF_SIZE_OFFSET)).toBe(540);
  expect(gif.readUInt16LE(GIF_SIZE_OFFSET + 2)).toBe(960);
  await expect(page.getByRole('button', { name: 'Share' })).toBeEnabled();
  expect(problems).toEqual([]);
});

test('saves the story as an MP4 video', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = watchErrors(page);
  await openStory(page);
  const video = await share(page, 'Video (MP4)');
  expect(video.subarray(4, 8).toString('latin1')).toBe('ftyp');
  expect(problems).toEqual([]);
});

test.describe('with clipboard access', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('copies the card as a PNG of 1080 x 1920 px', async ({ page }) => {
    const problems = watchErrors(page);
    await openStory(page);
    await page.keyboard.press('End');
    await page.getByRole('button', { name: 'Share' }).click();
    await page.getByRole('button', { name: 'Copy this slide' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: /copied/ }),
    ).toHaveText('Picture copied. Paste it where you share.');
    const size = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      const blob = await item?.getType('image/png');
      const bitmap = await createImageBitmap(blob ?? new Blob());
      return [bitmap.width, bitmap.height];
    });
    expect(size).toEqual([1080, 1920]);
    expect(problems).toEqual([]);
  });
});

test('opens the share menu with S and lists it among the shortcuts', async ({
  page,
}) => {
  await openStory(page);
  const first = page.getByRole('button', { name: 'Video (MP4)' });
  await page.keyboard.press('s');
  await expect(first).toBeVisible();
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(first).toBeHidden();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog')).toContainText('Open the share menu');
  await page.keyboard.press('s');
  await expect(first).toBeHidden();
});
