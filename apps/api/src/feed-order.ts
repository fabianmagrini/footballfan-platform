import { rankStory } from '@footballfan/domain';
import type { Story } from '@footballfan/contracts';
// Anchor freshness to the latest material event so a snapshot is deterministic.
export function orderFeed(stories: Story[], view: string) {
  if (view === 'discussed') return stories;
  const latest = stories.reduce((max, s) => Math.max(max, Date.parse(s.lastMaterialUpdateAt)), 0);
  const ranked = stories.map((story) => {
    const time = Date.parse(story.lastMaterialUpdateAt);
    const score = rankStory({
      editorialSignificance: story.category === 'competition' ? 1 : 0,
      independentSourceSignal: story.sources.some((source) => source.role === 'independent')
        ? 1
        : 0,
      officialMaterialUpdate: story.evidenceStatus === 'officially_announced' ? 1 : 0,
      validVoteSignal: 0,
      meaningfulReplySignal: 0,
      novelty: 1,
      hoursSinceMaterialUpdate: (latest - time) / 3600000
    });
    return { story, time, score };
  });
  return ranked
    .sort(
      (a, b) =>
        (view === 'top' ? b.score - a.score : 0) ||
        b.time - a.time ||
        a.story.id.localeCompare(b.story.id)
    )
    .map((x) => x.story);
}
