import ground from './ground.svg?inline';
import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import type { Story } from '@footballfan/contracts';

import { EvidenceBadge } from './components/EvidenceBadge';

export function StoryCard({ story, lead = false }: { story: Story; lead?: boolean }) {
  const source = story.sources[0];
  const focusId = 'story-' + story.slug;
  useEffect(() => {
    if ((window.history.state as { ffFocus?: unknown } | null)?.ffFocus === focusId) {
      document.getElementById(focusId)?.focus({ preventScroll: true });
    }
  }, [focusId]);
  function remember() {
    window.history.replaceState({ ...window.history.state, ffFocus: focusId }, '');
  }
  return (
    <article className={lead ? 'story-card lead' : 'story-card'}>
      <div>
        <div className="story-meta">
          <EvidenceBadge status={story.evidenceStatus} />
          <span>{story.category}</span>
          {story.timeline?.some((event) => event.kind === 'correction') && (
            <strong>Corrected</strong>
          )}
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
          <Link id={focusId} onClick={remember} to="/stories/$slug" params={{ slug: story.slug }}>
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
          <span>
            {story.engagement.upvotes} {story.engagement.upvotes === 1 ? 'vote' : 'votes'}
          </span>
          <Link
            onClick={remember}
            to="/stories/$slug"
            params={{ slug: story.slug }}
            hash="discussion"
          >
            {story.engagement.commentCount}{' '}
            {story.engagement.commentCount === 1 ? 'comment' : 'comments'}
          </Link>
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
      </div>
      {lead && <img className="ground" src={ground} alt="" />}
    </article>
  );
}
