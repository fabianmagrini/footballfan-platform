import { setupTracing, stopTracing } from './traces.js';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  MeterProvider,
  PeriodicExportingMetricReader,
  type PushMetricExporter
} from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import type { Service, Job } from './index.js';

const gauges = [
  'dead_polls',
  'dead_deliveries',
  'pending',
  'oldest_pending_seconds',
  'editorial_pending',
  'safety_reports',
  'ai_failures',
  'ai_cost_micros',
  'ai_supported',
  'ai_claims'
] as const;
export function createMetrics(service: Service, exporter: PushMetricExporter) {
  const provider = new MeterProvider({
    resource: resourceFromAttributes({
      'service.name': 'footballfan-' + service,
      ...(process.env.FF_INSTANCE_ID ? { 'service.instance.id': process.env.FF_INSTANCE_ID } : {})
    }),
    readers: [
      new PeriodicExportingMetricReader({
        exporter,
        exportIntervalMillis: 15000,
        exportTimeoutMillis: 3000,
        cardinalityLimits: { default: 512 }
      })
    ]
  });
  const meter = provider.getMeter('footballfan');
  const http = meter.createHistogram('ff_http_duration_seconds', {
    advice: { explicitBucketBoundaries: [0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 1, 2, 5] }
  });
  const jobs = meter.createCounter('ff_jobs');
  const status = meter.createGauge('ff_operations_up');
  const sampled = meter.createGauge('ff_operations_sample_seconds');
  const values = gauges.map((name) => ({ name, gauge: meter.createGauge('ff_' + name) }));
  return {
    http(method: string, route: string, code: number, duration: number) {
      http.record(duration / 1000, {
        service,
        method,
        route,
        status: Math.floor(code / 100) + 'xx'
      });
    },
    job(event: Job, result: string) {
      jobs.add(1, { service, event, result });
    },
    snapshot(data?: Record<string, unknown>) {
      if (!data) {
        status.record(0);
        return;
      }
      const amounts = values.map(({ name }) => {
        const value = data[name];
        return typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))
          ? Number(value)
          : NaN;
      });
      if (!amounts.every((n) => Number.isFinite(n) && n >= 0)) {
        status.record(0);
        return;
      }
      values.forEach(({ gauge }, i) => gauge.record(amounts[i]!));
      sampled.record(Math.floor(Date.now() / 1000));
      status.record(1);
    },
    provider
  };
}
export let instruments: ReturnType<typeof createMetrics> | undefined;
export function setupTelemetry(service: Service) {
  setupTracing(service);
  const url = process.env.FF_METRICS_URL;
  if (url)
    instruments = createMetrics(service, new OTLPMetricExporter({ url, timeoutMillis: 2500 }));
}
export async function shutdown() {
  const current = instruments;
  instruments = undefined;
  await Promise.all([stopTracing(), current?.provider.shutdown()]).catch(() =>
    console.error('{"event":"telemetry.flush_failed"}')
  );
}
