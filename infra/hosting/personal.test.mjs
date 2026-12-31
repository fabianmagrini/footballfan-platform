import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, SignJWT } from 'jose';
import { admit, publicOrigin } from './personal/access.mjs';
const pair = await generateKeyPair('RS256');
const env = {
  FF_MAINTENANCE: 'false',
  ACCESS_ISSUER: 'https://example.cloudflareaccess.com',
  ACCESS_AUD: 'a'.repeat(64)
};
const sign = (claims = {}) =>
  new SignJWT({
    type: 'app',
    aud: [env.ACCESS_AUD],
    iss: env.ACCESS_ISSUER,
    sub: 'reader',
    ...claims
  })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime(claims.exp ?? '1h')
    .sign(pair.privateKey);
const req = (jwt, url = publicOrigin) =>
  new Request(url, { headers: { 'cf-access-jwt-assertion': jwt } });
test('Access requires the configured application, human subject, signature and lifetime', async () => {
  const jwt = await sign();
  assert.equal(
    await admit(
      req(jwt),
      env,
      () => true,
      () => pair.publicKey
    ),
    true
  );
  for (const token of [
    '',
    jwt + 'x',
    ...(await Promise.all(
      [
        { aud: 'elsewhere' },
        { iss: 'elsewhere' },
        { exp: 1 },
        { sub: '' },
        { type: 'org' },
        { nbf: 9999999999 }
      ].map(sign)
    ))
  ]) {
    assert.equal((await admit(req(token), env, assert.fail, () => pair.publicKey)).status, 403);
  }
  for (const url of [
    'https://example.workers.dev',
    'http://personal.footballfan.com.au',
    publicOrigin + '.example.org'
  ])
    assert.equal((await admit(req(jwt, url), env, assert.fail, () => pair.publicKey)).status, 403);
  assert.equal(
    (
      await admit(req(jwt), env, assert.fail, () => {
        throw Error();
      })
    ).status,
    403
  );
});
test('maintenance and missing gate state stop even callbacks before key or origin access', async () => {
  for (const state of [undefined, 'true', 'invalid'])
    for (const path of ['/', '/assets/a.js', '/api/v1/identity/callback/google?code=private']) {
      const res = await admit(
        new Request(publicOrigin + path),
        { ...env, FF_MAINTENANCE: state },
        assert.fail,
        assert.fail
      );
      assert.equal(res.status, 503);
      assert.equal(res.headers.get('cache-control'), 'private, no-store');
      assert.doesNotMatch(await res.text(), /private/);
    }
});

