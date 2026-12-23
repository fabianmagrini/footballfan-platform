import type { Story } from '@footballfan/contracts';

// Supplied by trusted editorial storage, never by a proposal.
export interface Review {
  storyId: string;
  version: number;
  permittedSources: readonly string[];
  support: readonly { claimId: string; sourceId: string; locator: string }[];
}
export function hasEvidence(story: Story, review: Review) {
  if (review.storyId !== story.id || review.version !== story.version) return false;
  if (!story.sources.every((s) => review.permittedSources.includes(s.id))) return false;
  return [...story.summary, ...(story.timeline ?? []), ...(story.uncertainty ?? [])].every(
    ({ claimIds, sourceIds }) => {
      const edges = review.support.filter(
        (e) => e.locator.trim() && claimIds.includes(e.claimId) && sourceIds.includes(e.sourceId)
      );
      return (
        claimIds.every((id) => edges.some((e) => e.claimId === id)) &&
        sourceIds.every((id) => edges.some((e) => e.sourceId === id))
      );
    }
  );
}
