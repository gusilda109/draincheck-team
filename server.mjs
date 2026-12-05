import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import authorize from './netlify/functions/auth-google.mjs';
import callback from './netlify/functions/auth-callback.mjs';
import me from './netlify/functions/auth-me.mjs';
import logout from './netlify/functions/auth-logout.mjs';
import scan from './netlify/functions/scan.mjs';
import subscriptions from './netlify/functions/subscriptions.mjs';
import { liveSessions } from './netlify/shared/crypto.mjs';
import { syncSession } from './netlify/shared/sync.mjs';

const port = Number(process.env.PORT || 8899);
const base = `http://localhost:${port}`;
const callbackUrl = `${base}/auth/google/callback`;
process.env.GOOGLE_REDIRECT_URI ||= callbackUrl;
if (process.env.GOOGLE_REDIRECT_URI !== callbackUrl) {
  throw new Error(`GOOGLE_REDIRECT_URI must be ${callbackUrl} for the local server.`);
}
const minutes = Number(process.env.SYNC_INTERVAL_MINUTES || 0);
if (!Number.isInteger(minutes) || minutes < 0 || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Use a valid PORT and a non-negative integer SYNC_INTERVAL_MINUTES.');
}

const routes = new Map([
  ['/auth/google', authorize], ['/auth/google/callback', callback], ['/auth/me', me],
  ['/auth/logout', logout], ['/api/scan', scan], ['/api/subscriptions', subscriptions],
]);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const dist = new URL('./client/dist/', import.meta.url);

async function handle(request) {
  const url = new URL(request.url);
  const route = routes.get(url.pathname);
  if (route) return route(request);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (path !== 'index.html' && !/^assets\/[\w.-]+\.(?:js|css)$/.test(path)) {
    return new Response('Not found', { status: 404 });
  }
  try {
    const data = await readFile(new URL(path, dist));
    return new Response(request.method === 'HEAD' ? null : data, {
      headers: { 'Content-Type': `${types[path.split('.').at(-1)]}; charset=utf-8` },
    });
  } catch {
    return new Response(path === 'index.html' ? 'Run npm run build first.' : 'Not found', { status: 404 });
  }
}

function listen(host) {
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    // Check Host before building the Request, including requests from DNS-rebound pages.
    if (req.headers.host !== new URL(base).host ||
        req.method === 'POST' && req.headers.origin !== base) {
      res.writeHead(403).end();
      return;
    }
    try {
      const url = new URL(req.url, base);
      if (url.origin !== base) {
        res.writeHead(403).end();
        return;
      }
      const request = new Request(url, { method: req.method, headers: req.headers });
      const response = await handle(request);
      for (const [name, value] of response.headers) {
        if (name !== 'set-cookie') res.setHeader(name, value);
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader('Set-Cookie', cookies);
      res.writeHead(response.status).end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.writeHead(500).end('Local server error');
    }
  });
  server.on('error', error => {
    if (host === '::1' && error.code === 'EADDRNOTAVAIL') return;
    console.error(`Could not start DrainCheck on port ${port} (${error.code}).`);
    process.exit(1);
  });
  server.listen(port, host, host === '127.0.0.1' ? () => console.log(`DrainCheck is running at ${base}`) : undefined);
}

listen('127.0.0.1');
listen('::1');

setInterval(() => {
  for (const session of liveSessions().values()) {
    if (minutes > 0 && session.lastAttempt && Date.now() - session.lastAttempt >= minutes * 60_000) {
      void syncSession(session).catch(() => {});
    }
  }
}, 30_000).unref();
