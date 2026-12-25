import { afterEach, expect, it, vi } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import type { ExecutionContext } from '@nestjs/common';
import { MemberAccess } from './access.js';
import type { Community } from './community.js';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('accepts overlapping keys then drops the retired key after refresh', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const issuer = 'https://issuer.test';
  vi.stubEnv('COMMUNITY_ISSUER', issuer);
  vi.stubEnv('COMMUNITY_JWKS_URL', issuer + '/keys');
  async function identity(kid: string) {
    const pair = await generateKeyPair('RS256');
    return {
      key: { ...(await exportJWK(pair.publicKey)), kid },
      token: await new SignJWT({ role: 'contributor', email_verified: true })
        .setSubject('fan')
        .setAudience('footballfan-community')
        .setIssuer(issuer)
        .setIssuedAt()
        .setExpirationTime('14m')
        .setProtectedHeader({ kid, alg: 'RS256' })
        .sign(pair.privateKey)
    };
  }
  const first = await identity('first'),
    next = await identity('next');
  let keys = [first.key, next.key];
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ keys })));
  const guard = new MemberAccess({ requireOpen: async () => {} } as unknown as Community);
  function check(token: string) {
    return guard.canActivate({
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', headers: { authorization: 'Bearer ' + token } })
      })
    } as unknown as ExecutionContext);
  }
  expect(await check(first.token)).toBe(true);
  expect(await check(next.token)).toBe(true);
  keys = [next.key];
  vi.setSystemTime(Date.now() + 301000);
  await expect(check(first.token)).rejects.toThrow('Unauthorized');
  expect(await check(next.token)).toBe(true);
});
