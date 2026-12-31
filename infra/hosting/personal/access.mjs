import { createRemoteJWKSet, jwtVerify } from 'jose';
import { maintenanceResponse } from '../../../apps/web/scripts/sidecar.mjs';

export const publicOrigin = 'https://personal.footballfan.com.au';
export function deny(status = 403) {
  return new Response(null, { status, headers: { 'cache-control': 'private, no-store' } });
}

// One bounded key cache per isolate. Never derive the key URL from token claims.
let cached;
function keys(issuer) {
  if (cached?.issuer !== issuer)
    cached = {
      issuer,
      resolve: createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer), {
        timeoutDuration: 3000
      })
    };
  return cached.resolve;
}
export async function admit(request, env, next, resolve = keys) {
  const url = new URL(request.url);
  if (
    url.origin !== publicOrigin ||
    url.username ||
    url.password ||
    (request.headers.has('host') && request.headers.get('host') !== url.host)
  )
    return deny();
  if (env.FF_MAINTENANCE !== 'false') return maintenanceResponse(request);
  const issuer = env.ACCESS_ISSUER,
    audience = env.ACCESS_AUD;
  const jwt = request.headers.get('cf-access-jwt-assertion');
  if (
    !jwt ||
    jwt.length > 16384 ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
    !/^[a-f0-9]{64}$/.test(audience)
  )
    return deny();
  try {
    const { payload } = await jwtVerify(jwt, resolve(issuer), {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'iat', 'sub']
    });
    if (
      payload.type !== 'app' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.iat > Date.now() / 1000
    )
      return deny();
  } catch {
    return deny();
  }
  return next();
}
