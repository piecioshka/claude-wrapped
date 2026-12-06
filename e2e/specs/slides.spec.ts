import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SLIDES = [
  'intro',
  'activity',
  'tokens',
  'model',
  'projects',
  'tools',
  'hours',
  'streak',
  'archetype',
  'share',
];

/** Project names are hidden at first; these tests walk through every slide. */
async function showProjectNames(page: Page): Promise<void> {
  await page.addInitScript(() =>
    localStorage.setItem('claude-wrapped:projects', 'shown'),
  );
}

/** Reduced motion starts the story paused and shows the final values. */
async function openStill(page: Page, colorScheme: 'light' | 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
  await showProjectNames(page);
  await page.goto('/');
  await expect(page.locator('.story')).toBeVisible();
}

for (const theme of ['light', 'dark'] as const) {
  test(`every slide passes axe in the ${theme} theme`, async ({ page }) => {
    await openStill(page, theme);
    for (const id of SLIDES) {
      await expect(page.locator(`.story-on-${id}`)).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes[0]?.html]),
        id,
      ).toEqual([]);
      await page.keyboard.press('ArrowRight');
    }
  });
}

for (const size of [
  { width: 400, height: 700 },
  { width: 1150, height: 800 },
  { width: 1920, height: 1080 },
]) {
  test(`nothing overflows a slide at ${size.width} px`, async ({ page }) => {
    await page.setViewportSize(size);
    await openStill(page, 'light');
    for (const id of SLIDES) {
      await expect(page.locator(`.story-on-${id}`)).toBeVisible();
      const overflow = await page
        .locator('.story-stage')
        .evaluate((stage) => [
          stage.scrollWidth - stage.clientWidth,
          stage.scrollHeight - stage.clientHeight,
        ]);
      expect(overflow, id).toEqual([0, 0]);
      await page.keyboard.press('ArrowRight');
    }
  });
}
