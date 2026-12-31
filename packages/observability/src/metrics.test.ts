import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { it, expect, vi } from 'vitest';
import { AggregationTemporality, InMemoryMetricExporter } from '@opentelemetry/sdk-metrics';
import { createMetrics } from './metrics.js';
it('exports bounded histograms, jobs and numeric operational gauges without snapshot extras', async () => {
  const sink = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
  const metrics = createMetrics('api', sink);
  metrics.http('GET', '/api/v1/feed', 503, 450);
  metrics.job('feed.delivery', 'retry');
  const sample = {
    dead_polls: 1,
    dead_deliveries: 0,
    pending: 3,
    oldest_pending_seconds: 901,
    editorial_pending: 2,
    safety_reports: 1,
    ai_failures: 1,
    ai_cost_micros: '123',
    ai_supported: 2,
    ai_claims: 3,
    payload: 'secret'
  };
  metrics.snapshot(sample);
  await metrics.provider.forceFlush();
  const rows = () => sink.getMetrics().at(-1)!.scopeMetrics[0]!.metrics;
  const value = (name: string) => rows().find((m) => m.descriptor.name === name)?.dataPoints[0];
  expect(value('ff_http_duration_seconds')).toMatchObject({
    attributes: { service: 'api', status: '5xx' },
    value: { count: 1, sum: 0.45 }
  });
  expect(value('ff_jobs')?.value).toBe(1);
  expect(value('ff_ai_cost_micros')?.value).toBe(123);
  expect(value('ff_operations_up')?.value).toBe(1);
  expect(JSON.stringify(rows())).not.toContain('secret');
  metrics.snapshot({ ...sample, safety_reports: null });
  await metrics.provider.forceFlush();
  expect(value('ff_operations_up')?.value).toBe(0);
  metrics.snapshot();
  await metrics.provider.forceFlush();
  expect(value('ff_operations_up')?.value).toBe(0);
  await metrics.provider.shutdown();
});

it('uses cumulative OTLP defaults and identifies each metric writer', async () => {
  vi.stubEnv('FF_INSTANCE_ID', 'fixture-1');
  vi.stubEnv('OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE', undefined);
  try {
    const sink = new OTLPMetricExporter({ url: 'http://127.0.0.1:1/v1/metrics' });
    const capture = vi.spyOn(sink, 'export').mockImplementation((_, done) => done({ code: 0 }));
    const metrics = createMetrics('api', sink);
    try {
      metrics.http('GET', '/api/v1/feed', 200, 12);
      metrics.job('feed.delivery', 'retry');
      await metrics.provider.forceFlush();
      const batch = capture.mock.calls[0]![0];
      expect(batch.resource.attributes).toMatchObject({
        'service.name': 'footballfan-api',
        'service.instance.id': 'fixture-1'
      });
      for (const name of ['ff_http_duration_seconds', 'ff_jobs']) {
        const row = batch.scopeMetrics[0]!.metrics.find((m) => m.descriptor.name === name);
        expect(row?.aggregationTemporality).toBe(AggregationTemporality.CUMULATIVE);
        expect(row?.dataPoints[0]?.startTime[0]).toBeGreaterThan(0);
      }
    } finally {
      await metrics.provider.shutdown();
    }
  } finally {
    vi.unstubAllEnvs();
  }
});
