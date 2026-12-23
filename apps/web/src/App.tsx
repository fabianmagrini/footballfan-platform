import { useSuspenseQuery } from '@tanstack/react-query';
import { feedQuery, type View } from './api';
import { StoryCard } from './StoryCard';
import { EvidenceBadge } from './components/EvidenceBadge';
const headings = { top: 'Top stories', latest: 'Latest stories', discussed: 'Most discussed' };
export function Feed({ view }: { view: View }) {
  const { data } = useSuspenseQuery(feedQuery(view));
  return (
    <div className="layout">
      <section aria-labelledby="feed-heading">
        <div className="section-heading">
          <h1 id="feed-heading">{headings[view]}</h1>
          <span>
            {data.stories.length} {data.stories.length === 1 ? 'story' : 'stories'}
          </span>
        </div>
        {!data.stories.length && <p role="status">No stories yet.</p>}
        {data.stories.map((story) => (
          <StoryCard key={story.id} story={story} />
        ))}
      </section>
      <aside aria-labelledby="guide">
        <h2 id="guide">Reading the evidence</h2>
        <EvidenceBadge status="officially_announced" />
        <p>The club or governing body confirmed the claim directly.</p>
        <EvidenceBadge status="reported" />
        <p>A named source reported the claim. Confirmation is still pending.</p>
        <EvidenceBadge status="disputed" />
        <p>Sources disagree or someone involved has challenged the claim.</p>
      </aside>
    </div>
  );
}
