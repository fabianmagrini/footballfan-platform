import { providerClaim, type Surface } from '@footballfan/contracts';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

export interface IdentityProvider {
  issuer: string;
  clientId: string;
  allowBearer: boolean;
  verify(area: Surface, authorization?: string): Promise<Identity>;
}
export type Identity = ReturnType<typeof authorize>;

export function bearer(authorization?: string) {
  const token = authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
  if (!token || token.length > 16384) throw new UnauthorizedException();
  return token;
}
export function authorize(
  area: Surface,
  raw: unknown,
  subject: string,
  expiry: number,
  authenticatedAt: number
) {
  const claim = providerClaim.safeParse(raw);
  if (!claim.success) throw new ForbiddenException();
  const { role, mfa } = claim.data;
  if (
    (area === 'community') !== (role === 'contributor' || role === 'moderator') ||
    (role !== 'contributor' && !mfa)
  )
    throw new ForbiddenException();
  return { subject, role, expiry, authenticatedAt };
}
