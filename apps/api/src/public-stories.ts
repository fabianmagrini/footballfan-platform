import { hasEvidence } from '@footballfan/domain';
import { Inject, Injectable } from '@nestjs/common';
import { publicStorySchema } from '@footballfan/contracts';
import { StoryRepository } from './story.repository.js';

@Injectable()
export class PublicStories {
  constructor(@Inject(StoryRepository) private readonly repository: StoryRepository) {}
  readerVersion() {
    if (!this.repository.readerVersion) throw Error('Reader version unavailable');
    return this.repository.readerVersion();
  }
  async published(key?: string) {
    return (await this.repository.current(key)).flatMap(({ story, approvedVersion, review }) => {
      const parsed = publicStorySchema.safeParse(story);
      return parsed.success && approvedVersion === story.version && hasEvidence(parsed.data, review)
        ? [parsed.data]
        : [];
    });
  }
  async byId(key: string) {
    return (await this.published(key)).find((s) => s.id === key || s.slug === key);
  }
}
