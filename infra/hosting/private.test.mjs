import test from 'node:test';
import assert from 'node:assert/strict';
import { privateAccess, localApi } from '../../apps/web/scripts/sidecar.mjs';

const cookie = '__Host-ff-reader=' + 'a'.repeat(43);
const request = (path, method = 'GET', value = '') =>
  new Request('https://example.org' + path, {
    method,
    headers: { cookie: value, authorization: 'Bearer forged', 'x-forwarded-for': '127.0.0.1' }
  });
const ok = () => new Response('fixture', { headers: { 'Cache-Control': 'public' } });
test('private gate checks before rendering, including metadata and alternate URLs', async () => {
  for (const path of [
    '/',
    '/stories/a',
    '/robots.txt',
    '/sitemap.xml',
    '/sign-in/',
    '/api/v1/feed',
    '/api/v1/auth/reader',
    '/api/v1/auth/config/',
    '/api/v1/reader/version'
  ]) {
    const res = await privateAccess(request(path), assert.fail);
    assert.equal(res.status, path.startsWith('/api/') ? 401 : 303);
    assert.match(res.headers.get('cache-control'), /no-store/);
    if (res.status === 303) assert.equal(res.headers.get('location'), '/sign-in');
  }
  for (const value of ['bad', cookie + '; ' + cookie])
    assert.equal(
      (await privateAccess(request('/api/v1/feed', 'GET', value), assert.fail, assert.fail)).status,
      401
    );
  for (const [path, method] of [
    ['/sign-in'],
    ['/api/v1/auth/config'],
    ['/api/v1/auth/reader', 'POST'],
    ['/api/v1/auth/reader', 'DELETE']
  ])
    assert.equal((await privateAccess(request(path, method), ok)).status, 200);
});
test('only explicit loopback success opens a private page', async () => {
  const req = request('/', 'GET', cookie + '; other=secret');
  for (const status of [200, 302, 401, 403, 500]) {
    const res = await privateAccess(req, assert.fail, async () => new Response(null, { status }));
    assert.equal(res.status, [401, 403].includes(status) ? 303 : 503);
  }
  assert.equal(
    (
      await privateAccess(req, assert.fail, async () => {
        throw Error();
      })
    ).status,
    503
  );
  const response = await privateAccess(req, ok, async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:3001/api/v1/auth/reader');
    assert.deepEqual(init.headers, { cookie });
    assert.equal(init.redirect, 'error');
    return new Response(null, { status: 204 });
  });
  assert.equal(await response.text(), 'fixture');
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  assert.match(response.headers.get('x-robots-tag'), /noindex/);
});
test('reader session exchange forwards only the reader cookie', async () => {
  const header = cookie + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=300';
  const response = await localApi(
    request('/api/v1/auth/reader', 'POST', cookie + '; other=secret'),
    'id',
    async (_, init) => {
      assert.equal(init.headers.get('cookie'), cookie);
      return new Response(null, { status: 201, headers: { 'set-cookie': header } });
    }
  );
  assert.equal(response.headers.get('set-cookie'), header);
});
