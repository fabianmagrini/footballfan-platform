import { createServer } from 'node:http';
import { once } from 'node:events';
import { expect, it, vi } from 'vitest';
import { instruments, setupTelemetry, shutdown } from './metrics.js';
import { readerQuery } from './traces.js';

it.each(['api', 'web'] as const)(
  '%s shutdown waits for both pending OTLP replies',
  async (service) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const received: string[] = [];
    const server = createServer((req, res) => {
      let bytes = 0;
      req.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
      });
      req.on('end', () => {
        if (
          req.method === 'POST' &&
          req.headers['content-type'] === 'application/x-protobuf' &&
          bytes > 0
        )
          received.push(req.url ?? '');
        void gate.then(() => {
          res.writeHead(200, { 'Content-Type': 'application/x-protobuf' }).end();
        });
      });
    });
    server.listen(0, '127.0.0.1');
    try {
      await once(server, 'listening');
      const address = server.address();
      if (!address || typeof address === 'string') throw Error('Expected loopback server');
      const base = 'http://127.0.0.1:' + address.port;
      vi.stubEnv('FF_TRACES_URL', base + '/v1/traces');
      vi.stubEnv('FF_METRICS_URL', base + '/v1/metrics');
      vi.stubEnv('FF_TRACE_RATIO', '1');
      for (const key of [
        'OTEL_EXPORTER_OTLP_HEADERS',
        'OTEL_EXPORTER_OTLP_TRACES_HEADERS',
        'OTEL_EXPORTER_OTLP_METRICS_HEADERS'
      ])
        vi.stubEnv(key, '');
      setupTelemetry(service);
      instruments?.http('GET', '/fixture', 200, 10);
      await readerQuery(() => Promise.resolve(1));
      let finished = false;
      const closing = shutdown().then(() => {
        finished = true;
      });
      await vi.waitFor(() => {
        expect([...new Set(received)].sort()).toEqual(['/v1/metrics', '/v1/traces']);
      });
      expect(finished).toBe(false);
      release();
      await closing;
      expect(finished).toBe(true);
    } finally {
      release();
      await shutdown();
      vi.unstubAllEnvs();
      server.close();
      server.closeAllConnections();
    }
  }
);
