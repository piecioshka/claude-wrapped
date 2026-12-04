import { expect, test } from '@playwright/test';

test('serves the app shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Claude Wrapped',
  );
});

test('serves the report state', async ({ request }) => {
  const response = await request.get('/api/report');
  expect(response.status()).toBe(200);
  expect(await response.json()).toHaveProperty('status');
});
