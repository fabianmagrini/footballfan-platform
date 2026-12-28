import { betterAuth } from 'better-auth';
import { twoFactor } from 'better-auth/plugins';
import { createAuthMiddleware, getOAuthState, addOAuthServerContext } from 'better-auth/api';
import { managedSettings, type ManagedSettings } from '@footballfan/contracts/managed';
import { ServiceUnavailableException } from '@nestjs/common';
import { type Admission, digest } from './admission.js';
import { identityPool } from './pool.js';
import type pg from 'pg';

export function managed(env: NodeJS.ProcessEnv = process.env) {
  const {
    FF_IDENTITY_SECRET,
    FF_GOOGLE_CLIENT_ID,
    FF_GOOGLE_CLIENT_SECRET,
    IDENTITY_DATABASE_URL
  } = env;
  if (
    [FF_IDENTITY_SECRET, FF_GOOGLE_CLIENT_ID, FF_GOOGLE_CLIENT_SECRET, IDENTITY_DATABASE_URL].every(
      (x) => x === undefined
    )
  )
    return;
  const parsed = managedSettings.safeParse(env);
  if (!parsed.success)
    throw new ServiceUnavailableException('Invalid managed identity configuration');
  return parsed.data;
}
export const identityPath = '/api/v1/identity';
export function createIdentity(
  config: ManagedSettings,
  admission: Admission,
  pool: pg.Pool = identityPool(config.IDENTITY_DATABASE_URL)
) {
  const origin = config.WEB_ORIGIN;
  async function invitation() {
    const key = (await getOAuthState())?.serverContext?.invitation;
    return typeof key === 'string' ? key : '';
  }
  const auth = betterAuth({
    appName: 'FootballFan',
    baseURL: origin,
    basePath: identityPath,
    trustedOrigins: [origin],
    secret: config.FF_IDENTITY_SECRET,
    database: pool,
    logger: { disabled: true },
    telemetry: { enabled: false },
    account: { accountLinking: { enabled: false }, updateAccountOnSignIn: false },
    session: { expiresIn: 900, disableSessionRefresh: true, cookieCache: { enabled: false } },
    rateLimit: { enabled: true, storage: 'database' },
    advanced: {
      useSecureCookies: true,
      cookiePrefix: 'ffba',
      ipAddress: { disableIpTracking: true }
    },
    socialProviders: {
      google: { clientId: config.FF_GOOGLE_CLIENT_ID, clientSecret: config.FF_GOOGLE_CLIENT_SECRET }
    },
    plugins: [twoFactor({ allowPasswordless: true })],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-in/social')
          await addOAuthServerContext({ invitation: ctx.headers?.get('x-invite-digest') ?? '' });
      })
    },
    databaseHooks: {
      account: {
        create: {
          before: (account) =>
            Promise.resolve({
              data: { ...account, accessToken: null, refreshToken: null, idToken: null }
            })
        }
      },
      user: {
        create: {
          before: async (user) =>
            (await admission.eligible(await invitation(), user.email, user.emailVerified))
              ? { data: user }
              : false,
          after: async (user) => admission.redeem(await invitation(), user.email, user.id)
        }
      }
    }
  });
  return {
    auth,
    admission,
    origin,
    secret: config.FF_IDENTITY_SECRET,
    close: () => pool.end(),
    start(token?: string) {
      const headers = new Headers({ origin });
      if (token) headers.set('x-invite-digest', digest(token));
      return auth.api.signInSocial({
        headers,
        body: { provider: 'google', callbackURL: origin + '/sign-in', disableRedirect: true },
        asResponse: true
      });
    }
  };
}
export type ManagedIdentity = ReturnType<typeof createIdentity>;
