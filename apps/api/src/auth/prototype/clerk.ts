import { clerkClaims } from '@footballfan/contracts/candidates';
import { UnauthorizedException } from '@nestjs/common';
import { signed, type Lookup } from './candidate.js';
export function clerk(issuer: string, origin: string, key: CryptoKey, lookup: Lookup) {
  return signed(issuer, origin, key, lookup, (raw) => {
    const parsed = clerkClaims.safeParse(raw);
    if (!parsed.success || parsed.data.azp !== origin) throw new UnauthorizedException();
    const p = parsed.data;
    // Ages are whole minutes. Use the oldest possible instant in the bucket.
    const oldest = (minutes: number) => p.iat - 60 * minutes - 59;
    return {
      sub: p.sub,
      sid: p.sid,
      issued: oldest(p.fva[0]),
      expiry: p.exp,
      factor: p.fva[1] < 0 ? 0 : oldest(p.fva[1])
    };
  });
}
