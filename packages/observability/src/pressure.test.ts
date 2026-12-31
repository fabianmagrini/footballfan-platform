import { ExportResultCode } from '@opentelemetry/core';
import { expect, it, vi } from 'vitest';
import { readerQuery, setupTracing, stopTracing } from './traces.js';

it('bounds queued spans without blocking readers and resumes after saturation', async () => {
  vi.stubEnv('FF_TRACE_RATIO', '1');
  vi.stubEnv('OTEL_BSP_MAX_EXPORT_BATCH_SIZE', '512');
  let release: (() => void) | undefined;
  let stalled = false;
  const batches: number[] = [];
  setupTracing('api', {
    export(spans, done) {
      batches.push(spans.length);
      const complete = () => done({ code: ExportResultCode.SUCCESS });
      if (stalled) release = complete;
      else complete();
    },
    shutdown: () => Promise.resolve()
  });
  async function burst() {
    const times: number[] = [];
    for (let i = 0; i < 2048; i++) {
      const start = performance.now();
      const result = await readerQuery(() => Promise.resolve(i));
      times.push(performance.now() - start);
      expect(result).toBe(i);
    }
    return times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1]!;
  }
  try {
    const healthy = await burst();
    expect(batches).toEqual([512, 512, 512, 512]);
    batches.length = 0;
    stalled = true;
    const pressure = await burst();
    console.log('p95 ms', healthy, pressure);
    expect(batches).toEqual([512]);
    stalled = false;
    release?.();
    await vi.waitFor(() => expect(batches).toEqual([512, 512, 512]));
    await expect(readerQuery(() => Promise.resolve(42))).resolves.toBe(42);
    await stopTracing();
    expect(batches).toEqual([512, 512, 512, 1]);
  } finally {
    stalled = false;
    await stopTracing();
    vi.unstubAllEnvs();
  }
});
