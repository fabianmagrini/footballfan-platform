import { it, expect } from 'vitest';
import { generateKeyPair, SignJWT } from 'jose';
import { betterFixture, betterExchange, origin } from './better.js';
import { clerk } from './clerk.js';
import { workos } from './workos.js';
import type { Approval, Lookup } from './candidate.js';

const pair = await generateKeyPair('RS256');
for (const name of ['better', 'clerk', 'workos']) {
  it(name + ' binds approval, role, user, session, issuer, verification and surface', async () => {
    const auth = betterFixture();
    const { test } = await auth.$context;
    const user = await test.saveUser(
      test.createUser({ emailVerified: true, email: 'member@example.org' })
    );
    const { headers, session } = await test.login({ userId: user.id });
    headers.set('origin', origin);
    const now = Math.floor(Date.now() / 1000);
    const grant: Approval = {
      issuer: origin,
      subject: user.id,
      sid: session.id,
      area: 'editorial',
      verified: true,
      role: 'editor',
      revoked: false,
      challenge: now
    };
    const token =
      'Bearer ' +
      (await new SignJWT({
        iss: origin,
        sub: user.id,
        sid: session.id,
        iat: now,
        exp: now + 600,
        aud: 'footballfan-editorial',
        ...(name === 'clerk'
          ? { sts: 'active', fva: [1, 0], azp: origin }
          : { auth_time: now, client_id: 'staff' })
      })
        .setProtectedHeader({ alg: 'RS256' })
        .sign(pair.privateKey));
    const exchange = (patch: Partial<Approval> = {}) => {
      const lookup: Lookup = () => Promise.resolve({ ...grant, ...patch });
      if (name === 'better') return betterExchange(auth, headers, 'editorial', lookup);
      const provider =
        name === 'clerk'
          ? clerk(origin, origin, pair.publicKey, lookup)
          : workos(origin, 'staff', pair.publicKey, lookup);
      return provider.verify('editorial', token);
    };
    expect((await exchange()).subject).toBe(user.id);
    for (const patch of [
      { sid: 'another' },
      { issuer: 'other' },
      { subject: 'other' },
      { area: 'community' as const },
      { role: 'moderator' },
      { verified: false },
      { revoked: true }
    ])
      await expect(exchange(patch)).rejects.toThrow();
    if (name === 'better') {
      await expect(exchange({ challenge: 0 })).rejects.toThrow();
      await expect(exchange({ challenge: now + 120 })).rejects.toThrow();
      headers.set('origin', 'https://other.example');
      await expect(exchange()).rejects.toThrow();
    }
  });
}
