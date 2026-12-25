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
  abstract current(key?: string): Promise<readonly Revision[]>;
}
export class InMemoryStoryRepository implements StoryRepository {
  readerVersion() {
    return Promise.resolve('00000000-0000-4000-8000-000000000001');
  }
  probe() {
    return Promise.resolve();
  }
  current() {
    return Promise.resolve([{ story: fixtureStory, review: fixtureReview, approvedVersion: 1 }]);
  }
}
