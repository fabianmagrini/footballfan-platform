import { Link } from '@tanstack/react-router';
import type { Story } from '@footballfan/contracts';

import { EvidenceBadge } from './components/EvidenceBadge';

export function StoryCard({ story }: { story: Story }) {
  const source = story.sources[0];
  return (
    <article className="story-card">
      <div className="story-meta">
        <EvidenceBadge status={story.evidenceStatus} />
        <span>{story.category}</span>
        {story.timeline?.some((event) => event.kind === 'correction') && <strong>Corrected</strong>}
        {story.state === 'DEVELOPING' && <strong>Developing</strong>}
        <time dateTime={story.lastMaterialUpdateAt}>
          {new Intl.DateTimeFormat('en-AU', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC'
          }).format(new Date(story.lastMaterialUpdateAt))}
        </time>
      </div>
      <h2>
        <Link to="/stories/$slug" params={{ slug: story.slug }}>
          {story.headline}
        </Link>
      </h2>
      <p>{story.summary[0]?.text ?? 'Brief unavailable. Read the original reporting below.'}</p>
      <div className="source-line">
        {source && (
          <a href={source.url} rel="noopener noreferrer">
            {source.publisher} ↗
          </a>
        )}
        <span>
          {story.sources.length} source{story.sources.length === 1 ? '' : 's'}
        </span>
        <span>{story.engagement.upvotes} votes</span>
        <span>{story.engagement.commentCount} comments</span>
      </div>
      {story.sources.length > 1 && (
        <details>
          <summary>Related reporting ({story.sources.length - 1})</summary>
          {story.sources.slice(1).map((s) => (
            <p key={s.id}>
              <a href={s.url} rel="noopener noreferrer">
                {s.publisher} ↗
              </a>{' '}
              · {s.role}
            </p>
          ))}
        </details>
      )}
      {story.aiAssisted && story.summary.length > 0 && <small>AI-assisted brief</small>}
    </article>
  );
}
