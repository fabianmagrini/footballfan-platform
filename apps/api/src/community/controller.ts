import {
  ForbiddenException,
  Query,
  Put,
  Delete,
  Patch,
  Controller,
  UseGuards,
  Get,
  Post,
  Header,
  Headers,
  Body,
  Param,
  Req,
  Inject,
  BadRequestException,
  ServiceUnavailableException,
  HttpCode
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  actionInput,
  reportInput,
  commentInput,
  editInput,
  submissionInput,
  decisionKey
} from '@footballfan/contracts';
import { MemberAccess, type Member } from './access.js';
import { Community } from './community.js';
function parse<T>(
  schema: { safeParse: (input: unknown) => { success: true; data: T } | { success: false } },
  input: unknown
) {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestException();
  return result.data;
}
@Controller('api/v1')
@UseGuards(ThrottlerGuard, MemberAccess)
export class CommunityController {
  constructor(@Inject(Community) private service: Community | null) {}
  private get store() {
    if (!this.service) throw new ServiceUnavailableException();
    return this.service;
  }
  @Delete('account')
  close(@Req() req: Member, @Headers('x-confirm-closure') confirm: string) {
    if (confirm !== 'DELETE') throw new BadRequestException();
    return this.store.close(req.actor);
  }
  @Post('submissions')
  @HttpCode(202)
  submit(@Req() req: Member, @Headers('idempotency-key') key: unknown, @Body() body: unknown) {
    if (process.env.COMMUNITY_SUBMISSIONS_ENABLED !== 'true')
      throw new ServiceUnavailableException();
    const input = parse(submissionInput, body);
    return this.store.submit(req.actor, parse(decisionKey, key), input.url, input.context);
  }
  @Get('submissions/:id')
  @Header('Cache-Control', 'private, no-store')
  status(@Req() req: Member, @Param('id') id: string) {
    return this.store.status(req.actor, parse(decisionKey, id));
  }

  @Post('reports') report(@Req() req: Member, @Body() body: unknown) {
    const input = parse(reportInput, body);
    return this.store.report(req.actor, input.storyId, input.reason, input.detail, input.commentId);
  }
  @Get('admin/reports')
  @Header('Cache-Control', 'private, no-store')
  reports(@Req() req: Member, @Query('page') page: unknown = '0') {
    if (!req.moderator) throw new ForbiddenException();
    if (typeof page !== 'string' || !/^\d{1,6}$/.test(page)) throw new BadRequestException();
    return this.store.moderation.queue(Number(page));
  }
  @Post('admin/reports/:id/actions')
  decide(
    @Req() req: Member,
    @Param('id') id: string,
    @Headers('idempotency-key') key: unknown,
    @Body() body: unknown
  ) {
    if (!req.moderator) throw new ForbiddenException();
    return this.store.moderation.decide(
      req.actor,
      parse(decisionKey, key),
      parse(decisionKey, id),
      parse(actionInput, body)
    );
  }
  @Put('stories/:id/vote') vote(@Req() req: Member, @Param('id') id: string) {
    return this.store.vote(req.actor, id, true);
  }
  @Delete('stories/:id/vote') revoke(@Req() req: Member, @Param('id') id: string) {
    return this.store.vote(req.actor, id, false);
  }
  @Get('stories/:id/vote') @Header('Cache-Control', 'private, no-store') voted(
    @Req() req: Member,
    @Param('id') id: string
  ) {
    return this.store.vote(req.actor, id);
  }
  @Post('stories/:id/comments') post(
    @Req() req: Member,
    @Param('id') id: string,
    @Body() body: unknown
  ) {
    const input = parse(commentInput, body);
    return this.store.post(req.actor, id, input.body, input.parentId);
  }
  @Patch('comments/:id') edit(@Req() req: Member, @Param('id') id: string, @Body() body: unknown) {
    const input = parse(editInput, body);
    return this.store.edit(req.actor, parse(decisionKey, id), input.version, input.body);
  }
  @Get('stories/:id/discussion')
  @Header('Cache-Control', 'private, no-store')
  discussion(@Req() req: Member, @Param('id') id: string, @Query('cursor') cursor?: string) {
    return this.store.discussion(
      id,
      cursor === undefined ? undefined : parse(decisionKey, cursor),
      req.actor
    );
  }
}
@Controller('api/v1')
@UseGuards(ThrottlerGuard)
export class DiscussionController {
  constructor(@Inject(Community) private service: Community | null) {}
  @Get('stories/:id/comments')
  @Header('Cache-Control', 'no-store')
  comments(@Param('id') id: string, @Query('cursor') cursor?: string) {
    if (!this.service) throw new ServiceUnavailableException();
    return this.service.discussion(
      id,
      cursor === undefined ? undefined : parse(decisionKey, cursor)
    );
  }
}
