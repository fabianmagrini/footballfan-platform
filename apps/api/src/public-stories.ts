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
  async resolve(key: string) {
    const direct = await this.byId(key);
    if (direct) return direct;
    const canonical = await this.repository.canonicalId?.(key);
    if (canonical) return (await this.published(canonical)).find((s) => s.id === canonical);
  }
  async byId(key: string) {
    return (await this.published(key)).find((s) => s.id === key || s.slug === key);
  }
}
