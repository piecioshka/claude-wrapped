import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import type { Server } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReportState } from '../shared/report.ts';
import { createApp } from './app.ts';

const HOST = '127.0.0.1';
const FIRST_PORT = 3000;
const LAST_PORT = 65535;

// Both layouts: src/server (type stripping) and dist/server (compiled).
function findWebRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, '..', 'web'),
    join(here, '..', '..', 'dist', 'web'),
  ];
  return (
    candidates.find((dir) => existsSync(join(dir, 'index.html'))) ??
    candidates[0] ??
    here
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
    return listen(server, Number(requested));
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
  const state: ReportState = {
    status: 'empty',
    directory: process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'),
  };
  const server = createApp({
    webRoot: findWebRoot(),
    getState: () => state,
    refresh: () => undefined,
  });
  const port = await listenOnFreePort(server);
  const url = `http://${HOST}:${port}`;
  console.log(`Claude Wrapped is running at ${url}`);
  if (!process.argv.includes('--no-open') && !process.env.CI) {
    openBrowser(url);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
