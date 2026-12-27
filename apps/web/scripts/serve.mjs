import { localApi, privateAccess } from './sidecar.mjs';
import { setupTelemetry, shutdown, requestLog, webRoute } from '@footballfan/observability';
import { serve } from 'srvx/node';
import { staticMiddleware } from 'srvx/static';
import server from '../dist/server/server.js';

setupTelemetry('web');
const restricted = (process.env.FF_PROFILE ?? 'local') !== 'local';
if (
  restricted &&
  (process.env.FF_LOCAL_API !== 'true' || process.env.API_ORIGIN !== 'http://127.0.0.1:3001')
)
  throw Error('Private profiles require the loopback API');
const files = staticMiddleware({ dir: './dist/client', dotfiles: false });
const listener = serve({
  gracefulShutdown: false,
  hostname: process.env.WEB_HOST ?? '0.0.0.0',
  port: Number(process.env.WEB_PORT ?? 3000),
  middleware: [
    (req, next) =>
      process.env.FF_SPEND_HOLD === 'true'
        ? new Response(null, {
            status: 503,
            headers: { 'Cache-Control': 'no-store', 'Retry-After': '900' }
          })
        : next(),
    (req, next) =>
      !restricted || /^\/assets\/[\w.-]+\.(js|css)$/.test(new URL(req.url).pathname)
        ? files(req, next)
        : next()
  ],
  async fetch(request) {
    const { requestId, finish, run } = requestLog('web', request.method);
    const route = webRoute(request.url);
    try {
      const api =
        process.env.FF_LOCAL_API === 'true' && new URL(request.url).pathname.startsWith('/api/');
      const dispatch = () => (api ? localApi(request, requestId) : server.fetch(request));
      const response = await run(() =>
        restricted ? privateAccess(request, dispatch) : dispatch()
      );
      if (process.env.FF_STAGING_SLOT)
        response.headers.set('x-ff-slot', process.env.FF_STAGING_SLOT);
      response.headers.set('x-request-id', requestId);
      finish(route, response.status);
      return response;
    } catch (error) {
      finish(route, request.signal.aborted ? 499 : 500);
      throw error;
    }
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    try {
      await listener.close();
    } finally {
      await shutdown();
    }
  });
}
