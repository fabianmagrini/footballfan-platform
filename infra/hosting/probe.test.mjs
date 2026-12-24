import { test } from 'node:test';
import assert from 'node:assert/strict';
import { probe } from './probe.mjs';

const origin = 'https://staging.footballfan.com.au';
const respond = async ({ pathname }) =>
  new Response(
    pathname === '/'
      ? 'Top stories'
      : JSON.stringify({ status: 'ready', stories: [], version: 'v1' }),
    { headers: { 'cache-control': 'no-store', 'x-reader-version': 'v1' } }
  );
test('requires reader freshness, readiness and SSR at one origin', async () => {
  await probe(origin, respond);
  for (const change of [
    (r) => r.headers.delete('cache-control'),
    (r) => r.headers.delete('x-reader-version'),
    (r) => r.headers.set('x-reader-version', 'stale')
  ])
    await assert.rejects(
      probe(origin, async (url) => {
        const r = await respond(url);
        change(r);
        return r;
      })
    );
  await assert.rejects(probe(origin, async () => new Response('', { status: 503 })));
});
