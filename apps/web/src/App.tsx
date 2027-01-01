import { developments } from './lib/visits';
import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { feedQuery, type View } from './api';
import { TeamMark, Shortcuts } from './components/Shortcuts';
import { StoryCard } from './StoryCard';
import { EvidenceBadge } from './components/EvidenceBadge';
const headings = { top: 'Top stories', latest: 'Latest stories', discussed: 'Most discussed' };
export function Feed({ view }: { view: View }) {
  const { data } = useSuspenseQuery(feedQuery(view));
  const [unread, set] = useState(new Set<string>());
  useEffect(() => {
    if (!data.nextCursor) set(developments(data.stories));
  }, [data]);
  const fixture = data.stories.find(
    (s) =>
      s.category === 'competition' &&
      s.evidenceStatus === 'officially_announced' &&
      s.entities.filter((t) => t.type === 'club').length === 2 &&
      s.summary.length
  );
  const changed = data.stories.filter((s) => unread.has(s.id));
  return (
    <div className="layout front">
      <section aria-labelledby="feed-heading">
        <div className="section-heading">
          <h1 id="feed-heading">{headings[view]}</h1>
          <span>
            {data.stories.length} {data.stories.length === 1 ? 'story' : 'stories'}
          </span>
        </div>
        <Shortcuts stories={data.stories} />
        {!data.stories.length && <p role="status">No stories yet.</p>}
        {data.stories.map((story, index) => (
          <StoryCard lead={index === 0 && view === 'top'} key={story.id} story={story} />
        ))}
      </section>
      <aside aria-labelledby="guide">
        {fixture && (
          <section className="fixture-brief">
            <h2>
              {fixture.entities.find((t) => t.type === 'competition')?.name ?? 'Competition update'}
            </h2>
            <div>
              {fixture.entities
                .filter((t) => t.type === 'club')
                .map((team) => (
                  <strong key={team.id}>
                    <TeamMark label={team.name} />
                    {team.name}
                  </strong>
                ))}
            </div>
            <p>{fixture.summary[0]?.text}</p>
            <Link to="/stories/$slug" params={{ slug: fixture.slug }}>
              What changed →
            </Link>
          </section>
        )}
        {changed.length > 0 && (
          <section>
            <h2>Since your last visit</h2>
            {changed.map((s) => (
              <p key={s.id}>
                <Link to="/stories/$slug" params={{ slug: s.slug }}>
                  {s.timeline?.at(-1)?.kind === 'correction' ? 'Correction · ' : ''}
                  {s.headline}
                </Link>
              </p>
            ))}
          </section>
        )}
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
