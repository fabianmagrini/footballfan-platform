import { AsyncLocalStorage } from 'node:async_hooks';
import {
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
  trace,
  defaultTextMapGetter,
  type Context
} from '@opentelemetry/api';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  BasicTracerProvider,
  TraceIdRatioBasedSampler,
  BatchSpanProcessor,
  type SpanExporter
} from '@opentelemetry/sdk-trace-base';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import type { Service } from './index.js';

const storage = new AsyncLocalStorage<Context>();
const propagation = new W3CTraceContextPropagator();
let provider: BasicTracerProvider | undefined;

export function setupTracing(service: Service, exporter?: SpanExporter) {
  const url = process.env.FF_TRACES_URL;
  if (!url && !exporter) return;
  const ratio = Number(process.env.FF_TRACE_RATIO ?? 1);
  if (
    !Number.isFinite(ratio) ||
    ratio < 0 ||
    ratio > 1 ||
    process.env.FF_TRACE_RATIO?.trim() === ''
  )
    throw Error('Invalid trace ratio');
  provider = new BasicTracerProvider({
    sampler: new TraceIdRatioBasedSampler(ratio),
    resource: resourceFromAttributes({ 'service.name': 'footballfan-' + service }),
    spanProcessors: [
      new BatchSpanProcessor(exporter ?? new OTLPTraceExporter({ url, timeoutMillis: 2500 }), {
        maxQueueSize: 1024,
        exportTimeoutMillis: 3000
      })
    ]
  });
}
export async function stopTracing() {
  const current = provider;
  provider = undefined;
  await current?.shutdown();
}
export function begin(name: string, kind: SpanKind, incoming?: string) {
  const parent =
    kind === SpanKind.SERVER
      ? propagation.extract(ROOT_CONTEXT, { traceparent: incoming ?? '' }, defaultTextMapGetter)
      : (storage.getStore() ?? ROOT_CONTEXT);
  const span = provider?.getTracer('footballfan').startSpan(name, { kind }, parent);
  const ctx = span ? trace.setSpan(parent, span) : ROOT_CONTEXT;
  const ids = span?.spanContext();
  return {
    ids: ids ? { traceId: ids.traceId, spanId: ids.spanId } : {},
    run: <T>(fn: () => T) => storage.run(ctx, fn),
    finish(failed: boolean, attrs: Record<string, string | number> = {}, label?: string) {
      if (!span) return;
      if (label) span.updateName(label);
      span.setAttributes(attrs);
      if (failed) span.setStatus({ code: SpanStatusCode.ERROR });
      span.end();
    }
  };
}

export async function readerFetch(url: string, options: RequestInit) {
  const child = begin('reader.fetch', SpanKind.CLIENT);
  const headers = new Headers(options.headers);
  child.run(() =>
    propagation.inject(storage.getStore() ?? ROOT_CONTEXT, headers, {
      set: (carrier: Headers, key: string, value: string) => carrier.set(key, value)
    })
  );
  try {
    const response = await fetch(url, { ...options, headers });
    child.finish(response.status >= 500, { 'http.response.status_code': response.status });
    return response;
  } catch (error) {
    child.finish(true);
    throw error;
  }
}

export async function readerQuery<T>(fn: () => Promise<T>) {
  const span = begin('postgres.reader', SpanKind.CLIENT);
  try {
    const value = await span.run(fn);
    span.finish(false);
    return value;
  } catch (error) {
    span.finish(true);
    throw error;
  }
}
