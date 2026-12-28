import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { admit, type Lookup } from './candidate.js';
import type { Surface } from '@footballfan/contracts';
import { UnauthorizedException } from '@nestjs/common';
import { twoFactor, testUtils } from 'better-auth/plugins';
import { randomBytes } from 'node:crypto';

export const origin = 'https://fixture.example';
export function betterFixture(capture?: (token: string) => void) {
  return betterAuth({
    baseURL: origin,
    secret: randomBytes(32).toString('hex'),
    database: memoryAdapter({
      user: [],
      account: [],
      session: [],
      verification: [],
      twoFactor: []
    }),
    logger: { disabled: true },
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ token }) => {
        capture?.(token);
        return Promise.resolve();
      }
    },
    socialProviders: { google: { clientId: 'fixture', clientSecret: 'fixture' } },
    plugins: [twoFactor({ allowPasswordless: true }), testUtils()],
    session: { expiresIn: 900, disableSessionRefresh: true }
  });
}

export async function betterExchange(
  auth: ReturnType<typeof betterFixture>,
  headers: Headers,
  area: Surface,
  lookup: Lookup
) {
  if (headers.get('origin') !== origin) throw new UnauthorizedException();
  const current = await auth.api.getSession({ headers });
  if (!current?.user.emailVerified) throw new UnauthorizedException();
  const { session, user } = current;
  return admit(
    origin,
    area,
    {
      sid: session.id,
      sub: user.id,
      issued: Math.floor(session.createdAt.getTime() / 1000),
      expiry: Math.floor(session.expiresAt.getTime() / 1000)
    },
    lookup
  );
}
