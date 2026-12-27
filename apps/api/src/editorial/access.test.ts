import { it, expect, vi, afterEach } from 'vitest';
import { generateKeyPair, SignJWT, exportSPKI } from 'jose';
import type { ExecutionContext } from '@nestjs/common';
import { EditorAccess, type EditorRequest } from './access.js';
afterEach(() => vi.unstubAllEnvs());
const pair = await generateKeyPair('RS256');
const publicKey = await exportSPKI(pair.publicKey);
async function authenticate(claims: Record<string, unknown>) {
  vi.stubEnv('EDITOR_PUBLIC_KEY', publicKey);
  vi.stubEnv('EDITOR_ISSUER', 'test');
  const jwt = await new SignJWT({
    sub: 'alice',
    iss: 'test',
    aud: 'footballfan-editorial',
    role: 'editor',
    amr: ['mfa'],
    exp: Math.floor(Date.now() / 1000) + 60,
    ...claims
  })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .sign(pair.privateKey);
  const req: EditorRequest = {
    method: 'GET',
    headers: { authorization: 'Bearer ' + jwt },
    editor: ''
  };
  await new EditorAccess().canActivate({
    switchToHttp: () => ({ getRequest: () => req })
  } as unknown as ExecutionContext);
  return req.editor;
}
it('binds the verified subject', async () => expect(await authenticate({})).toBe('alice'));
it.each([{ iss: 'other' }, { aud: 'other' }, { exp: 1 }, { sub: '' }])(
  'rejects invalid identity %j',
  async (claims) => {
    await expect(authenticate(claims)).rejects.toMatchObject({ status: 401 });
  }
);
it.each([{ role: 'contributor' }, { amr: ['pwd'] }])(
  'requires privileged MFA %j',
  async (claims) => {
    await expect(authenticate(claims)).rejects.toMatchObject({ status: 403 });
  }
);
