import type { IncomingMessage, ServerResponse } from 'node:http';

export function sidecarOnly(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
    (req.method === 'GET' &&
      (req.url === '/api/v1/ready' ||
        (process.env.FF_PROFILE === 'personal' && req.url === '/api/v1/health')))
  )
    return next();
  res.writeHead(403, { 'Cache-Control': 'no-store' });
  res.end();
}
