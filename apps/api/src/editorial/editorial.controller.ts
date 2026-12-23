import {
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
  runInput,
  reviewInput,
  decisionSchema,
  decisionKey,
  queueSchema
} from '@footballfan/contracts';
import { EditorAccess, type EditorRequest } from './access.js';
import { Workflow } from './workflow.js';
@Controller('api/v1/admin')
@UseGuards(ThrottlerGuard, EditorAccess)
export class EditorialController {
  constructor(@Inject(Workflow) private readonly service: Workflow | null) {}
  private workflow() {
    if (!this.service) throw new ServiceUnavailableException('Editorial storage unavailable');
    return this.service;
  }
  @Get('editorial/queue')
  @Header('Cache-Control', 'private, no-store')
  async queue() {
    return queueSchema.parse(await this.workflow().queue());
  }
  @Get('stories/:id/history')
  @Header('Cache-Control', 'private, no-store')
  history(@Param('id') id: string) {
    return this.workflow().history(id);
  }
  @Get('stories/:id/proposals/:revision')
  @Header('Cache-Control', 'private, no-store')
  latest(@Param('id') id: string, @Param('revision') revision: string) {
    if (!/^\d{1,9}$/.test(revision)) throw new BadRequestException();
    return this.workflow().proposals.latest(id, Number(revision));
  }
  @Post('stories/:id/proposals')
  @Header('Cache-Control', 'private, no-store')
  propose(
    @Param('id') id: string,
    @Req() req: EditorRequest,
    @Headers('idempotency-key') key: unknown,
    @Body() body: unknown
  ) {
    const token = decisionKey.safeParse(key),
      input = runInput.safeParse(body);
    if (!token.success || !input.success) throw new BadRequestException();
    return this.workflow().proposals.run(id, input.data.revision, req.editor, token.data);
  }
  @Post('stories/:id/proposal-reviews')
  @Header('Cache-Control', 'private, no-store')
  review(@Param('id') id: string, @Req() req: EditorRequest, @Body() body: unknown) {
    const input = reviewInput.safeParse(body);
    if (!input.success) throw new BadRequestException();
    return this.workflow().proposals.review(id, req.editor, input.data);
  }
  @Post('stories/:id/decisions')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  decide(
    @Param('id') id: string,
    @Req() req: EditorRequest,
    @Headers('idempotency-key') key: unknown,
    @Body() body: unknown
  ) {
    const input = decisionSchema.safeParse(body);
    const token = decisionKey.safeParse(key);
    if (!input.success || !token.success)
      throw new BadRequestException('Invalid decision or missing UUID idempotency key');
    return this.workflow().decide(id, req.editor, token.data, input.data);
  }
}
