import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { ExportResultCode } from '@opentelemetry/core';
import { expect, it, vi } from 'vitest';
import { instruments, setupTelemetry, shutdown } from './metrics.js';
import { readerQuery } from './traces.js';

async function withReceiver(handler: RequestListener, exercise: () => Promise<void>) {
  const server = createServer(handler);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Expected loopback');
    const base = 'http://127.0.0.1:' + address.port;
    for (const suffix of ['', '_METRICS', '_TRACES'])
      vi.stubEnv('OTEL_EXPORTER_OTLP' + suffix + '_HEADERS', '');
    vi.stubEnv('FF_TRACE_RATIO', '1');
    vi.stubEnv('FF_TRACES_URL', base + '/v1/traces');
    vi.stubEnv('FF_METRICS_URL', base + '/v1/metrics');
    setupTelemetry('api');
    await exercise();
  } finally {
    await shutdown();
    server.close();
    server.closeAllConnections();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  }
}

it('isolates a denied trace from a successful reader and metric export', async () => {
  const requests: string[] = [];
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const metrics = observeMetrics();
  const traces = observeTraces();
  await withReceiver(
    (req, res) => {
      req.resume();
      requests.push(req.url ?? '');
      if (req.url === '/v1/traces') res.writeHead(403).end('private-denial-detail');
      else res.writeHead(200, { 'Content-Type': 'application/x-protobuf' }).end();
    },
    async () => {
      instruments?.http('GET', '/api/v1/feed', 200, 10);
      await expect(readerQuery(() => Promise.resolve(42))).resolves.toBe(42);
      await shutdown();
      await vi.waitFor(() =>
        expect(requests.slice().sort()).toEqual(['/v1/metrics', '/v1/traces'])
      );
      await vi.waitFor(() => {
        expect(metrics).toEqual([ExportResultCode.SUCCESS]);
        expect(traces).toEqual([ExportResultCode.FAILED]);
      });
      expect(errors.mock.calls.flat().map(String).join(' ')).not.toContain('private-denial-detail');
    }
  );
});

function observeTraces() {
  const results: ExportResultCode[] = [];
  // eslint-disable-next-line @typescript-eslint/unbound-method -- call below preserves the exporter instance
  const send = OTLPTraceExporter.prototype.export;
  vi.spyOn(OTLPTraceExporter.prototype, 'export').mockImplementation(function (
    this: OTLPTraceExporter,
    batch,
    done
  ) {
    send.call(this, batch, (result) => {
      results.push(result.code);
      done(result);
    });
  });
  return results;
}

it.each(['recover', 'long-delay', 'stall'])('bounds trace shutdown during %s', async (mode) => {
  const results = observeTraces();
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const attempts: number[] = [];
  let closed = false;
  await withReceiver(
    (req, res) => {
      req.resume();
      if (req.url !== '/v1/traces') {
        res.writeHead(200).end();
        return;
      }
      attempts.push(performance.now());
      if (mode === 'stall') {
        res.once('close', () => {
          closed = true;
        });
        return;
      }
      if (attempts.length === 1) {
        res.writeHead(503, { 'Retry-After': mode === 'recover' ? '1' : '60' }).end();
      } else res.writeHead(200, { 'Content-Type': 'application/x-protobuf' }).end();
    },
    async () => {
      await readerQuery(() => Promise.resolve(42));
      const start = performance.now();
      await shutdown();
      await vi.waitFor(() =>
        expect(results).toEqual([
          mode === 'recover' ? ExportResultCode.SUCCESS : ExportResultCode.FAILED
        ])
      );
      const elapsed = performance.now() - start;
      if (mode === 'recover') expect(errors).not.toHaveBeenCalled();
      else expect(errors).toHaveBeenCalledWith('{"event":"telemetry.flush_failed"}');
      expect(elapsed).toBeLessThan(3000);
      expect(attempts).toHaveLength(mode === 'recover' ? 2 : 1);
      if (mode === 'recover') expect(attempts[1]! - attempts[0]!).toBeGreaterThanOrEqual(950);
      if (mode === 'stall') {
        expect(elapsed).toBeGreaterThanOrEqual(2400);
        await vi.waitFor(() => expect(closed).toBe(true));
      }
    }
  );
});

function observeMetrics() {
  const metrics: ExportResultCode[] = [];
  // eslint-disable-next-line @typescript-eslint/unbound-method -- call below preserves the exporter instance
  const send = OTLPMetricExporter.prototype.export;
  vi.spyOn(OTLPMetricExporter.prototype, 'export').mockImplementation(function (
    this: OTLPMetricExporter,
    batch,
    done
  ) {
    send.call(this, batch, (result) => {
      metrics.push(result.code);
      done(result);
    });
  });
  return metrics;
}

it.each(['recover', 'repeated', 'stall'])('observes both exporters during %s', async (mode) => {
  const metrics = observeMetrics();
  const traces = observeTraces();
  const closed: string[] = [];
  const attempts: string[] = [];
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await withReceiver(
    (req, res) => {
      req.resume();
      const path = req.url ?? '';
      attempts.push(path);
      if (mode === 'stall') {
        res.once('close', () => closed.push(path));
        return;
      }
      if (attempts.filter((p) => p === path).length === 1 || mode === 'repeated') {
        res.writeHead(503, { 'Retry-After': mode === 'repeated' ? '2' : '1' }).end();
      } else res.writeHead(200, { 'Content-Type': 'application/x-protobuf' }).end();
    },
    async () => {
      instruments?.http('GET', '/api/v1/feed', 200, 10);
      await readerQuery(() => Promise.resolve(42));
      const start = performance.now();
      await shutdown();
      const expected = mode === 'recover' ? ExportResultCode.SUCCESS : ExportResultCode.FAILED;
      await vi.waitFor(() => {
        expect(metrics).toEqual([expected]);
        expect(traces).toEqual([expected]);
      });
      const elapsed = performance.now() - start;
      expect(elapsed).toBeGreaterThanOrEqual(
        mode === 'stall' ? 2400 : mode === 'repeated' ? 1900 : 950
      );
      expect(elapsed).toBeLessThan(3000);
      const paths = ['/v1/metrics', '/v1/traces'];
      expect(attempts.sort()).toEqual(mode === 'stall' ? paths : [...paths, ...paths].sort());
      if (mode === 'stall') await vi.waitFor(() => expect(closed.slice().sort()).toEqual(paths));
    }
  );
});
