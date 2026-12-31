import test from 'node:test';
import assert from 'node:assert/strict';
import { maintenanceEnabled, maintenanceResponse } from '../../apps/web/scripts/sidecar.mjs';

test('only explicit Personal maintenance is accepted', () => {
  assert.equal(maintenanceEnabled({}), false);
  assert.equal(maintenanceEnabled({ FF_PROFILE: 'personal', FF_MAINTENANCE: 'true' }), true);
  for (const env of [
    { FF_PROFILE: 'beta', FF_MAINTENANCE: 'true' },
    { FF_PROFILE: 'personal', FF_MAINTENANCE: 'yes' }
  ])
    assert.throws(() => maintenanceEnabled(env));
});
test('maintenance responses cannot echo private paths or trigger automatic retries', async () => {
  for (const [method, path] of [
    ['GET', '/'],
    ['GET', '/api/v1/identity/callback/google'],
    ['POST', '/api/v1/submissions'],
    ['HEAD', '/'],
    ['OPTIONS', '/api/v1/feed']
  ]) {
    const response = maintenanceResponse(
      new Request('https://fixture.example' + path + '?code=private-code', {
        method,
        headers: { accept: 'text/html', cookie: 'secret' }
      })
    );
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    for (const name of ['retry-after', 'location', 'set-cookie'])
      assert.equal(response.headers.has(name), false);
    const text = await response.text();
    assert.doesNotMatch(text, /private-code|secret|script|href=/i);
    if (method === 'HEAD') assert.equal(text, '');
    else if (method === 'GET' && path === '/') assert.match(text, /<h1>FootballFan/);
    else assert.deepEqual(JSON.parse(text), { message: 'Service temporarily unavailable' });
  }
});
