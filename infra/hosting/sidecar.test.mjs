import assert from 'node:assert/strict';
import test from 'node:test';
import { localApi, privateAccess } from '../../apps/web/scripts/sidecar.mjs';
test('fixed private sidecar forwards member mutations and reader version without caching', async () => {
  const response = await localApi(
    new Request('https://untrusted.invalid/api/v1/comments?q=1', {
      method: 'POST',
      headers: {
        authorization: 'Bearer test',
        cookie: 'bad',
        'x-forwarded-for': 'bad',
        'idempotency-key': 'key'
      },
      body: '{}'
    }),
    'trace',
    async (url, init) => {
      assert.equal(url, 'http://127.0.0.1:3001/api/v1/comments?q=1');
      assert.equal(init.method, 'POST');
      assert.equal(init.redirect, 'error');
      assert.equal(init.headers.get('authorization'), 'Bearer test');
      assert.equal(init.headers.get('idempotency-key'), 'key');
      assert.equal(init.headers.has('cookie'), false);
      assert.equal(init.headers.has('x-forwarded-for'), false);
      assert.equal(await new Response(init.body).text(), '{}');
      return new Response('ok', {
        status: 201,
        headers: { 'x-reader-version': 'v', 'cache-control': 'public', 'set-cookie': 'bad' }
      });
    }
  );
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('x-reader-version'), 'v');
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.equal(response.headers.has('set-cookie'), false);
  assert.equal(
    (await localApi(new Request('https://example.org/api/../admin'), 'trace', assert.fail)).status,
    404
  );
});

test('an unavailable sidecar fails closed without caching or exposing error text', async () => {
  const result = await localApi(new Request('http://example.org/api/v1/ready'), 'trace', () =>
    Promise.reject(Error('private'))
  );
  assert.equal(result.status, 503);
  assert.equal(await result.text(), '');
  assert.match(result.headers.get('cache-control'), /no-store/);
});

test('only explicit session calls relay FootballFan cookies and original CSRF context', async () => {
  const origin = 'https://reader.example',
    cookie = '__Host-ff-community=' + 'x'.repeat(43);
  const set = cookie + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=300';
  const relay = async (area, proof = true) =>
    localApi(
      new Request(origin + '/api/v1/auth/' + area, {
        method: 'POST',
        headers: {
          origin,
          cookie: 'other=secret; ' + cookie,
          ...(proof ? { 'x-ff-session': 'test' } : {})
        }
      }),
      'id',
      async (url, init) => {
        assert.equal(init.headers.get('cookie'), proof ? cookie : null);
        assert.equal(init.headers.get('origin'), origin);
        return new Response(null, { headers: { 'set-cookie': set } });
      }
    );
  assert.equal((await relay('community')).headers.get('set-cookie'), set);
  assert.equal((await relay('editorial')).headers.get('set-cookie'), null);
  await relay('community', false);
});

test('only fixed callbacks relay isolated secure state and primary cookies', async () => {
  const base = 'https://reader.example/api/v1/identity/';
  const req = new Request(base + 'callback/google?state=fixture', {
    headers: { cookie: '__Secure-ffba.state=test; other=private' }
  });
  for (const location of ['/sign-in?complete=1', 'https://other.example']) {
    const result = await localApi(req, 'id', async (url, init) => {
      assert.equal(init.redirect, 'manual');
      assert.equal(init.headers.get('cookie'), '__Secure-ffba.state=test');
      const headers = new Headers({ location });
      for (const key of ['__Secure-ffba.state', '__Secure-ffba.session_token', 'bad'])
        headers.append('set-cookie', key + '=test; Path=/; HttpOnly; Secure; SameSite=Lax');
      return new Response(null, { status: 303, headers });
    });
    assert.equal(result.status, location.startsWith('/') ? 303 : 503);
    assert.equal(result.headers.getSetCookie().length, result.status === 303 ? 2 : 0);
  }
  assert.equal(
    (await localApi(new Request(base + 'list-sessions'), 'id', assert.fail)).status,
    404
  );
});

test('reader overload blocks writes and page redirects until a fresh access check succeeds', async () => {
  let dispatched = 0;
  let checks = 0;
  const request = (path, method, status) =>
    privateAccess(
      new Request('https://reader.example' + path, {
        method,
        headers: { cookie: '__Host-ff-reader=' + 'a'.repeat(43) }
      }),
      async () => {
        dispatched++;
        return new Response(null, { status: 204 });
      },
      async () => {
        checks++;
        return new Response(null, { status });
      }
    );
  for (const [path, method] of [
    ['/api/v1/comments', 'POST'],
    ['/', 'GET']
  ]) {
    const response = await request(path, method, 503);
    assert.equal(response.status, 503);
    assert.equal(response.headers.has('location'), false);
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  assert.equal(dispatched, 0);
  assert.equal((await request('/', 'GET', 204)).status, 204);
  assert.equal(checks, 3);
  assert.equal(dispatched, 1);
});

test('a lost response after forwarding a mutation never triggers sidecar replay', async () => {
  let attempts = 0;
  const result = await localApi(
    new Request('https://reader.example/api/v1/comments', { method: 'POST', body: '{}' }),
    'trace',
    async () => {
      attempts++;
      throw Error('unknown commit outcome');
    }
  );
  assert.equal(result.status, 503);
  assert.equal(attempts, 1);
  assert.equal(await result.text(), '');
});
