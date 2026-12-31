import { createServer } from 'node:http';
import request from 'supertest';
import { expect, it } from 'vitest';
import { admission, maintenanceEnabled } from './maintenance.js';

it('blocks requests before guards and reserves only exact process health', async () => {
  let held = true;
  const gate = admission(() => held);
  let calls = 0;
  const http = request(
    createServer((req, res) =>
      gate(req, res, () => {
        calls++;
        res.end('ok');
      })
    )
  );
  await http.get('/api/v1/health').expect(200);
  for (const path of [
    '/api/v1/health?extra=1',
    '/api/v1/ready',
    '/api/v1/identity/callback/google?code=sensitive',
    '/api/v1/feed'
  ]) {
    const result = await http.get(path).expect(503);
    expect(result.headers['retry-after']).toBeUndefined();
    expect(result.headers['cache-control']).toBe('private, no-store');
    expect(result.body).toEqual({ message: 'Service temporarily unavailable' });
  }
  await http.post('/api/v1/health').expect(503);
  await http.post('/api/v1/submissions').send({}).expect(503);
  expect(calls).toBe(1);
  held = false;
  await http.get('/api/v1/ready').expect(200);
});
it('refuses malformed flags or accidental activation on other profiles', () => {
  expect(maintenanceEnabled({})).toBe(false);
  expect(maintenanceEnabled({ FF_PROFILE: 'personal', FF_MAINTENANCE: 'true' })).toBe(true);
  for (const env of [
    { FF_PROFILE: 'personal', FF_MAINTENANCE: 'yes' },
    { FF_PROFILE: 'beta', FF_MAINTENANCE: 'true' }
  ])
    expect(() => maintenanceEnabled(env)).toThrow();
});
