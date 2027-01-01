import { pooledDrill } from '../../test/pooled-drill.js';
import { personalDrill } from '../../test/personal-drill.js';
import { BetterController } from './better.controller.js';
import { Sessions } from './sessions.js';
import type { ServerResponse } from 'node:http';
import { enroll, factor } from './factors.js';
import { resetFactor, securitySnapshot, ticketFor } from './recovery.js';
import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { Scope } from './scope.js';
import postgres from 'postgres';
import pg from 'pg';
import { migrate } from '../db/migrate.js';
import { identityPool } from './pool.js';
import { createIdentity } from './managed.js';
import { Admission, invite } from './admission.js';
import { vi } from 'vitest';
import { expect, it } from 'vitest';
import { managed } from './managed.js';
it('rejects partial managed configuration without disclosing secrets', () => {
  expect(managed({})).toBeUndefined();
  expect(() => managed({ FF_GOOGLE_CLIENT_SECRET: 'private' })).toThrow(
    'Invalid managed identity configuration'
  );
});

const url = process.env.TEST_DATABASE_URL;
const sustained = process.env.FF_SUSTAINED_DRILL === '1';
if (
  sustained &&
  (!url ||
    !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
    new URL(url).search ||
    new URL(url).hash)
)
  throw Error('Disposable loopback TEST_DATABASE_URL required');