import { gateway } from './personal/gateway.mjs';
import { handle } from './personal/worker.mjs';
const config = {
  ...env,
  GATEWAY_ORIGIN: 'https://gateway-123.australia-southeast1.run.app',
  APP_ORIGIN: 'https://app-123.australia-southeast1.run.app'
};
const metadata = () => new Response('app.id.token', { headers: { 'metadata-flavor': 'Google' } });
test('two hops preserve writes and secure cookies but replace credentials', async () => {
  const seen = [];
  const app = gateway(config, async (url, init) => {
    seen.push([url, init]);
    if (seen.length === 1) return metadata();
    return new Response('ok', {
      headers: [
        ['Set-Cookie', '__Host-ff-reader=a; Secure; HttpOnly; Path=/'],
        ['Set-Cookie', '__Secure-ffba.b=c; Secure; HttpOnly; Path=/'],
        ['Set-Cookie', 'CF_Authorization=secret'],
        ['Set-Cookie', '__Secure-ffba.x=x; Domain=example; HttpOnly; Secure'],
        ['cache-control', 'public'],
        ['authorization', 'secret']
      ]
    });
  });
  const request = new Request(publicOrigin + '/api/v1/comments?a=1', {
    method: 'POST',
    body: 'comment',
    headers: {
      origin: publicOrigin,
      'cf-access-jwt-assertion': await sign(),
      cookie: 'CF_Authorization=secret; __Host-ff-reader=a; __Secure-ffba.b=c',
      authorization: 'Bearer browser',
      'x-serverless-authorization': 'spoof',
      'x-forwarded-host': 'bad',
      'idempotency-key': 'unique'
    }
  });
  let first;
  const response = await handle(
    request,
    {
      ...config,
      GATEWAY: {
        fetch(url, init) {
          first = new Request(url, init);
          const hop = first.clone();
          hop.headers.set('authorization', 'Bearer worker');
          return app(hop);
        }
      }
    },
    () => pair.publicKey
  );
  assert.equal(await response.text(), 'ok');
  assert.equal(first.url, config.GATEWAY_ORIGIN + '/api/v1/comments?a=1');
  assert.equal(first.headers.has('x-serverless-authorization'), false);
  assert.equal(new URL(seen[0][0]).searchParams.get('audience'), config.APP_ORIGIN);
  assert.equal(seen[0][1].redirect, 'error');
  const [url, init] = seen[1];
  assert.equal(url, config.APP_ORIGIN + '/api/v1/comments?a=1');
  assert.equal(init.headers.get('x-serverless-authorization'), 'Bearer app.id.token');
  for (const headers of [first.headers, init.headers]) {
    for (const key of ['authorization', 'cf-access-jwt-assertion', 'x-forwarded-host'])
      assert.equal(headers.has(key), false);
    assert.equal(headers.get('cookie'), '__Host-ff-reader=a; __Secure-ffba.b=c');
    assert.equal(headers.get('idempotency-key'), 'unique');
  }
  assert.equal(await new Response(init.body).text(), 'comment');
  assert.equal(init.redirect, 'manual');
  assert.equal(response.headers.getSetCookie().length, 2);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.has('authorization'), false);
});
test('fail closed on routing, metadata, federation and redirects', async () => {
  for (const APP_ORIGIN of [
    config.GATEWAY_ORIGIN,
    'https://evil.example',
    config.APP_ORIGIN + '/x',
    config.APP_ORIGIN.replace('app-', 'tag---app-')
  ])
    assert.throws(() => gateway({ ...config, APP_ORIGIN }));
  let calls = 0;
  const app = gateway(config, () => {
    calls++;
    return new Response('bad');
  });
  assert.equal((await app(new Request(config.GATEWAY_ORIGIN))).status, 503);
  assert.equal((await app(new Request(config.GATEWAY_ORIGIN, { method: 'POST' }))).status, 403);
  assert.equal((await app(new Request(publicOrigin))).status, 503);
  assert.equal(calls, 1);
  for (const send of [
    () => {
      throw Error('private');
    },
    () => Response.redirect('https://evil.example', 303),
    () => new Response('secret', { status: 500 })
  ]) {
    const res = await handle(
      req(await sign()),
      { ...config, GATEWAY: { fetch: send } },
      () => pair.publicKey
    );
    assert.equal(res.status, 503);
    assert.equal(await res.text(), '');
    assert.equal(res.headers.has('location'), false);
  }
});

