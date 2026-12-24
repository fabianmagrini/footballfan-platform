import assert from 'node:assert/strict';

export async function probe(origin, request = fetch) {
  async function read(path) {
    const response = await request(new URL(path, origin), {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
      headers: { accept: path === '/' ? 'text/html' : 'application/json' }
    });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/i, path);
    return response;
  }
  assert.equal((await (await read('/api/v1/ready')).json()).status, 'ready');
  const feed = await read('/api/v1/feed');
  const version = feed.headers.get('x-reader-version');
  assert.ok(version);
  assert.ok(Array.isArray((await feed.json()).stories));
  assert.equal((await (await read('/api/v1/reader/version')).json()).version, version);
  assert.match(await (await read('/')).text(), /Top stories/);
}
