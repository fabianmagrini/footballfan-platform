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
import { importSPKI, jwtVerify } from 'jose';

export interface EditorRequest {
  method: string;
  headers: { authorization?: string };
  editor: string;
}

@Injectable()
export class EditorAccess implements CanActivate {
  constructor(@Inject(Sessions) private sessions = new Sessions()) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<EditorRequest>();
    const config = provider();
    if (config) {
      const identity = await this.sessions.resolve(config, 'editorial', req);
      req.editor = JSON.stringify([config.issuer, identity.subject]);
      return true;
    }
    if ((process.env.FF_PROFILE ?? 'local') !== 'local') throw new ServiceUnavailableException();
    const token = req.headers.authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
    if (!token) throw new UnauthorizedException();
    const { EDITOR_PUBLIC_KEY, EDITOR_ISSUER } = process.env;
    if (!EDITOR_PUBLIC_KEY || !EDITOR_ISSUER)
      throw new ServiceUnavailableException('Editorial identity unavailable');
    const key = await importSPKI(EDITOR_PUBLIC_KEY.replaceAll('\\n', '\n'), 'RS256').catch(() => {
      throw new ServiceUnavailableException();
    });
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['RS256'],
      issuer: EDITOR_ISSUER,
      audience: 'footballfan-editorial',
      requiredClaims: ['exp', 'iat', 'sub'],
      maxTokenAge: '15m'
    }).catch(() => {
      throw new UnauthorizedException();
    });
    if (typeof payload.sub !== 'string' || !payload.sub.trim()) throw new UnauthorizedException();
    if (
      typeof payload.role !== 'string' ||
      !['editor', 'administrator'].includes(payload.role) ||
      !Array.isArray(payload.amr) ||
      !payload.amr.includes('mfa')
    )
      throw new ForbiddenException();
    req.editor = payload.sub;
    return true;
  }
}
