import { AggregationTemporality, InMemoryMetricExporter } from '@opentelemetry/sdk-metrics';
import { InMemorySpanExporter } from '@opentelemetry/sdk-trace-base';
import { expect, it, vi } from 'vitest';
import { createMetrics } from './metrics.js';
import { readerQuery, setupTracing, stopTracing } from './traces.js';

it('buffers a short request until scheduled work runs with CPU available', async () => {
  vi.useFakeTimers();
  vi.stubEnv('FF_TRACE_RATIO', '1');
  vi.stubEnv('OTEL_BSP_SCHEDULE_DELAY', undefined);
  const metrics = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
  const traces = new InMemorySpanExporter();
  const api = createMetrics('api', metrics);
  try {
    setupTracing('api', traces);
    await readerQuery(() => Promise.resolve(1));
    api.http('GET', '/api/v1/feed', 200, 20);
    await vi.advanceTimersByTimeAsync(20);
    expect(metrics.getMetrics()).toHaveLength(0);
    expect(traces.getFinishedSpans()).toHaveLength(0);

    // Advancing timers assumes runnable CPU. This is not a Cloud Run idle simulation.
    await vi.advanceTimersByTimeAsync(14979);
    expect(traces.getFinishedSpans().map((span) => span.name)).toEqual(['postgres.reader']);
    expect(metrics.getMetrics()).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(
      metrics.getMetrics()[0]?.scopeMetrics[0]?.metrics.map((row) => row.descriptor.name)
    ).toContain('ff_http_duration_seconds');
  } finally {
    try {
      const closing = Promise.all([stopTracing(), api.provider.shutdown()]);
      await vi.advanceTimersByTimeAsync(10);
      await closing;
    } finally {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    }
  }
});
