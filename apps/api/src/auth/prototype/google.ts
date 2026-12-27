import type { Surface } from '@footballfan/contracts';
import { googleProjects, googleToken } from '@footballfan/contracts/google';
import { UnauthorizedException } from '@nestjs/common';
import { authorize, bearer, type IdentityProvider } from '../identity.js';

// Inject getAuth(app) for each distinct Firebase Admin app. Never decode unsigned input.
interface AdminAuth {
  verifyIdToken(token: string, checkRevoked: boolean): Promise<unknown>;
}
export function googlePrototype(settings: unknown, admins: Record<Surface, AdminAuth>) {
  const projects = googleProjects.parse(settings);
  return (surface: Surface): IdentityProvider => {
    const project = projects[surface];
    const issuer = 'https://securetoken.google.com/' + project;
    return {
      issuer,
      clientId: 'project:' + project,
      allowBearer: false,
      async verify(area, header) {
        if (area !== surface) throw new UnauthorizedException();
        const token = bearer(header);
        const result = googleToken.safeParse(
          await admins[area].verifyIdToken(token, true).catch(() => null)
        );
        if (!result.success) throw new UnauthorizedException();
        const p = result.data,
          now = Math.floor(Date.now() / 1000);
        const expiry = Math.min(p.exp, p.auth_time + 900);
        if (
          p.iss !== issuer ||
          p.aud !== project ||
          p.uid !== p.sub ||
          p.auth_time > p.iat ||
          p.iat > now ||
          expiry <= now
        )
          throw new UnauthorizedException();
        return authorize(
          area,
          {
            role: p.footballfan_role,
            verified: p.email_verified,
            mfa: p.firebase.sign_in_second_factor === 'totp'
          },
          p.sub,
          expiry,
          p.auth_time
        );
      }
    };
  };
}