const origin = 'https://fixture.example';
function cookies(res: Response) {
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}
it.skipIf(!url)(
  'creates only invited Google identities and keeps credentials out of storage',
  async () => {
    const schema = 'ba_' + crypto.randomUUID().replaceAll('-', '');
    const db = postgres(url!, { max: 1, connection: { search_path: schema }, onnotice: () => {} });
    const pool = identityPool(url!, schema + '_identity');
    const admission = new Admission(db, 'personal');
    const email = 'friend@example.org';
    const service = createIdentity(
      {
        FF_PROFILE: 'personal',
        WEB_ORIGIN: origin,
        FF_IDENTITY_SECRET: crypto.randomUUID(),
        FF_GOOGLE_CLIENT_ID: 'fixture-client',
        FF_GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
        SESSION_DATABASE_URL: url!,
        COMMUNITY_DATABASE_URL: url!,
        EDITOR_DATABASE_URL: url!,
        IDENTITY_DATABASE_URL: url!
      },
      admission,
      pool
    );
    try {
      await db`create schema ${db(schema)}`;
      await migrate(db);
      const google = (await service.auth.$context).socialProviders[0]!;
      vi.spyOn(google, 'validateAuthorizationCode').mockResolvedValue({ accessToken: 'fixture' });
      vi.spyOn(google, 'getUserInfo').mockResolvedValue({
        user: { email, name: 'member', emailVerified: true },
        data: { sub: '1234' }
      });
      const scope = new Scope(service);
      const controller = new BetterController(new Sessions(db, scope));
      const login = async (invitation?: string, beforeCallback?: () => Promise<void>) => {
        const headers = new Headers();
        const res = {
          setHeader(key: string, values: string[]) {
            for (const value of values) headers.append(key, value);
          },
          writeHead(status: number, fields: Record<string, string>) {
            expect(status).toBe(303);
            for (const [k, v] of Object.entries(fields)) headers.set(k, v);
          },
          end() {}
        } as unknown as ServerResponse;
        const start = await controller.start(
          { method: 'POST', headers: { origin } },
          { invitation },
          res
        );
        const state = new URL(start.url).searchParams.get('state')!;
        const cookie = cookies(new Response(null, { headers }));
        headers.delete('set-cookie');
        await beforeCallback?.();
        await controller.callback(
          {
            method: 'GET',
            headers: { cookie },
            url: '/api/v1/identity/callback/google?code=fixture&state=' + encodeURIComponent(state)
          },
          res
        );
        return new Response(null, { headers });
      };
      const denied = await login();
      expect(denied.headers.get('location')).toBe('/sign-in?failed=1');
      expect((await pool.query('select id from "user"')).rows).toHaveLength(0);
      const invitation = await invite(db, 'personal', email, 'operator');
      // Refuse only the next callback's identity connections in this disposable fixture.
      expect(['localhost', '127.0.0.1']).toContain(new URL(url!).hostname);
      const role = 'blocked_' + crypto.randomUUID().replaceAll('-', '');
      const password = crypto.randomUUID();
      const original = { user: pool.options.user, password: pool.options.password };
      await db.unsafe(`CREATE ROLE ${role} LOGIN PASSWORD '${password}' CONNECTION LIMIT 0`);
      vi.mocked(google.validateAuthorizationCode).mockClear();
      try {
        const failed = await login(invitation, async () => {
          (await pool.connect()).release(true);
          Object.assign(pool.options, { user: role, password });
        });
        expect(failed.headers.get('location')).toBe('/sign-in?failed=1');
        expect(failed.headers.get('cache-control')).toBe('private, no-store');
        expect(failed.headers.get('referrer-policy')).toBe('no-referrer');
        expect(cookies(failed)).toBe('');
        expect(google.validateAuthorizationCode).not.toHaveBeenCalled();
      } finally {
        Object.assign(pool.options, original);
        await db`DROP ROLE ${db(role)}`;
      }
      expect((await pool.query('select id from session')).rows).toHaveLength(0);
      // Simulate losing the response after Better Auth has already committed.
      const handle = service.auth.handler;
      const handler = vi.spyOn(service.auth, 'handler').mockImplementationOnce(async (request) => {
        const committed = await handle(request);
        expect(committed.headers.get('location')).toBe(origin + '/sign-in');
        throw Object.assign(new pg.DatabaseError('private detail', 0, 'error'), {
          code: '53300',
          severity: 'FATAL'
        });
      });
      const uncertain = await login(invitation);
      expect(handler).toHaveBeenCalledTimes(1);
      handler.mockRestore();
      expect(uncertain.headers.get('location')).toBe('/sign-in?failed=1');
      expect(cookies(uncertain)).toBe('');
      expect((await pool.query('select id from session')).rows).toHaveLength(1);
      vi.mocked(google.validateAuthorizationCode).mockClear();
      const response = await login();
      expect(google.validateAuthorizationCode).toHaveBeenCalledTimes(1);
      expect(response.headers.get('location')).toBe('/sign-in?complete=1');
      const headers = new Headers({ origin, cookie: cookies(response) });
      const active = await service.auth.api.getSession({ headers });
      expect((await admission.role(active!.user.id, 'reader')).role).toBe('contributor');
      expect((await pool.query('select "accessToken" from account')).rows).toEqual([
        { accessToken: null }
      ]);

      const req = { method: 'POST', headers: { origin, cookie: cookies(response) } };

      expect(await controller.status(req)).toEqual({
        moderator: false,
        enrolled: false,
        participate: true,
        editorial: false
      });
      await expect(
        controller.start(req, { redirect: 'evil' }, {} as ServerResponse)
      ).rejects.toThrow();
      const reader = await scope.exchange('reader', req, {});
      const read = {
        ...req,
        headers: { ...req.headers, cookie: req.headers.cookie + '; __Host-ff-reader=' + reader.id }
      };
      expect((await scope.resolve('reader', read)).role).toBe('contributor');
      const members = [req];
      for (const id of ['2001', '2002']) {
        const address = 'member' + id + '@example.org';
        vi.mocked(google.getUserInfo).mockResolvedValueOnce({
          user: { email: address, name: 'member', emailVerified: true },
          data: { sub: id }
        });
        const friend = await login(await invite(db, 'personal', address, 'operator'));
        expect(friend.headers.get('location')).toBe('/sign-in?complete=1');
        members.push({ method: 'POST', headers: { origin, cookie: cookies(friend) } });
      }
      await personalDrill(
        url!,
        async () => {
          expect((await scope.resolve('reader', read)).role).toBe('contributor');
        },
        (checks, limited) =>
          pooledDrill(url!, schema, db, scope, members, checks, limited, sustained)
      );
      await expect(
        scope.resolve('reader', {
          ...read,
          headers: { ...read.headers, origin: 'https://other.example' }
        })
      ).rejects.toThrow();
      await expect(
        scope.resolve('reader', {
          ...read,
          headers: { ...read.headers, authorization: 'Bearer old' }
        })
      ).rejects.toThrow();
      await expect(scope.exchange('editorial', req, {})).rejects.toThrow();
      const ticket = 'a'.repeat(43);
      await expect(enroll(service, headers, { ticket })).rejects.toThrow();
      const authorized = await ticketFor(db, active!.user.id, 'operator');
      const snapshot = () => securitySnapshot(db, 'personal', active!.user.id);
      await expect(securitySnapshot(db, 'beta', active!.user.id)).rejects.toThrow(
        'Unknown identity'
      );
      expect(await snapshot()).toMatchObject({ factor: 'absent', ticket: 'unused' });
      const old = await enroll(service, headers, { ticket: authorized });
      expect(Date.parse(old.expiresAt)).toBeGreaterThan(Date.now());
      await db`update factor_setup set expires_at=now()-interval '1 second' where user_id=${active!.user.id}`;
      await expect(factor(service, headers, { code: '000000' }, true)).rejects.toMatchObject({
        status: 410
      });
      const replacement = await ticketFor(db, active!.user.id, 'operator');
      const { uri } = await enroll(service, headers, { ticket: replacement });
      expect(uri === old.uri).toBe(false);
      await expect(enroll(service, headers, { ticket: replacement })).rejects.toThrow();

      await expect(enroll(service, headers, { ticket })).rejects.toThrow();
      expect(await snapshot()).toMatchObject({ factor: 'pending', ticket: 'claimed' });
      await expect(enroll(service, headers, { ticket: authorized })).rejects.toThrow();
      const code = await createOTP(base32.decode(new URL(uri).searchParams.get('secret')!)).totp();
      const setup = await factor(service, headers, { code }, true);
      await expect(scope.resolve('reader', read)).rejects.toThrow();
      expect(await snapshot()).toMatchObject({ factor: 'enabled', ticket: 'absent' });
      const rotated = new Headers({ origin, cookie: cookies(setup.result) });
      await expect(factor(service, rotated, { code }, false)).rejects.toThrow();
      expect((await service.auth.api.getSession({ headers: rotated }))?.user.twoFactorEnabled).toBe(
        true
      );
      await expect(factor(service, headers, { code }, false)).rejects.toThrow();
      const final = { method: 'POST', headers: { origin, cookie: cookies(setup.result) } };
      const action = await scope.exchange('community', final, {});
      const scoped = {
        method: 'GET',
        headers: {
          cookie: final.headers.cookie + '; __Host-ff-community=' + action.id,
          'x-ff-session': action.proof!
        }
      };
      expect((await scope.resolve('community', scoped)).role).toBe('contributor');
      await expect(scope.resolve('editorial', scoped)).rejects.toThrow();
      await scope.logout('reader', final);
      await expect(scope.resolve('community', scoped)).rejects.toThrow();
      expect(await service.auth.api.getSession({ headers: rotated })).toBeNull();
      // Reader logout leaves the earlier parent from the interrupted callback.
      expect((await snapshot()).parents).toBeGreaterThan(0);
      const again = await login();
      const device = { method: 'POST', headers: { origin, cookie: cookies(again) } };
      await scope.exchange('reader', device, {});
      expect((await snapshot()).scoped).toBeGreaterThan(0);
      // Interrupt revocation between the primary and scoped session deletes.
      const remove = service.auth.api.revokeSessions;
      const interrupted = vi
        .spyOn(service.auth.api, 'revokeSessions')
        .mockImplementationOnce(async () => {
          await remove({ headers: scope.headers(device) });
          throw new Error('interrupted');
        });
      await expect(scope.revokeAll(device)).rejects.toThrow('interrupted');
      interrupted.mockRestore();
      const partial = await snapshot();
      expect(partial.parents).toBe(0);
      expect(partial.scoped).toBeGreaterThan(0);
      await expect(scope.exchange('reader', device, {})).rejects.toThrow();
      const fresh = { method: 'POST', headers: { origin, cookie: cookies(await login()) } };
      await scope.revokeAll(fresh);
      await expect(scope.exchange('reader', fresh, {})).rejects.toThrow();
      expect(await snapshot()).toEqual({
        factor: 'enabled',
        ticket: 'absent',
        parents: 0,
        scoped: 0,
        suspended: false
      });
      await expect(scope.exchange('reader', device, {})).rejects.toThrow();
      await resetFactor(db, 'personal', active!.user.id, pool);
      expect((await pool.query('select * from "twoFactor"')).rows).toHaveLength(0);
      expect(await snapshot()).toMatchObject({ factor: 'absent', suspended: true });
      await expect(admission.actor(active!.user.id)).rejects.toThrow();
    } finally {
      await service.close();
      await db`drop schema if exists ${db(schema + '_identity')} cascade`;
      await db`drop schema if exists ${db(schema)} cascade`;
      await db.end();
    }
  },
  sustained ? 150_000 : 60_000
);
