import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Req,
  Res,
  Inject,
  ForbiddenException,
  Header,
  HttpCode,
  ServiceUnavailableException,
  UseGuards
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { surface } from '@footballfan/contracts';
import { Community } from '../community/community.js';
import { provider, verifyAuth0 } from './auth0.js';
import { Sessions, checkOrigin, cookieName, type BrowserRequest } from './sessions.js';
import type { ServerResponse } from 'node:http';
const options = '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=';
function target(value: string) {
  if (value === 'reader') return value;
  const result = surface.safeParse(value);
  if (!result.success) throw new ForbiddenException();
  return result.data;
}
@Controller('api/v1/auth')
export class IdentityController {
  constructor(
    @Inject(Sessions) private sessions: Sessions,
    @Inject(Community) private community: Community | null
  ) {}
  @Get('config')
  @Header('Cache-Control', 'private, no-store')
  settings() {
    const config = provider();
    if (config) return { mode: 'auth0', ...config };
    return { mode: (process.env.FF_PROFILE ?? 'local') === 'local' ? 'local' : 'disabled' };
  }
  @Get('reader')
  @Header('Cache-Control', 'private, no-store')
  @HttpCode(204)
  async reader(@Req() req: BrowserRequest) {
    const config = provider();
    if (!config || !this.community) throw new ServiceUnavailableException();
    const identity = await this.sessions.resolve(config, 'reader', req);
    await this.community.requireActiveReader(JSON.stringify([config.issuer, identity.subject]));
  }
  @Post(':area')
  @UseGuards(ThrottlerGuard)
  @Header('Cache-Control', 'private, no-store')
  async login(
    @Param('area') value: string,
    @Req() req: BrowserRequest,
    @Res({ passthrough: true }) res: ServerResponse
  ) {
    checkOrigin(req);
    const config = provider(),
      area = target(value);
    if (!config) throw new ServiceUnavailableException();
    const identity = await verifyAuth0(
      config,
      area === 'reader' ? 'community' : area,
      req.headers.authorization
    );
    if (area !== 'editorial') {
      if (!this.community) throw new ServiceUnavailableException();
      await this.community.requireOpen(JSON.stringify([config.issuer, identity.subject]));
    }
    const { id, proof, ttl } = await this.sessions.issue(config, area, identity);
    res.setHeader('Set-Cookie', cookieName(area) + '=' + id + options + ttl);
    return { proof };
  }
  @Delete(':area')
  @Header('Cache-Control', 'private, no-store')
  async logout(
    @Param('area') value: string,
    @Req() req: BrowserRequest,
    @Res({ passthrough: true }) res: ServerResponse
  ) {
    const area = target(value);
    await this.sessions.revoke(req, area);
    res.setHeader('Set-Cookie', cookieName(area) + '=' + options + '0');
    return { signedOut: true };
  }
}