import { privateAccess, localApi } from '../../apps/web/scripts/sidecar.mjs';
test('Access alone grants no seat, callback is exact and withdrawal takes effect on reload', async () => {
  let reader = 204;
  const paths = [];
  const service = gateway(config, async (url, init) => {
    if (url.startsWith('http://metadata.google.internal/')) return metadata();
    if (init.headers.get('x-serverless-authorization') !== 'Bearer app.id.token')
      return new Response(null, { status: 403 });
    const request = new Request(url, init);
    paths.push(new URL(url).pathname);
    return privateAccess(
      request,
      () =>
        url.includes('/callback/google')
          ? localApi(
              request,
              'fixture',
              async () =>
                new Response(null, {
                  status: 303,
                  headers: {
                    location: '/sign-in?complete=1',
                    'set-cookie': '__Secure-ffba.session=fixture; HttpOnly; Secure; Path=/'
                  }
                })
            )
          : new Response('reader page'),
      async () => new Response(null, { status: reader })
    );
  });
  const jwt = await sign();
  const visit = (path, cookie = '', token = jwt) =>
    handle(
      new Request(publicOrigin + path, { headers: { 'cf-access-jwt-assertion': token, cookie } }),
      { ...config, GATEWAY: { fetch: (url, init) => service(new Request(url, init)) } },
      () => pair.publicKey
    );
  assert.equal((await visit('/')).headers.get('location'), '/sign-in');
  assert.equal((await visit('/api/v1/stories')).status, 401);
  const callback = await visit('/api/v1/identity/callback/google?state=fixture');
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get('location'), '/sign-in?complete=1');
  assert.equal(callback.headers.getSetCookie().length, 1);
  const cookie = '__Host-ff-reader=' + 'x'.repeat(43) + '; __Secure-ffba.session=fixture';
  assert.equal(await (await visit('/', cookie)).text(), 'reader page');
  reader = 403;
  assert.equal((await visit('/api/v1/stories', cookie)).status, 403);
  assert.equal((await visit('/', cookie)).headers.get('location'), '/sign-in');
  reader = 503;
  assert.equal((await visit('/', cookie)).status, 503);
  reader = 204;
  assert.equal((await visit('/', cookie)).status, 200);
  const before = paths.length;
  assert.equal((await visit('/', cookie, '')).status, 403);
  assert.equal(paths.length, before);
});

import { expectedPolicy, verifyPolicy } from './personal/policy.mjs';
test('independent policy review rejects bypass, excess grants and identity drift', () => {
  const ids = {
    account: 'b'.repeat(32),
    worker: 'worker-fixture',
    project: 'ff-fixture',
    number: '123456789012',
    gateway: config.GATEWAY_ORIGIN.replace('123', '123456789012'),
    application: config.APP_ORIGIN.replace('123', '123456789012')
  };
  const plan = expectedPolicy(ids);
  verifyPolicy(ids, structuredClone(plan));
  assert.notEqual(plan.gateway.runtime, plan.gateway.invokers[0]);
  assert.deepEqual(plan.application.invokers, [plan.gateway.runtime]);
  for (const mutate of [
    (p) => (p.worker.preview_urls = true),
    (p) => (p.worker.workers_dev = true),
    (p) => (p.worker.accessRequired = false),
    (p) => (p.worker.federated_credentials[0].target_url = ids.application),
    (p) => (p.worker.federated_credentials[0].scopes = ['cloud-platform']),
    (p) => (p.federation.execution = 'preview'),
    (p) => (p.federation.subject = 'worker:other'),
    (p) => (p.federation.issuer = 'https://example.org'),
    (p) => (p.federation.audience = 'other'),
    (p) => p.gateway.invokers.push('allUsers'),
    (p) => (p.gateway.iamRequired = false),
    (p) => (p.gateway.egress = 'PRIVATE_RANGES_ONLY'),
    (p) => p.application.invokers.push(plan.gateway.invokers[0]),
    (p) => (p.application.ingress = 'ALL'),
    (p) => (p.application.iamRequired = false),
    (p) => (p.application.api = 'https://external.example')
  ]) {
    const candidate = structuredClone(plan);
    mutate(candidate);
    assert.throws(() => verifyPolicy(ids, candidate), /Hold/);
  }
  assert.throws(() => expectedPolicy({ ...ids, number: '987654321' }));
});

test('only local GET story aliases can relay a 307', async () => {
  const jwt = await sign();
  for (const [path, location, status] of [
    ['/stories/old', '/stories/new-story', 307],
    ['/stories/old', '/stories/old', 503],
    ['/stories/old', '//evil.example/stories/new', 503],
    ['/stories/old', '/stories/new?code=secret', 503],
    ['/api/v1/identity/callback/google', '/stories/new', 503]
  ]) {
    const result = await handle(
      req(jwt, publicOrigin + path),
      {
        ...config,
        GATEWAY: { fetch: () => new Response(null, { status: 307, headers: { location } }) }
      },
      () => pair.publicKey
    );
    assert.equal(result.status, status);
    assert.equal(result.headers.get('location'), status === 307 ? location : null);
  }
});
