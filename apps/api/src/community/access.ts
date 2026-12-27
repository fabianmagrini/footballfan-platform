import { provider } from '../auth/runtime.js';
import { Sessions } from '../auth/sessions.js';
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { Community } from './community.js';
import { createRemoteJWKSet, importSPKI, jwtVerify } from 'jose';
export interface Member {
  method: string;
  headers: { authorization?: string };
  actor: string;
  moderator: boolean;
}

@Injectable()
export class MemberAccess implements CanActivate {
  constructor(
    @Inject(Community) private community: Community | null,
    @Inject(Sessions) private sessions = new Sessions()
  ) {}
  private jwks?: ReturnType<typeof createRemoteJWKSet>;
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Member>();
    const config = provider();
    if (config) {
      const identity = await this.sessions.resolve(config, 'community', req);
      req.actor = JSON.stringify([config.issuer, identity.subject]);
      req.moderator = identity.role === 'moderator';
    } else {
      if ((process.env.FF_PROFILE ?? 'local') !== 'local') throw new ServiceUnavailableException();
      const token = req.headers.authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
      if (!token) throw new UnauthorizedException();
      const { COMMUNITY_PUBLIC_KEY: key, COMMUNITY_ISSUER: issuer } = process.env;
      const uri = process.env.COMMUNITY_JWKS_URL;
      if ((!key && !uri) || !issuer || (uri && !uri.startsWith('https://')))
        throw new ServiceUnavailableException();
      const publicKey = uri
        ? (this.jwks ??= createRemoteJWKSet(new URL(uri), {
            cacheMaxAge: 300000,
            cooldownDuration: 30000
          }))
        : await importSPKI(key!.replaceAll('\\n', '\n'), 'RS256').catch(() => {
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
    }
    if (!this.community) throw new ServiceUnavailableException();
    await this.community.requireOpen(req.actor);
    if (req.method !== 'GET') await this.community.limit(req.actor, context.getHandler().name);
    return true;
  }
}
