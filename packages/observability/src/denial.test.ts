import { once } from 'node:events';
import { createServer } from 'node:http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { expect, it, vi } from 'vitest';
import { createMetrics } from './metrics.js';
import { readerQuery } from './traces.js';

it('keeps reader results independent of a denied metric batch and permits a later export', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const responses: number[] = [];
  const server = createServer((req, res) => {
    req.resume();
    req.once('end', () => {
      const status = responses.length ? 200 : 403;
      responses.push(status);
      void gate.then(() => {
        if (status === 403) res.writeHead(status).end('private-denial-detail');
        else res.writeHead(status, { 'Content-Type': 'application/x-protobuf' }).end();
      });
    });
  });
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  let api: ReturnType<typeof createMetrics> | undefined;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Expected loopback');
    vi.stubEnv('OTEL_EXPORTER_OTLP_HEADERS', '');
    vi.stubEnv('OTEL_EXPORTER_OTLP_METRICS_HEADERS', '');
    const sink = new OTLPMetricExporter({
      url: 'http://127.0.0.1:' + address.port + '/v1/metrics',
      timeoutMillis: 2500
    });
    const results: number[] = [];
    const send = sink.export.bind(sink);
    vi.spyOn(sink, 'export').mockImplementation((batch, done) =>
      send(batch, (result) => {
        results.push(result.code);
        done(result);
      })
    );
    api = createMetrics('api', sink);
    api.http('GET', '/api/v1/feed', 200, 10);
    const pending = api.provider.forceFlush().catch(() => undefined);
    await vi.waitFor(() => expect(responses).toEqual([403]));
    await expect(readerQuery(() => Promise.resolve(42))).resolves.toBe(42);
    expect(results).toEqual([]);
    release();
    await pending;
    expect(results).toEqual([1]);
    expect(responses).toEqual([403]);
    await expect(readerQuery(() => Promise.reject(new Error('reader failure')))).rejects.toThrow(
      'reader failure'
    );
    api.http('GET', '/api/v1/feed', 500, 10);
    await api.provider.forceFlush();
    expect(results).toEqual([1, 0]);
    expect(responses).toEqual([403, 200]);
    expect(errors.mock.calls.flat().map(String).join(' ')).not.toContain('private-denial-detail');
  } finally {
    release();
    try {
      await api?.provider.shutdown();
    } finally {
      errors.mockRestore();
      vi.unstubAllEnvs();
      server.close();
      server.closeAllConnections();
    }
  }
});
