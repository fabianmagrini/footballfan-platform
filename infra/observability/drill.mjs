// Host-only exercise. No inherited database, cloud, webhook or ingestion configuration.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'ff-observe-'));
const children = [],
  notifications = [],
  logs = [];
const loop = '127.0.0.1';
const origin = (port) => 'http://' + loop + ':' + port;
const env = {
  PATH: process.env.PATH,
  HOME: temp,
  OTEL_TRACES_EXPORTER: 'none',
  NODE_ENV: 'test',
  API_PORT: '19091',
  API_HOST: loop,
  API_ORIGIN: origin(19091),
  WEB_PORT: '19092',
  WEB_HOST: loop,
  FF_TRACES_URL: origin(4318) + '/v1/traces',
  FF_METRICS_URL: origin(9090) + '/api/v1/otlp/v1/metrics'
};
function start(name, args, cwd = root) {
  const child = spawn(name, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child);
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (chunk) => logs.push(String(chunk)));
  child.on('error', (e) => logs.push(e.message));
  return child;
}
async function until(label, test) {
  for (let i = 0; i < 100; i++) {
    if (children.some((c) => c.exitCode !== null || !c.pid))
      throw Error('Process exited during ' + label);
    if (await test().catch(() => false)) return;
    await wait(400);
  }
  throw Error('Timed out: ' + label);
}
const sink = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const { receiver, alerts } = JSON.parse(body);
  for (const alert of alerts)
    if (req.url === '/' + receiver && alert.status === 'firing')
      notifications.push([receiver, alert.labels.alertname]);
  res.writeHead(200).end();
});
try {
  sink.listen(19094, loop);
  await once(sink, 'listening');
  const dir = join(root, 'infra/observability');
  start('jaeger', ['--config=jaeger.yaml'], dir);
  start(
    'alertmanager',
    [
      '--config.file=alertmanager.yml',
      '--cluster.listen-address=',
      '--web.listen-address=127.0.0.1:9093',
      '--storage.path=' + join(temp, 'am')
    ],
    dir
  );
  start(
    'prometheus',
    [
      '--config.file=prometheus.yml',
      '--web.enable-otlp-receiver',
      '--web.listen-address=127.0.0.1:9090',
      '--storage.tsdb.path=' + join(temp, 'tsdb')
    ],
    dir
  );
  start(process.execPath, ['apps/api/dist/main.js']);
  start(process.execPath, ['scripts/serve.mjs'], join(root, 'apps/web'));
  for (const url of [
    origin(9090) + '/-/ready',
    origin(9093) + '/-/ready',
    origin(16686) + '/api/v3/services',
    origin(19091) + '/api/v1/health',
    origin(19092) + '/robots.txt'
  ]) {
    await until(url, async () => (await fetch(url)).ok);
  }
  const response = await fetch(origin(19092) + '/?private=drill-secret', {
    headers: { accept: 'text/html' }
  });
  assert.match(await response.text(), /Matildas name squad/);
  const requestId = response.headers.get('x-request-id');
  assert.ok(requestId);
  const events = () =>
    logs
      .join('')
      .split('\n')
      .filter((l) => l.startsWith('{"service"'))
      .map((l) => JSON.parse(l));
  await until('correlated logs', async () => {
    const web = events().find((e) => e.requestId === requestId);
    return web?.traceId && events().some((e) => e.service === 'api' && e.traceId === web.traceId);
  });
  const traceId = events().find((e) => e.requestId === requestId)?.traceId;
  assert.ok(traceId);
  assert.ok(events().some((e) => e.service === 'api' && e.traceId === traceId));
  assert.ok(!JSON.stringify(events()).includes('drill-secret'));
  const worker = start(process.execPath, [
    '--input-type=module',
    '-e',
    `
   import {setupTelemetry,job,shutdown} from './packages/observability/dist/index.js';
   setupTelemetry('worker');
   await job('worker','feed.poll',()=>Promise.resolve('idle'));
   await shutdown();`
  ]);
  assert.equal((await once(worker, 'exit'))[0], 0);
  children.pop();
  await until('worker flush', async () => {
    const result = await (await fetch(origin(9090) + '/api/v1/query?query=ff_jobs_total')).json();
    return result.data.result.some(
      (row) =>
        row.metric.service === 'worker' && row.metric.result === 'idle' && row.value[1] === '1'
    );
  });
  const sample = start(process.execPath, [
    '--input-type=module',
    '-e',
    `
 import {setupTelemetry,instruments,shutdown} from './packages/observability/dist/index.js';
 setupTelemetry('monitor');
 instruments.snapshot({dead_polls:1,dead_deliveries:0,pending:2,oldest_pending_seconds:901,editorial_pending:3,safety_reports:1,ai_failures:1,ai_cost_micros:'0',ai_supported:1,ai_claims:2});
 await shutdown();`
  ]);
  assert.equal((await once(sample, 'exit'))[0], 0);
  children.pop();
  await until('distributed trace', async () => {
    const trace = await (await fetch(origin(16686) + '/api/v3/traces/' + traceId)).json();
    const names = (trace.result ?? trace).resourceSpans.flatMap((resource) =>
      resource.scopeSpans.flatMap((scope) => scope.spans.map((span) => span.name))
    );
    return (
      ['GET /', 'reader.fetch', 'GET /api/v1/feed'].every((n) => names.includes(n)) &&
      !JSON.stringify(trace).includes('drill-secret')
    );
  });
  await until('API and web histograms', async () => {
    const body = await (
      await fetch(origin(9090) + '/api/v1/query?query=ff_http_duration_seconds_count')
    ).json();
    return ['api', 'web'].every((service) =>
      body.data.result.some((r) => r.metric.service === service)
    );
  });
  await until('three alert receivers', async () =>
    [
      ['safety', 'SafetyReport'],
      ['editorial', 'ModelFailure'],
      ['operations', 'DeliveryLate'],
      ['operations', 'DeadLetter']
    ].every(([team, name]) =>
      notifications.some(([dest, alert]) => team === dest && name === alert)
    )
  );
  let queries = 0;
  for (const file of ['reader.json', 'operations.json']) {
    const dashboard = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    for (const panel of dashboard.panels) {
      const query = panel.targets[0].expr;
      const response = await fetch(
        origin(9090) + '/api/v1/query?query=' + encodeURIComponent(query)
      );
      assert.equal((await response.json()).status, 'success', query);
      queries++;
    }
  }
  console.log(JSON.stringify({ queries, event: 'observability.verified', traceId, notifications }));
} catch (error) {
  console.error(logs.join('').slice(-2500), notifications);
  throw error;
} finally {
  sink.close();
  await Promise.all(
    children
      .filter((c) => c.pid && c.exitCode === null)
      .map(async (c) => {
        const exit = once(c, 'exit');
        c.kill('SIGTERM');
        const timer = setTimeout(() => c.kill('SIGKILL'), 4000);
        await exit;
        clearTimeout(timer);
      })
  );
  rmSync(temp, { recursive: true, force: true });
}
