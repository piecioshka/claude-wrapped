import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { ReportState } from '../shared/report.ts';

export interface AppOptions {
  webRoot: string;
  getState: () => ReportState;
  refresh: () => void;
}

const ALLOWED_HOSTNAMES = new Set([
  '127.0.0.1',
  'localhost',
  'claude-wrapped.localhost',
]);

// A page on another localhost port is `same-site`, so it is refused too.
const TRUSTED_FETCH_SITES = new Set(['same-origin', 'none']);

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function hostnameOf(hostHeader: string | undefined): string {
  if (!hostHeader) {
    return '';
  }
  try {
    return new URL(`http://${hostHeader}`).hostname;
  } catch {
    return '';
  }
}

/** Null for an address like `//`, which is no URL. */
function pathnameOf(address: string | undefined): string | null {
  try {
    return new URL(address ?? '/', 'http://localhost').pathname;
  } catch {
    return null;
  }
}

function send(
  res: http.ServerResponse,
  status: number,
  body: string | Buffer,
  contentType = 'text/plain; charset=utf-8',
): void {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': contentType });
  res.end(body);
}

async function serveStatic(
  res: http.ServerResponse,
  webRoot: string,
  pathname: string,
): Promise<void> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    send(res, 404, 'Not found');
    return;
  }
  const relative = normalize(decoded === '/' ? '/index.html' : decoded);
  const file = join(webRoot, relative);
  if (!file.startsWith(webRoot + sep)) {
    send(res, 404, 'Not found');
    return;
  }
  try {
    const body = await readFile(file);
    send(
      res,
      200,
      body,
      CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    );
  } catch {
    send(res, 404, 'Not found');
  }
}

function handleApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  pathname: string,
  options: AppOptions,
): void {
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined && !TRUSTED_FETCH_SITES.has(site)) {
    send(res, 403, 'Forbidden');
    return;
  }
  if (req.method === 'GET' && pathname === '/api/report') {
    send(
      res,
      200,
      JSON.stringify(options.getState()),
      'application/json; charset=utf-8',
    );
  } else if (req.method === 'POST' && pathname === '/api/refresh') {
    options.refresh();
    send(res, 202, 'Accepted');
  } else {
    send(res, 404, 'Not found');
  }
}

export function createApp(options: AppOptions): http.Server {
  const webRoot = resolve(options.webRoot);

  return http.createServer((req, res) => {
    if (!ALLOWED_HOSTNAMES.has(hostnameOf(req.headers.host))) {
      send(res, 403, 'Forbidden');
      return;
    }
    const pathname = pathnameOf(req.url);
    if (pathname === null) {
      send(res, 400, 'Bad request');
    } else if (pathname.startsWith('/api/')) {
      try {
        handleApi(req, res, pathname, options);
      } catch {
        send(res, 500, 'Internal server error');
      }
    } else if (req.method === 'GET' || req.method === 'HEAD') {
      void serveStatic(res, webRoot, pathname);
    } else {
      send(res, 405, 'Method not allowed');
    }
  });
}
