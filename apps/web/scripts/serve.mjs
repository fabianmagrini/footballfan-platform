import { setupTelemetry, shutdown, requestLog, webRoute } from '@footballfan/observability';
import { serve } from 'srvx/node';
import { staticMiddleware } from 'srvx/static';
import server from '../dist/server/server.js';

setupTelemetry('web');
const listener = serve({
  gracefulShutdown: false,
  hostname: process.env.WEB_HOST ?? '0.0.0.0',
  port: Number(process.env.WEB_PORT ?? 3000),
  middleware: [staticMiddleware({ dir: './dist/client', dotfiles: false })],
  async fetch(request) {
    const { requestId, finish, run } = requestLog('web', request.method);
    const route = webRoute(request.url);
    try {
      const response = await run(() => server.fetch(request));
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
