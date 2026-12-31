import type { IncomingMessage, ServerResponse } from 'node:http';

export function maintenanceEnabled(env: NodeJS.ProcessEnv) {
  if (env.FF_MAINTENANCE === undefined || env.FF_MAINTENANCE === 'false') return false;
  if (env.FF_PROFILE !== 'personal' || env.FF_MAINTENANCE !== 'true')
    throw Error('Invalid Personal maintenance configuration');
  return true;
}

// Only the process startup probe may bypass maintenance. Never run a database
// readiness probe or authentication guard on a held revision.
export function admission(held: () => boolean) {
  return (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    if (!held() || (request.method === 'GET' && request.url === '/api/v1/health')) return next();
    response.writeHead(503, {
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'Content-Type': 'application/json',
      Connection: 'close'
    });
    response.end(JSON.stringify({ message: 'Service temporarily unavailable' }));
  };
}
