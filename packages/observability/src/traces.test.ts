import { it, expect, vi } from 'vitest';
import { InMemorySpanExporter } from '@opentelemetry/sdk-trace-base';
import { readerFetch, readerQuery, requestLog } from './index.js';
import { setupTracing, stopTracing } from './traces.js';

it('separates concurrent SSR requests, propagates only traceparent and omits secrets', async () => {
  const sink = new InMemorySpanExporter();
  const flush = vi.spyOn(sink, 'shutdown').mockResolvedValue();
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  setupTracing('web', sink);
  vi.stubGlobal('fetch', async (_url: string, options: RequestInit) => {
    const headers = new Headers(options.headers);
    expect(headers.has('baggage')).toBe(false);
    const api = requestLog('api', 'GET', headers.get('traceparent')!);
    await api.run(() => readerQuery(() => Promise.resolve(42)));
    api.finish('/api/v1/feed', 200);
    return new Response('{}');
  });
  try {
    await Promise.all(
      [1, 2].map(async () => {
        const web = requestLog('web', 'GET', 'secret');
        await web.run(async () => {
          await Promise.resolve();
          await readerFetch('http://api/secret', {});
        });
        web.finish('/', 200);
      })
    );
    await stopTracing();
    const spans = sink.getFinishedSpans();
    expect(spans).toHaveLength(8);
    const roots = spans.filter((s) => s.name === 'GET /');
    expect(new Set(roots.map((s) => s.spanContext().traceId)).size).toBe(2);
    for (const root of roots) {
      let parent = root;
      for (const name of ['reader.fetch', 'GET /api/v1/feed', 'postgres.reader']) {
        const child = spans.find(
          (s) => s.parentSpanContext?.spanId === parent.spanContext().spanId
        )!;
        expect(child.name).toBe(name);
        expect(child.spanContext().traceId).toBe(root.spanContext().traceId);
        parent = child;
      }
      expect(JSON.stringify(log.mock.calls)).toContain(root.spanContext().traceId);
    }
    expect(JSON.stringify([log.mock.calls, spans.map((s) => s.attributes)])).not.toContain(
      'secret'
    );
  } finally {
    vi.unstubAllGlobals();
    flush.mockRestore();
    log.mockRestore();
    await stopTracing();
  }
});

it('validates the profile ratio and can suppress trace export', async () => {
  const sink = new InMemorySpanExporter();
  vi.spyOn(sink, 'shutdown').mockResolvedValue();
  try {
    vi.stubEnv('FF_TRACE_RATIO', '2');
    expect(() => setupTracing('api', sink)).toThrow('Invalid trace ratio');
    vi.stubEnv('FF_TRACE_RATIO', '0');
    setupTracing('api', sink);
    requestLog('api', 'GET').finish('/', 200);
    await stopTracing();
    expect(sink.getFinishedSpans()).toHaveLength(0);
  } finally {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  }
});

it('keeps failed query details out of the API span', async () => {
  const sink = new InMemorySpanExporter();
  vi.spyOn(sink, 'shutdown').mockResolvedValue();
  vi.stubEnv('FF_TRACE_RATIO', '1');
  try {
    setupTracing('api', sink);
    await expect(readerQuery(() => Promise.reject(new Error('private-query')))).rejects.toThrow(
      'private-query'
    );
    await stopTracing();
    const spans = sink.getFinishedSpans();
    expect(spans).toHaveLength(1);
    const span = spans[0]!;
    expect(span.resource.attributes['service.name']).toBe('footballfan-api');
    expect(span.name).toBe('postgres.reader');
    expect(
      JSON.stringify([span.attributes, span.events, span.status, span.resource.attributes])
    ).not.toContain('private-query');
  } finally {
    await stopTracing();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
});
