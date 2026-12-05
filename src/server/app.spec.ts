import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http, { type IncomingHttpHeaders, type Server } from 'node:http';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportState } from '../shared/report.ts';
import { createApp } from './app.ts';

interface RawResponse {
  status: number;
  headers: IncomingHttpHeaders;
  text: string;
}

const TMP_DIR = join(process.cwd(), 'tmp');
const INDEX_HTML = '<!doctype html><h1>Claude Wrapped</h1>';
const STATE: ReportState = { status: 'empty', directory: '/home/acme/.claude' };

// fetch() forbids overriding Host, so raw http.request is used instead.
function rawRequest(
  port: number,
  method: string,
  path: string,
  headers: Record<string, string>,
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const request = http.request(
      { host: '127.0.0.1', port, method, path, headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            text: Buffer.concat(chunks).toString('utf8'),
          }),
        );
      },
    );
    request.on('error', reject);
    request.end();
  });
}

async function listenOnRandomPort(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('Server is not listening on a port');
  }
  return address.port;
}

/** Starts the app on a random port for each test and stops it afterwards. */
function useTestServer() {
  const refresh = vi.fn();
  const context = { port: 0, refresh };
  let server: Server | null = null;
  let webRoot = '';

  beforeEach(async () => {
    mkdirSync(TMP_DIR, { recursive: true });
    webRoot = mkdtempSync(join(TMP_DIR, 'web-'));
    writeFileSync(join(webRoot, 'index.html'), INDEX_HTML);
    refresh.mockClear();
    server = createApp({ webRoot, getState: () => STATE, refresh });
    context.port = await listenOnRandomPort(server);
  });

  afterEach(async () => {
    const running = server;
    await new Promise((resolve) => running?.close(resolve));
    rmSync(webRoot, { recursive: true, force: true });
  });

  return {
    context,
    get: (path: string, headers: Record<string, string> = {}) =>
      rawRequest(context.port, 'GET', path, headers),
    post: (path: string) => rawRequest(context.port, 'POST', path, {}),
  };
}

describe('createApp routes', () => {
  const app = useTestServer();

  it('returns the state as JSON on GET /api/report', async () => {
    const response = await app.get('/api/report');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(JSON.parse(response.text)).toEqual(STATE);
  });

  it('calls refresh and answers 202 on POST /api/refresh', async () => {
    const response = await app.post('/api/refresh');
    expect(response.status).toBe(202);
    expect(app.context.refresh).toHaveBeenCalledTimes(1);
  });

  it('serves index.html on GET /', async () => {
    const response = await app.get('/');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toBe(INDEX_HTML);
  });

  it('answers 400 for an address that is no URL and keeps running', async () => {
    expect((await app.get('//')).status).toBe(400);
    expect((await app.get('/')).status).toBe(200);
  });

  it('answers 404 for a path traversal attempt', async () => {
    const response = await app.get('/..%2f..%2fpackage.json');
    expect(response.status).toBe(404);
  });
});

describe('createApp protection', () => {
  const app = useTestServer();

  it('answers 403 for a foreign Host header', async () => {
    const response = await app.get('/', { Host: 'evil.example' });
    expect(response.status).toBe(403);
  });

  it.each(['127.0.0.1', 'localhost', 'claude-wrapped.localhost'])(
    'accepts the Host %s',
    async (name) => {
      const host =
        name === 'claude-wrapped.localhost'
          ? name
          : `${name}:${app.context.port}`;
      const response = await app.get('/', { Host: host });
      expect(response.status).toBe(200);
    },
  );

  it('answers 403 for a cross-site request to /api', async () => {
    const response = await app.get('/api/report', {
      'Sec-Fetch-Site': 'cross-site',
    });
    expect(response.status).toBe(403);
  });

  it.each(['same-site', 'bogus'])(
    'answers 403 for Sec-Fetch-Site %s on /api',
    async (value) => {
      const response = await app.get('/api/report', {
        'Sec-Fetch-Site': value,
      });
      expect(response.status).toBe(403);
    },
  );

  it.each(['same-origin', 'none'])(
    'accepts Sec-Fetch-Site %s on /api',
    async (value) => {
      const response = await app.get('/api/report', {
        'Sec-Fetch-Site': value,
      });
      expect(response.status).toBe(200);
    },
  );

  it('sends a strict CSP and nosniff', async () => {
    const response = await app.get('/');
    const csp = response.headers['content-security-policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('createApp failures', () => {
  let server: Server | null = null;

  afterEach(async () => {
    const running = server;
    await new Promise((resolve) => running?.close(resolve));
  });

  async function start(options: {
    getState: () => ReportState;
    refresh: () => void;
    webRoot?: string;
  }): Promise<number> {
    server = createApp({ webRoot: TMP_DIR, ...options });
    return listenOnRandomPort(server);
  }

  it('answers 500 when getState throws', async () => {
    const port = await start({
      getState: () => {
        throw new Error('boom');
      },
      refresh: () => undefined,
    });
    const response = await rawRequest(port, 'GET', '/api/report', {});
    expect(response.status).toBe(500);
    expect(response.text).not.toContain('boom');
  });

  it('answers 500 when refresh throws', async () => {
    const port = await start({
      getState: () => STATE,
      refresh: () => {
        throw new Error('boom');
      },
    });
    const response = await rawRequest(port, 'POST', '/api/refresh', {});
    expect(response.status).toBe(500);
  });

  it('guards traversal when webRoot is relative', async () => {
    mkdirSync(TMP_DIR, { recursive: true });
    const root = mkdtempSync(join(TMP_DIR, 'rel-'));
    writeFileSync(join(root, 'index.html'), INDEX_HTML);
    const port = await start({
      getState: () => STATE,
      refresh: () => undefined,
      webRoot: relative(process.cwd(), root),
    });
    expect((await rawRequest(port, 'GET', '/', {})).status).toBe(200);
    const escape = await rawRequest(port, 'GET', '/..%2f..%2fpackage.json', {});
    expect(escape.status).toBe(404);
    rmSync(root, { recursive: true, force: true });
  });
});
