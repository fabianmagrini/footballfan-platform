import { authorize, bearer } from './identity.js';
import { operatingProfile } from '@footballfan/contracts/profiles';
import {
  auth0Settings,
  claimName,
  mfaName,
  mfaTime,
  type Auth0Settings,
  type Surface
} from '@footballfan/contracts';
import { UnauthorizedException, ServiceUnavailableException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export function provider() {
  const { FF_AUTH0_ISSUER: issuer, FF_AUTH0_CLIENT_ID: clientId } = process.env;
  if (issuer === undefined && clientId === undefined) return undefined;
  if (operatingProfile(process.env.FF_PROFILE).provider === 'local')
    throw new ServiceUnavailableException('Managed sign-in requires an admission profile');
  const config = auth0Settings.safeParse({ issuer, clientId });
  if (!config.success) throw new ServiceUnavailableException('Invalid identity configuration');
  return config.data;
}
export function validateIdentityRuntime() {
  if (!provider()) return;
  const {
    WEB_ORIGIN: origin,
    SESSION_DATABASE_URL: session,
    COMMUNITY_DATABASE_URL: community,
    EDITOR_DATABASE_URL: editor
  } = process.env;
  if (
    !origin?.startsWith('https://') ||
    !URL.canParse(origin) ||
    new URL(origin).origin !== origin ||
    ![session, community, editor].every(
      (url) => url && /^postgres(ql)?:\/\//.test(url) && URL.canParse(url)
    )
  )
    throw Error(
      'Managed sign-in requires an exact HTTPS origin and scoped session, community and editorial database URLs'
    );
}
let cached: { issuer: string; keys: ReturnType<typeof createRemoteJWKSet> } | undefined;
export async function verifyAuth0(config: Auth0Settings, area: Surface, authorization?: string) {
  const token = bearer(authorization);
  if (cached?.issuer !== config.issuer)
    cached = {
      issuer: config.issuer,
      keys: createRemoteJWKSet(new URL('.well-known/jwks.json', config.issuer), {
        cacheMaxAge: 300000,
        cooldownDuration: 30000,
        timeoutDuration: 5000
      })
    };
  const audience = 'footballfan-' + area;
  const { payload, protectedHeader } = await jwtVerify(token, cached.keys, {
    issuer: config.issuer,
    audience,
    algorithms: ['RS256'],
    requiredClaims: ['iat', 'exp', 'sub', 'azp'],
    maxTokenAge: '15m'
  }).catch(() => {
    throw new UnauthorizedException();
  });
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (
    !protectedHeader.kid ||
    payload.azp !== config.clientId ||
    aud.some((a) => a !== audience && a !== config.issuer + 'userinfo') ||
    typeof payload.sub !== 'string' ||
    !payload.sub.trim() ||
    payload.sub.length > 180 ||
    !Number.isSafeInteger(payload.iat) ||
    !Number.isSafeInteger(payload.exp)
  )
    throw new UnauthorizedException();
  const identity = authorize(
    area,
    payload[claimName],
    payload.sub,
    Math.min(payload.exp!, payload.iat! + 900),
    payload.iat!
  );
  if (identity.role === 'contributor') return identity;
  const factor = mfaTime.safeParse(payload[mfaName]);
  if (
    !factor.success ||
    factor.data > identity.authenticatedAt ||
    factor.data + 900 <= Math.floor(Date.now() / 1000)
  )
    throw new UnauthorizedException();
  return {
    ...identity,
    authenticatedAt: factor.data,
    expiry: Math.min(identity.expiry, factor.data + 900)
  };
}
