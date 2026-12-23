import type { StoryState } from '@footballfan/contracts';

const transitions: Readonly<Record<StoryState, readonly StoryState[]>> = {
  DISCOVERED: ['CANDIDATE', 'WITHDRAWN'],
  CANDIDATE: ['REVIEW_REQUIRED', 'READY', 'WITHDRAWN'],
  REVIEW_REQUIRED: ['READY', 'WITHDRAWN'],
  READY: ['PUBLISHED', 'REVIEW_REQUIRED', 'WITHDRAWN'],
  PUBLISHED: ['DEVELOPING', 'STALE', 'REVIEW_REQUIRED', 'WITHDRAWN'],
  DEVELOPING: ['PUBLISHED', 'STALE', 'REVIEW_REQUIRED', 'WITHDRAWN'],
  STALE: ['DEVELOPING', 'ARCHIVED', 'REVIEW_REQUIRED', 'WITHDRAWN'],
  ARCHIVED: ['DEVELOPING', 'REVIEW_REQUIRED'],
  WITHDRAWN: ['REVIEW_REQUIRED']
};

export function canTransitionStory(from: StoryState, to: StoryState): boolean {
  return transitions[from].includes(to);
}

export function assertStoryTransition(from: StoryState, to: StoryState): void {
  if (!canTransitionStory(from, to)) throw new Error(`Illegal story transition: ${from} → ${to}`);
}
