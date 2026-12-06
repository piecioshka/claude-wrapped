import { expect, test } from '@playwright/test';

const DATES = 'paragraph: Based on 2026-01-10 - 2026-02-04';

/**
 * Written by hand from e2e/fixtures/claude, never computed by app code:
 * 5 sessions on 4 days, one of them started at 23:00; 10,000 tokens (7,500 of
 * the 90,000 words of a book), although one message spans three lines and the
 * stats claim 40,000.
 */
const STORY: [string, string[]][] = [
  ['intro', ['heading "Your 2026 with Claude Code"']],
  [
    'activity',
    [
      'heading "5 sessions 4 active days"',
      'paragraph: That makes about 1 session per active day.',
      DATES,
    ],
  ],
  [
    'tokens',
    [
      'heading "Claude wrote you 10,000 tokens"',
      'paragraph: That is 8% of your first book.',
      DATES,
    ],
  ],
  [
    'model',
    [
      'heading "Your favorite was Opus 4.1"',
      'paragraph: It wrote everything, start to finish.',
      DATES,
    ],
  ],
  [
    'projects',
    [
      'listitem: api 2',
      'listitem: web 1',
      'paragraph: 2 projects in total, ranked by sessions.',
      DATES,
    ],
  ],
  ['tools', ['listitem: Bash 5', 'listitem: tdd 5', DATES]],
  [
    'hours',
    [
      'heading "You start most often at 09:00"',
      'paragraph: 2 sessions began in that hour.',
      DATES,
    ],
  ],
  [
    'streak',
    [
      'heading "2 days in a row"',
      'paragraph: From 2026-01-10 to 2026-01-11, without a day off. The busiest day was 2026-02-03, with 2 sessions.',
      DATES,
    ],
  ],
  [
    'archetype',
    [
      'heading "You are a Night owl"',
      'paragraph: "20% of your sessions started between 22:00 and 05:00."',
      DATES,
    ],
  ],
  [
    'share',
    [
      'listitem: 5 sessions',
      'listitem: 4 active days',
      'listitem: 2 days in a row',
      'listitem: Opus 4.1 favorite model',
    ],
  ],
];

test('tells the whole story of the fixture by keyboard, offline', async ({
  page,
  baseURL,
}) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol !== 'data:' && origin !== baseURL) {
      foreign.push(request.url());
    }
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Project names are hidden at first, which leaves out the projects slide.
  await page.addInitScript(() =>
    localStorage.setItem('claude-wrapped:projects', 'shown'),
  );
  await page.goto('/');
  for (const [id, lines] of STORY) {
    const slide = page.locator(`.story-on-${id} .story-slide`);
    await expect(slide).toBeVisible();
    for (const line of lines) {
      await expect(slide).toMatchAriaSnapshot(`- ${line}`);
    }
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Home');
  await expect(page.locator('.story-on-intro')).toBeVisible();
  expect(foreign).toEqual([]);
});

test.describe('in a Polish browser', () => {
  test.use({ locale: 'pl-PL' });

  test('still starts in English', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('heading', { name: 'Your 2026 with Claude Code' }),
    ).toBeVisible();
  });
});
