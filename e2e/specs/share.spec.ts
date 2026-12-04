import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const PNG_SIZE_OFFSET = 16;

test('saves the card as a PNG of 1080 x 1920 px', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  await page.goto('/');
  await expect(page.locator('.story')).toBeVisible();
  await page.keyboard.press('End');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('claude-wrapped-2026.png');
  const png = await readFile(await file.path());
  expect(png.readUInt32BE(PNG_SIZE_OFFSET)).toBe(1080);
  expect(png.readUInt32BE(PNG_SIZE_OFFSET + 4)).toBe(1920);
  expect(problems).toEqual([]);
});

test('stays on the card while its controls are used', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 700 });
  await page.goto('/');
  await expect(page.locator('.story')).toBeVisible();
  await page.keyboard.press('End');
  const toggle = page.getByRole('switch', { name: 'Show project names' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await page.locator('.share-card').click({ position: { x: 5, y: 100 } });
  await expect(page.locator('.story-on-share')).toBeVisible();
});

test('keeps project names off the card until they are switched on', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.story')).toBeVisible();
  await page.keyboard.press('End');
  const card = page.getByRole('img', { name: 'Preview of the card' });
  await expect(card).toHaveAccessibleDescription(/Night owl/);
  await expect(card).not.toHaveAccessibleDescription(/mostly on/);
  await page.getByRole('switch', { name: 'Show project names' }).click();
  await expect(card).toHaveAccessibleDescription(/mostly on api, web/);
});
