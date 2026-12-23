import { serve } from 'srvx/node';
import { staticMiddleware } from 'srvx/static';
import server from './server/server.js';

serve({
  hostname: '0.0.0.0',
  port: 3000,
  middleware: [staticMiddleware({ dir: './dist/client', dotfiles: false })],
  fetch: (request) => server.fetch(request)
});
