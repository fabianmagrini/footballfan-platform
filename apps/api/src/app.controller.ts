import { orderFeed } from './feed-order.js';
import { createHash } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import {
  BadRequestException,
  Header,
  Res,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query
} from '@nestjs/common';
import {
  searchText,
  feedResponseSchema,
  publicStorySchema,
  type FeedResponse,
  type Story
} from '@footballfan/contracts';
import { PublicStories } from './public-stories.js';

@Controller('api/v1')
export class AppController {
  constructor(@Inject(PublicStories) private readonly stories: PublicStories) {}

  @Get('health')
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('reader/version')
  @Header('Cache-Control', 'no-store')
  async version() {
    return { version: await this.stories.readerVersion() };
  }
  // Read before loading data. A concurrent commit can cause a redundant refresh,
  // but cannot label old data with the new version.
  private async stamp(res?: ServerResponse) {
    if (res) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Reader-Version', (await this.version()).version);
    }
  }
  @Get('search')
  async search(@Query('q') q: unknown, @Res({ passthrough: true }) res?: ServerResponse) {
    const input = searchText.safeParse(q);
    if (!input.success) throw new BadRequestException();
    await this.stamp(res);
    const stories = await this.stories.published(undefined, false, input.data);
    return feedResponseSchema.parse({
      stories,
      nextCursor: null,
      snapshotId: createHash('sha256').update(JSON.stringify(stories)).digest('hex')
    });
  }
  @Get('feed')
  async feed(
    @Query('view') view = 'top',
    @Res({ passthrough: true }) res?: ServerResponse
  ): Promise<FeedResponse> {
    await this.stamp(res);
    if (!['top', 'latest', 'discussed'].includes(view))
      throw new NotFoundException('Unknown feed view');
    const stories = orderFeed(await this.stories.published(undefined, view === 'discussed'), view);
    return feedResponseSchema.parse({
      snapshotId: createHash('sha256')
        .update(JSON.stringify([view, stories]))
        .digest('hex'),
      stories,
      nextCursor: null
    });
  }

  @Get('stories/:id/timeline')
  async timeline(@Param('id') id: string, @Res({ passthrough: true }) res?: ServerResponse) {
    const story = await this.story(id, res);
    return {
      storyId: story.id,
      version: story.version,
      events: story.timeline ?? [],
      sources: story.sources
    };
  }

  @Get('stories/:id')
  async story(
    @Param('id') id: string,
    @Res({ passthrough: true }) res?: ServerResponse
  ): Promise<Story> {
    await this.stamp(res);
    const story = await this.stories.resolve(id);
    if (!story) throw new NotFoundException('Story not found');
    return publicStorySchema.parse(story);
  }
}
