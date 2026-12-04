import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import type { Server } from 'node:http';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { parsePort } from './port.ts';
import { cacheDirectoryFor } from './report-cache.ts';
import { createReportService } from './report-service.ts';

const HOST = '127.0.0.1';
const FIRST_PORT = 3000;
const LAST_PORT = 65535;

// Only a real build is served: dist/web, whether this runs from dist/server
// (compiled) or from src/server (dev:server, which has no web UI of its own).
function findWebRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, '..', 'web'),
    join(here, '..', '..', 'dist', 'web'),
  ];
  return (
    candidates.find(
      (dir) =>
        basename(dirname(dir)) !== 'src' && existsSync(join(dir, 'index.html')),
    ) ?? join(here, '..', '..', 'dist', 'web')
  );
}

function listen(server: Server, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      server.off('error', reject);
      resolve(port);
    });
  });
}

async function listenOnFreePort(server: Server): Promise<number> {
  const requested = process.env.PORT;
  if (requested) {
    return listen(server, parsePort(requested));
  }
  for (let port = FIRST_PORT; port <= LAST_PORT; port += 1) {
    try {
      return await listen(server, port);
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'EADDRINUSE'
      ) {
        throw error;
      }
    }
  }
  throw new Error('No free port found');
}

function openBrowser(url: string): void {
  const commands: Record<string, [string, string[]]> = {
    darwin: ['open', [url]],
    win32: ['cmd', ['/c', 'start', '', url]],
  };
  const [command, args] = commands[process.platform] ?? ['xdg-open', [url]];
  const child = spawn(command, args, { stdio: 'ignore', detached: true });
  child.on('error', () => undefined);
  child.unref();
}

async function main(): Promise<void> {
  const service = createReportService({
    dataDirectory: process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'),
    cacheDirectory: cacheDirectoryFor(),
  });
  const server = createApp({
    webRoot: findWebRoot(),
    getState: service.getState,
    refresh: service.refresh,
  });
  const port = await listenOnFreePort(server);
  const url = `http://${HOST}:${port}`;
  service.start();
  console.log(`Claude Wrapped is running at ${url}`);
  if (!process.argv.includes('--no-open') && !process.env.CI) {
    openBrowser(url);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
