import { once } from 'node:events';
import { createServer } from 'node:http';
import { expect, it, vi } from 'vitest';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { BasicTracerProvider, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { createMetrics } from './metrics.js';

// Test exporter capabilities only. No ADC, metadata requests or Google clients.
it('both OTLP exporters request fresh synthetic headers for successive batches', async () => {
  const received: string[] = [];
  const server = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      const ok =
        req.headers.authorization === 'Bearer fixture-' + generation &&
        req.headers['x-goog-user-project'] === 'fixture-hosting';
      received.push(ok ? (req.url ?? '') : 'unexpected headers');
      res.writeHead(200, { 'Content-Type': 'application/x-protobuf' }).end();
    });
  });
  let generation = 1;
  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Expected loopback');
    const base = 'http://127.0.0.1:' + address.port;
    for (const key of [
      'OTEL_EXPORTER_OTLP_HEADERS',
      'OTEL_EXPORTER_OTLP_TRACES_HEADERS',
      'OTEL_EXPORTER_OTLP_METRICS_HEADERS'
    ])
      vi.stubEnv(key, '');
    const headers = () =>
      Promise.resolve({
        Authorization: 'Bearer fixture-' + generation,
        'x-goog-user-project': 'fixture-hosting'
      });
    const metrics = createMetrics(
      'api',
      new OTLPMetricExporter({ url: base + '/v1/metrics', headers })
    );
    const traces = new BasicTracerProvider({
      spanProcessors: [
        new BatchSpanProcessor(new OTLPTraceExporter({ url: base + '/v1/traces', headers }))
      ]
    });
    try {
      for (const batch of [1, 2]) {
        generation = batch;
        received.length = 0;
        metrics.http('GET', '/fixture', 200, 5);
        traces.getTracer('fixture').startSpan('fixture').end();
        await Promise.all([metrics.provider.forceFlush(), traces.forceFlush()]);
        expect(received.sort()).toEqual(['/v1/metrics', '/v1/traces']);
      }
    } finally {
      await Promise.all([metrics.provider.shutdown(), traces.shutdown()]);
    }
  } finally {
    vi.unstubAllEnvs();
    server.close();
    server.closeAllConnections();
  }
});
