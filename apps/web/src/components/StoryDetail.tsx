import type { Story } from '@footballfan/contracts';
import { EvidenceBadge } from './EvidenceBadge';

const roles = {
  origin: 'Original source',
  independent: 'Independent reporting',
  derivative: 'Repeats earlier reporting',
  denial: 'Denial',
  update: 'Update',
  context: 'Background'
};
const timeFormat = new Intl.DateTimeFormat('en-AU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC'
});
function Stamp({ at }: { at: string }) {
  return <time dateTime={at}>{timeFormat.format(new Date(at))} UTC</time>;
}
export function StoryDetail({ story }: { story: Story }) {
  const independent = story.sources.filter((s) => s.role === 'independent').length;
  const events = story.timeline ?? [];
  const correction = events.findLastIndex((e) => e.kind === 'correction');
  function cited(sentence: Story['summary'][number]) {
    return (
      <>
        {sentence.text}{' '}
        {sentence.sourceIds.map((id) => {
          const index = story.sources.findIndex((source) => source.id === id);
          const source = story.sources[index];
          return source ? (
            <a
              className="citation"
              key={id}
              href={'#source-' + (index + 1)}
              aria-label={'Source ' + (index + 1) + ': ' + source.publisher}
            >
              [{index + 1}]
            </a>
          ) : null;
        })}
      </>
    );
  }
  return (
    <article className="detail">
      <div className="story-meta">
        <EvidenceBadge status={story.evidenceStatus} />
        <span>{story.category}</span>
        {story.state === 'DEVELOPING' && <strong>Developing</strong>}
      </div>
      <h1>{story.headline}</h1>
      <div className="dateline">
        {story.firstSeenAt && (
          <span>
            First seen <Stamp at={story.firstSeenAt} />
          </span>
        )}
        <span>
          Updated <Stamp at={story.lastMaterialUpdateAt} />
        </span>
      </div>
      {correction >= 0 && (
        <p className="correction">
          <strong>Correction</strong> ·{' '}
          <a href={'#event-' + correction}>Read the latest correction</a>
        </p>
      )}
      <h2>What changed</h2>
      {story.aiAssisted && story.summary.length > 0 && <p>AI-assisted brief</p>}
      {story.summary.length ? (
        story.summary.map((sentence, i) => <p key={i}>{cited(sentence)}</p>)
      ) : (
        <p>A brief is unavailable. Read the original sources below.</p>
      )}
      <h2>Why it matters</h2>
      <p>
        {story.evidenceStatus === 'disputed'
          ? 'The accounts conflict. Compare the sources before sharing.'
          : story.evidenceStatus === 'speculative'
            ? 'This is speculation. No agreement can be assumed.'
            : story.category === 'competition'
              ? 'Check the latest announcement before making matchday plans.'
              : story.category === 'transfer'
                ? 'Check the source for the terms and when the player can feature.'
                : 'Check the original reporting for who is affected.'}
      </p>
      <p>
        {independent} additional independent {independent === 1 ? 'report' : 'reports'} · Repeated
        coverage does not count as confirmation.
      </p>
      {!story.uncertainty?.length &&
        ['reported', 'speculative', 'disputed'].includes(story.evidenceStatus) && (
          <section>
            <h2>What remains uncertain</h2>
            <p>
              {story.evidenceStatus === 'disputed'
                ? 'Sources disagree on the central claim.'
                : 'The claim lacks confirmation. Check the timeline for updates.'}
            </p>
          </section>
        )}
      {!!story.uncertainty?.length && (
        <section>
          <h2>What remains uncertain</h2>
          {story.uncertainty.map((sentence, i) => (
            <p key={i}>{cited(sentence)}</p>
          ))}
        </section>
      )}
      <section>
        <h2>Timeline</h2>
        {events.length ? (
          <ol className="timeline">
            {events.map((event, i) => (
              <li key={i} id={'event-' + i} tabIndex={-1}>
                <div className="story-meta">
                  <strong>
                    {event.kind === 'correction'
                      ? 'Correction'
                      : event.kind === 'report'
                        ? 'Report'
                        : 'Update'}
                  </strong>
                  <Stamp at={event.at} />
                  <EvidenceBadge status={event.status} />
                </div>
                <p>{cited(event)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p>No public developments recorded yet.</p>
        )}
      </section>
      <section>
        <h2>Sources</h2>
        <ol className="sources">
          {story.sources.map((source, i) => (
            <li id={'source-' + (i + 1)} key={source.id} tabIndex={-1}>
              <a href={source.url} rel="noopener noreferrer">
                {source.publisher} ↗
              </a>
              <small>
                {i === 0 ? 'Lead · ' : ''}
                {roles[source.role]}
              </small>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
