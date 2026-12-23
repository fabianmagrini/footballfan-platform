import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { importSPKI, jwtVerify } from 'jose';

export interface EditorRequest {
  headers: { authorization?: string };
  editor: string;
}

@Injectable()
export class EditorAccess implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<EditorRequest>();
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
