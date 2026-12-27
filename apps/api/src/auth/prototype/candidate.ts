import type { Surface } from '@footballfan/contracts';
import { jwtVerify } from 'jose';
import { UnauthorizedException } from '@nestjs/common';
import { authorize, bearer, type IdentityProvider } from '../identity.js';

export type Evidence = {
  sub: string;
  sid: string;
  issued: number;
  expiry: number;
  factor?: number;
};
export interface Approval {
  issuer: string;
  subject: string;
  sid: string;
  area: Surface;
  verified: boolean;
  role: string;
  challenge?: number;
  revoked: boolean;
}
// Read only trusted server records. The caller cannot submit role or factor evidence.
export type Lookup = (
  issuer: string,
  subject: string,
  sid: string,
  area: Surface
) => Promise<Approval | undefined>;
export async function admit(issuer: string, area: Surface, e: Evidence, lookup: Lookup) {
  const r = await lookup(issuer, e.sub, e.sid, area);
  const now = Math.floor(Date.now() / 1000);
  if (
    !r ||
    r.revoked !== false ||
    r.issuer !== issuer ||
    r.subject !== e.sub ||
    r.sid !== e.sid ||
    r.area !== area ||
    e.issued > now ||
    e.expiry <= now ||
    e.issued + 900 <= now
  )
    throw new UnauthorizedException();
  const factor = e.factor ?? r.challenge;
  const mfa = factor !== undefined && factor >= e.issued && factor <= now && factor + 300 > now;
  return authorize(
    area,
    { verified: r.verified, role: r.role, mfa },
    e.sub,
    Math.min(e.expiry, e.issued + 900, r.role === 'contributor' ? Infinity : (factor ?? 0) + 300),
    e.issued
  );
}
export function signed(
  issuer: string,
  clientId: string,
  key: CryptoKey,
  lookup: Lookup,
  decode: (raw: unknown) => Evidence
): IdentityProvider {
  return {
    issuer,
    clientId,
    allowBearer: false,
    async verify(area, header) {
      const { payload } = await jwtVerify(bearer(header), key, {
        algorithms: ['RS256'],
        issuer,
        audience: 'footballfan-' + area,
        requiredClaims: ['exp', 'iat', 'sid', 'sub'],
        maxTokenAge: '15m'
      }).catch(() => {
        throw new UnauthorizedException();
      });
      if (payload.aud !== 'footballfan-' + area) throw new UnauthorizedException();
      return admit(issuer, area, decode(payload), lookup);
    }
  };
}
