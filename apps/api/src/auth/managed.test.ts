import { BetterController } from './better.controller.js';
import { Sessions } from './sessions.js';
import type { ServerResponse } from 'node:http';
import { enroll, factor } from './factors.js';
import { resetFactor, ticketFor } from './recovery.js';
import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { Scope } from './scope.js';
import postgres from 'postgres';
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
    const db = postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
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
      const login = async (invitation?: string) => {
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
      const response = await login(await invite(db, 'personal', email, 'operator'));
      expect(response.headers.get('location')).toBe('/sign-in?complete=1');
      const headers = new Headers({ origin, cookie: cookies(response) });
      const active = await service.auth.api.getSession({ headers });
      expect((await admission.role(active!.user.id, 'reader')).role).toBe('contributor');
      expect((await pool.query('select "accessToken" from account')).rows).toEqual([
        { accessToken: null }
      ]);

      const req = { method: 'POST', headers: { origin, cookie: cookies(response) } };

      expect(await controller.status(req)).toEqual({ moderator: false, enrolled: false });
      await expect(
        controller.start(req, { redirect: 'evil' }, {} as ServerResponse)
      ).rejects.toThrow();
      const reader = await scope.exchange('reader', req, {});
      const read = {
        ...req,
        headers: { ...req.headers, cookie: req.headers.cookie + '; __Host-ff-reader=' + reader.id }
      };
      expect((await scope.resolve('reader', read)).role).toBe('contributor');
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
      const { uri } = await enroll(service, headers, { ticket: authorized });
      await expect(enroll(service, headers, { ticket })).rejects.toThrow();
      const code = await createOTP(base32.decode(new URL(uri).searchParams.get('secret')!)).totp();
      const setup = await factor(service, headers, { code }, true);
      await expect(scope.resolve('reader', read)).rejects.toThrow();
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
      await resetFactor(db, 'personal', active!.user.id, pool);
      expect((await pool.query('select * from "twoFactor"')).rows).toHaveLength(0);
      await expect(admission.actor(active!.user.id)).rejects.toThrow();
    } finally {
      await service.close();
      await db`drop schema if exists ${db(schema + '_identity')} cascade`;
      await db`drop schema if exists ${db(schema)} cascade`;
      await db.end();
    }
  }
);
