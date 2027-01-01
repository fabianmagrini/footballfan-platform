import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  Body,
  Inject,
  UseGuards,
  Header,
  ForbiddenException,
  BadRequestException,
  ServiceUnavailableException
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ServerResponse } from 'node:http';
import { Sessions, type BrowserRequest } from './sessions.js';
import { parent, enroll, factor } from './factors.js';
import { startInput } from '@footballfan/contracts/managed';
import { authorizationTarget } from '@footballfan/contracts/browser';
import { classifyCapacity } from '../db/capacity.js';
import { identityPath } from './managed.js';

@Controller('api/v1/identity')
@UseGuards(ThrottlerGuard)
export class BetterController {
  constructor(@Inject(Sessions) private sessions: Sessions) {}
  private get scope() {
    if (!this.sessions.scope) throw new ServiceUnavailableException();
    return this.sessions.scope;
  }
  @Post('start')
  @Header('Cache-Control', 'private, no-store')
  async start(
    @Req() req: BrowserRequest,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: ServerResponse
  ) {
    this.scope.headers(req);
    const input = startInput.safeParse(body);
    if (!input.success) throw new BadRequestException();
    const response = await this.scope.service.start(input.data.invitation);
    if (!response.ok) throw new BadRequestException();
    const target = authorizationTarget.parse({
      url: ((await response.json()) as { url: string }).url
    });
    res.setHeader('Set-Cookie', response.headers.getSetCookie());
    return target;
  }
  @Get('callback/google')
  async callback(@Req() req: BrowserRequest & { url: string }, @Res() res: ServerResponse) {
    const { origin, auth } = this.scope.service;
    const request = new Request(
      origin + identityPath + '/callback/google' + new URL(req.url, origin).search,
      {
        headers: this.scope.headers(req)
      }
    );
    // A database refusal can occur after state consumption. Never retry the callback.
    let ok = false;
    try {
      const result = await auth.handler(request);
      ok = result.status === 302 && result.headers.get('location') === origin + '/sign-in';
      if (ok) res.setHeader('Set-Cookie', result.headers.getSetCookie());
    } catch (error) {
      if (!classifyCapacity(error)) throw error;
    }
    res.writeHead(303, {
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      Location: ok ? '/sign-in?complete=1' : '/sign-in?failed=1'
    });
    res.end();
  }
  @Get('status')
  @Header('Cache-Control', 'private, no-store')
  async status(@Req() req: BrowserRequest) {
    const { user } = await parent(this.scope.service, this.scope.headers(req));
    const grant = async (area: 'community' | 'editorial') => {
      try {
        return await this.scope.service.admission.role(user.id, area);
      } catch (error) {
        if (error instanceof ForbiddenException) return undefined;
        throw error;
      }
    };
    const community = await grant('community');
    return {
      moderator: community?.role === 'moderator',
      participate: !!community,
      editorial: !!(await grant('editorial')),
      enrolled: !!user.twoFactorEnabled
    };
  }
  @Post('enroll')
  @Header('Cache-Control', 'private, no-store')
  setup(@Req() req: BrowserRequest, @Body() body: unknown) {
    return enroll(this.scope.service, this.scope.headers(req), body);
  }
  @Post('confirm')
  @Header('Cache-Control', 'private, no-store')
  async confirm(
    @Req() req: BrowserRequest,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: ServerResponse
  ) {
    const { result } = await factor(this.scope.service, this.scope.headers(req), body, true);
    res.setHeader('Set-Cookie', result.headers.getSetCookie());
    return {};
  }
  @Post('revoke')
  @Header('Cache-Control', 'private, no-store')
  async revoke(@Req() req: BrowserRequest, @Res({ passthrough: true }) res: ServerResponse) {
    res.setHeader('Set-Cookie', await this.scope.revokeAll(req));
    return {};
  }
}
