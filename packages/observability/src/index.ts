import { SpanKind } from '@opentelemetry/api';
import { begin } from './traces.js';
export { readerFetch, readerQuery } from './traces.js';
import { instruments } from './metrics.js';
export { instruments, setupTelemetry, shutdown } from './metrics.js';
import { randomUUID } from 'node:crypto';

export type Service = 'api' | 'web' | 'worker' | 'monitor';
export type Job = 'feed.poll' | 'feed.delivery';
export const methods = ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'HEAD', 'OPTIONS'];
const outcomes = [
  'idle',
  'stale',
  'unchanged',
  'processed',
  'retry',
  'dead',
  'delivered',
  'quarantined'
];
export function webRoute(url: string) {
  const path = new URL(url).pathname;
  if (['/', '/latest', '/discussed', '/robots.txt', '/sitemap.xml', '/editorial'].includes(path))
    return path;
  if (path.startsWith('/stories/')) return '/stories/:slug';
  return 'unmatched';
}
export function requestLog(service: 'web' | 'api', method?: string, parent?: string) {
  const span = begin('http.request', SpanKind.SERVER, parent);
  const requestId = randomUUID(),
    start = performance.now();
  let done = false;
  return {
    requestId,
    run: span.run,
    finish(this: void, route: string, status: number) {
      if (done) return;
      done = true;
      const durationMs = Math.round(performance.now() - start);
      const fields = { method: methods.includes(method ?? '') ? method! : 'other', route, status };
      span.finish(
        status === 499 || status >= 500,
        {
          'http.route': route,
          'http.request.method': fields.method,
          'http.response.status_code': status,
          'request.id': requestId
        },
        fields.method + ' ' + route
      );
      instruments?.http(fields.method, route, status, durationMs);
      console.log(
        JSON.stringify({
          service,
          event: 'http.request',
          at: new Date().toISOString(),
          requestId,
          ...span.ids,
          ...fields,
          durationMs
        })
      );
    }
  };
}
export async function job(service: 'api' | 'worker', event: Job, run: () => Promise<string>) {
  const start = performance.now();
  const span = begin(event, SpanKind.CONSUMER);
  const requestId = randomUUID();
  let result = 'error';
  try {
    const value = await span.run(run);
    result = outcomes.includes(value) ? value : 'other';
    return value;
  } finally {
    span.finish(['error', 'dead', 'retry', 'quarantined'].includes(result), {
      result,
      'request.id': requestId
    });
    instruments?.job(event, result);
    console.log(
      JSON.stringify({
        service,
        event,
        at: new Date().toISOString(),
        requestId,
        ...span.ids,
        result,
        durationMs: Math.round(performance.now() - start)
      })
    );
  }
}
