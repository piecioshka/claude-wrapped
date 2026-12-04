import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { expect, test } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3120) + 1;

let server: ChildProcess | undefined;

test.afterEach(async () => {
  if (server && server.exitCode === null) {
    const closed = once(server, 'exit');
    server.kill();
    await closed;
  }
});

test('names the folder it searched when there is no history', async ({
  page,
}, testInfo) => {
  const directory = testInfo.outputPath('no-history');
  server = spawn(process.execPath, ['bin/claude-wrapped.js', '--no-open'], {
    env: {
      ...process.env,
      PORT: String(PORT),
      CLAUDE_CONFIG_DIR: directory,
      XDG_CACHE_HOME: testInfo.outputPath('cache'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  if (server.stdout) {
    await once(server.stdout, 'data');
  }
  await page.goto(`http://127.0.0.1:${PORT}`);
  await expect(
    page.getByRole('heading', { name: 'Nothing to show yet' }),
  ).toBeVisible();
  await expect(page.locator('.app-main')).toContainText(directory);
  await expect(page.getByRole('button', { name: 'Scan again' })).toBeEnabled();
});
