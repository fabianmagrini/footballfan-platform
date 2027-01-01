import { serve } from 'srvx/node';
import { staticMiddleware } from 'srvx/static';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, origin } from '../../api/scripts/local/demo.mjs';
import { localApi, privateAccess } from './sidecar.mjs';
import { buildGuard } from './build-guard.mjs';
const guard = buildGuard(new URL('../dist/', import.meta.url));
const { default: server } = await import('../dist/server/server.js');
const tls = origin.startsWith('https:')
  ? { cert: process.env.FF_DEMO_CERT, key: process.env.FF_DEMO_KEY }
  : undefined;
const html = readFileSync(new URL('./local-demo.html', import.meta.url));
const { app, action } = await launch();
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const files = staticMiddleware({ dir: './dist/client', dotfiles: false });
const blocked = () => new Response(null, { status: 403 });
const listener = serve({
  hostname: '127.0.0.1',
  port: 3000,
  gracefulShutdown: false,
  node: { http2: false },
  tls,
  middleware: [
    guard,
    (req, next) =>
      /^\/assets\/[\w.-]+\.(js|css)$/.test(new URL(req.url).pathname) ? files(req, next) : next()
  ],
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === 'GET' && req.headers.get('host') === '127.0.0.1:3000')
      return Response.redirect(origin + '/demo', 303);
    if (req.headers.get('host') !== 'localhost:3000') return blocked();
    if (req.method === 'GET' && ['/demo', '/sign-in'].includes(url.pathname) && !url.search)
      return new Response(html, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'x-frame-options': 'DENY',
          'content-security-policy':
            "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'"
        }
      });
    if (['/demo/invite', '/demo/login'].includes(url.pathname)) {
      if (
        req.method !== 'POST' ||
        req.headers.get('origin') !== origin ||
        req.headers.get('content-type') !== 'application/json'
      )
        return blocked();
      try {
        const res = await action(req);
        res.headers.set('cache-control', 'no-store');
        return res;
      } catch {
        return blocked();
      }
    }
    if (['/api/v1/identity/start', '/api/v1/identity/callback/google'].includes(url.pathname))
      return blocked();
    return privateAccess(req, () =>
      url.pathname.startsWith('/api/') ? localApi(req, crypto.randomUUID()) : server.fetch(req)
    );
  }
});
listener
  .ready()
  .then(() => console.log('Offline FootballFan demo at ' + origin + '/demo'))
  .catch(async (err) => {
    await app.close();
    throw err;
  });
