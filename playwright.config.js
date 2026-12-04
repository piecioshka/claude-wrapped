// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 3120);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e/specs/',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [['html', { open: 'never' }]],
  use: { baseURL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    /* Always rebuild: reusing a running server would test a stale build. */
    command:
      'rm -rf tmp/e2e-cache && npm run build && node bin/claude-wrapped.js --no-open',
    url: `${baseURL}/api/report`,
    // An invented Claude data directory and a cache inside tmp/: the e2e run
    // never reads the real ~/.claude or writes the real cache.
    env: {
      PORT: String(port),
      CI: 'true',
      TZ: 'UTC',
      CLAUDE_CONFIG_DIR: fileURLToPath(
        new URL('./e2e/fixtures/claude', import.meta.url),
      ),
      XDG_CACHE_HOME: fileURLToPath(
        new URL('./tmp/e2e-cache', import.meta.url),
      ),
    },
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 120_000,
  },
});
