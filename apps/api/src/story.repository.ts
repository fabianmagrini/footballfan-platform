import type { Review } from '@footballfan/domain';
import type { Story } from '@footballfan/contracts';
import { fixtureStory, fixtureReview } from './fixture.js';

export interface Revision {
  discussionScore?: number;
  story: Story;
  review: Review;
  approvedVersion: number | null;
}
export abstract class StoryRepository {
  readerVersion?(): Promise<string>;
  canonicalId?(key: string): Promise<string | undefined>;
  probe?(): Promise<void>;
  abstract current(key?: string, query?: string, discussed?: boolean): Promise<readonly Revision[]>;
}
export class InMemoryStoryRepository implements StoryRepository {
  readerVersion() {
    return Promise.resolve('00000000-0000-4000-8000-000000000001');
  }
  probe() {
    return Promise.resolve();
  }
  current(_key?: string, query?: string) {
    if (query) {
      const tokens = new Set(
        [
          fixtureStory.headline,
          fixtureStory.category,
          ...fixtureStory.summary.map((x) => x.text),
          ...fixtureStory.entities.map((x) => x.name),
          ...fixtureStory.sources.map((x) => x.publisher)
        ]
          .join(' ')
          .toLowerCase()
          .split(/[^\p{L}\p{N}]+/u)
      );
      if (
        !query
          .toLowerCase()
          .split(/[^\p{L}\p{N}]+/u)
          .filter(Boolean)
          .every((q) => tokens.has(q))
      )
        return Promise.resolve([]);
    }
    return Promise.resolve([{ story: fixtureStory, review: fixtureReview, approvedVersion: 1 }]);
  }
}
