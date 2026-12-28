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
import { Body } from '@nestjs/common';
import { Sessions, cookieName, type BrowserRequest } from './sessions.js';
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
    const config = this.sessions.scope;
    if (config) return { mode: 'better-auth' };
    return { mode: (process.env.FF_PROFILE ?? 'local') === 'local' ? 'local' : 'disabled' };
  }
  @Get('reader')
  @Header('Cache-Control', 'private, no-store')
  @HttpCode(204)
  async reader(@Req() req: BrowserRequest) {
    const config = this.sessions.scope;
    if (!config || !this.community) throw new ServiceUnavailableException();
    const identity = await config.resolve('reader', req);
    await this.community.requireActiveReader(identity.actor);
  }
  @Post(':area')
  @UseGuards(ThrottlerGuard)
  @Header('Cache-Control', 'private, no-store')
  async login(
    @Body() body: unknown,
    @Param('area') value: string,
    @Req() req: BrowserRequest,
    @Res({ passthrough: true }) res: ServerResponse
  ) {
    const config = this.sessions.scope,
      area = target(value);
    if (!config) throw new ServiceUnavailableException();
    const { id, proof, ttl } = await config.exchange(area, req, body);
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
    if (!this.sessions.scope) throw new ServiceUnavailableException();
    const cookies = await this.sessions.scope.logout(area, req);
    res.setHeader('Set-Cookie', [cookieName(area) + '=' + options + '0', ...cookies]);
    return { signedOut: true };
  }
}
