import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { importSPKI, jwtVerify } from 'jose';
export interface Member {
  headers: { authorization?: string };
  actor: string;
  moderator: boolean;
}

@Injectable()
export class MemberAccess implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Member>();
    const token = req.headers.authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
    if (!token) throw new UnauthorizedException();
    const { COMMUNITY_PUBLIC_KEY: key, COMMUNITY_ISSUER: issuer } = process.env;
    if (!key || !issuer) throw new ServiceUnavailableException();
    const publicKey = await importSPKI(key.replaceAll('\\n', '\n'), 'RS256').catch(() => {
      throw new ServiceUnavailableException();
    });
    const { payload: p } = await jwtVerify(token, publicKey, {
      issuer,
      audience: 'footballfan-community',
      algorithms: ['RS256'],
      requiredClaims: ['sub', 'iat', 'exp'],
      maxTokenAge: '15m'
    }).catch(() => {
      throw new UnauthorizedException();
    });
    if (
      typeof p.sub !== 'string' ||
      !p.sub.trim() ||
      p.sub.length > 180 ||
      p.email_verified !== true
    )
      throw new ForbiddenException();
    req.moderator = p.role === 'moderator' && Array.isArray(p.amr) && p.amr.includes('mfa');
    if (!req.moderator && p.role !== 'contributor') throw new ForbiddenException();
    req.actor = JSON.stringify([issuer, p.sub]);
    return true;
  }
}
