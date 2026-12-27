import { workosClaims } from '@footballfan/contracts/candidates';
import { UnauthorizedException } from '@nestjs/common';
import { signed, type Lookup } from './candidate.js';
export function workos(issuer: string, clientId: string, key: CryptoKey, lookup: Lookup) {
  return signed(issuer, clientId, key, lookup, (raw) => {
    const parsed = workosClaims.safeParse(raw);
    if (
      !parsed.success ||
      parsed.data.client_id !== clientId ||
      parsed.data.auth_time > parsed.data.iat
    )
      throw new UnauthorizedException();
    const p = parsed.data;
    return { sub: p.sub, sid: p.sid, issued: p.auth_time, expiry: p.exp };
  });
}
