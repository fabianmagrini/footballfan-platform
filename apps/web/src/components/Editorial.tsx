import { Mutations } from '../mutations';
import { useAccess, useIdentity, signIn, signOut, headersFor } from '../identity';
import { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ProposalReview } from './ProposalReview';
import { queueSchema, historySchema, decisionSchema } from '@footballfan/contracts';
import { Button } from './ui/button';
import { StoryDetail } from './StoryDetail';

type Queue = ReturnType<typeof queueSchema.parse>;
const messages: Record<number, string> = {
  401: 'Access token missing or expired.',
  403: 'Editor access with MFA required.',
  409: 'Revision changed. Refresh before deciding.',
  422: 'Evidence or permissions failed validation.',
  429: 'Too many requests. Try again shortly.',
  503: 'Editorial service unavailable.'
};

export function Editorial() {
  const config = useIdentity();
  const access = useAccess(config.mode);
  const client = useQueryClient();
  const token = useRef('');
  const writes = useRef(new Mutations());
  const [queue, setQueue] = useState<Queue>();
  const [audit, setAudit] = useState<ReturnType<typeof historySchema.parse>>([]);
  const [decision, choose] = useState('');
  const [filter, search] = useState('');
  const [preview, show] = useState('');
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const item = queue?.find((row) => row.story.id === selected);
  function clear() {
    token.current = '';
    writes.current = new Mutations();
    setQueue(undefined);
    setAudit([]);
    setSelected('');
    setMessage('');
  }
  async function call(path: string, body?: string, key?: string): Promise<unknown> {
    const url = '/api/v1/admin/' + path;
    const init = {
      headers: headersFor(token.current),
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    } as const;
    const { response, value } = body
      ? await writes.current.send(
          url,
          {
            ...init,
            method: 'POST',
            headers: { ...init.headers, 'Content-Type': 'application/json' },
            body
          },
          key
        )
      : { response: await fetch(url, init), value: undefined };
    if (!response.ok) {
      if ([401, 403].includes(response.status)) clear();
      throw Error(messages[response.status] ?? 'Request rejected. Check the form and refresh.');
    }
    return body ? value : (response.json() as Promise<unknown>);
  }
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to complete request.');
    } finally {
      setBusy(false);
    }
  }
  async function history(id: string) {
    setAudit([]);
    setSelected(id);
    choose('');
    show('');
    search('');
    setAudit(historySchema.parse(await call('stories/' + encodeURIComponent(id) + '/history')));
  }
  async function refresh() {
    setQueue(queueSchema.parse(await call('editorial/queue')));
    if (selected) await history(selected);
  }
  async function submit(data: FormData) {
    if (!item) return;
    const action = data.get('action');
    const edge = item.evidence[Number(data.get('edge'))];
    const target = queue?.find((row) => row.story.id === data.get('target'))?.story;
    const parsed = decisionSchema.safeParse({
      ...(action === 'merge'
        ? {
            attribution: data.get('attribution') || undefined,
            canonicalId: target?.id,
            canonicalVersion: target?.version
          }
        : {}),
      expectedRevision: item.story.version,
      action,
      reason: data.get('reason'),
      ...(action === 'correct'
        ? {
            headline: data.get('headline'),
            note: data.get('note'),
            brief: data.get('brief') || undefined,
            claimId: edge?.claimId,
            sourceId: edge?.sourceId
          }
        : {})
    });
    if (!parsed.success) throw Error('Check the reason, canonical story or correction evidence.');
    const body = JSON.stringify(parsed.data);
    await call('stories/' + encodeURIComponent(selected) + '/decisions', body);
    client.removeQueries({ queryKey: ['story'] });
    client.removeQueries({ queryKey: ['feed'] });
    await refresh();
    setMessage('Decision recorded.');
  }
  return (
    <section className="desk">
      <a href="/">← Return to reader</a>
      <h1>Editorial review</h1>
      <p role="status">{busy ? 'Working…' : message}</p>
      {!queue ? (
        config.mode === 'better-auth' && (typeof access !== 'object' || !access.editorial) ? (
          <p>Editorial access requires an authorised staff account.</p>
        ) : config.mode === 'disabled' ? (
          <p>Sign-in unavailable.</p>
        ) : config.mode === 'better-auth' ? (
          <Button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                try {
                  token.current = await signIn(config, 'editorial');
                } catch {
                  throw Error('Editorial sign-in failed. Check your role and MFA.');
                }
                await refresh();
              })
            }
          >
            Sign in to editorial review
          </Button>
        ) : (
          <form
            method="post"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              token.current = form.querySelector('input')!.value.trim();
              form.reset();
              void run(refresh);
            }}
          >
            <label>
              Editor access token
              <input autoComplete="off" type="password" required />
            </label>
            <Button disabled={busy} type="submit">
              Open workspace
            </Button>
          </form>
        )
      ) : (
        <>
          <div className="tools">
            <Button disabled={busy} onClick={() => void run(refresh)}>
              Refresh
            </Button>
            <Button
              disabled={busy}
              variant="outline"
              onClick={() =>
                void run(async () => {
                  await signOut(token.current, 'editorial');
                  clear();
                })
              }
            >
              Sign out
            </Button>
          </div>
          <div className="layout">
            <section>
              <h2>Review queue and live stories</h2>
              {!queue.length && <p>No eligible stories.</p>}
              {['Pending', 'Live'].map((group) => (
                <div key={group}>
                  <h3>{group}</h3>
                  {queue
                    .filter(
                      ({ story }) =>
                        ['READY', 'REVIEW_REQUIRED'].includes(story.state) === (group === 'Pending')
                    )
                    .map(({ story }) => (
                      <p key={story.id}>
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() => void run(() => history(story.id))}
                        >
                          {story.state} · {story.headline} · v{story.version}
                        </Button>
                      </p>
                    ))}
                </div>
              ))}
              {item && (
                <>
                  <StoryDetail story={item.story} />
                  {item.candidateId && (
                    <p>
                      Possible duplicate of {item.candidateId}. Check the event and sources before
                      deciding.
                    </p>
                  )}
                  {['REVIEW_REQUIRED', 'READY'].includes(item.story.state) && (
                    <ProposalReview
                      key={'proposal:' + selected + ':' + item.story.version}
                      storyId={selected}
                      revision={item.story.version}
                      call={call}
                      busy={busy}
                      run={run}
                    />
                  )}
                  <details>
                    <summary>Review evidence locators</summary>
                    <ul>
                      {item.evidence.map((e, i) => (
                        <li key={i}>
                          {e.claimId} · {e.sourceId} · {e.locator}
                        </li>
                      ))}
                    </ul>
                  </details>
                  <form
                    method="post"
                    key={selected + ':' + item.story.version}
                    onSubmit={(event) => {
                      event.preventDefault();
                      const data = new FormData(event.currentTarget);
                      void run(() => submit(data));
                    }}
                  >
                    <fieldset disabled={busy}>
                      <legend>Decide on revision {item.story.version}</legend>
                      {!item.eligible && <p>Evidence incomplete. Publication blocked.</p>}
                      <label>
                        Decision
                        <select
                          name="action"
                          required
                          value={decision}
                          onChange={(e) => {
                            choose(e.target.value);
                            show('');
                          }}
                        >
                          <option value="">Choose an action</option>
                          {['READY', 'REVIEW_REQUIRED'].includes(item.story.state) ? (
                            <>
                              <option disabled={!item.eligible} value="approve">
                                Approve
                              </option>
                              <option value="merge">Merge duplicate</option>
                              <option value="withhold">Withhold</option>
                            </>
                          ) : (
                            <>
                              <option disabled={!item.eligible} value="correct">
                                Correct
                              </option>
                              <option value="merge">Merge duplicate</option>
                              <option value="withdraw">Withdraw</option>
                            </>
                          )}
                        </select>
                      </label>
                      <label>
                        Private reason
                        <textarea required name="reason" maxLength={1000} />
                      </label>
                      {decision === 'merge' && (
                        <>
                          <label>
                            Canonical story for merge
                            <select name="target" defaultValue="">
                              <option value="">Choose a live story</option>
                              {queue
                                .filter(
                                  (row) =>
                                    row.eligible &&
                                    row.story.id !== selected &&
                                    ['PUBLISHED', 'DEVELOPING'].includes(row.story.state)
                                )
                                .map(({ story }) => (
                                  <option key={story.id} value={story.id}>
                                    {story.headline} · {story.slug} · v{story.version}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <label>
                            Additional source role
                            <select name="attribution">
                              <option value="">Already linked</option>
                              <option value="derivative">Repeats earlier reporting</option>
                              <option value="context">Background</option>
                              <option value="denial">Denies the lead report</option>
                            </select>
                          </label>
                          <p>
                            Check both reports cover the same event. Merging permanently transfers
                            votes and comments. A denial marks the story disputed.
                          </p>
                        </>
                      )}
                      {decision === 'withdraw' && (
                        <p role="alert">
                          Withdrawal removes this story from the reader, search and following. The
                          private audit remains.
                        </p>
                      )}
                      {decision === 'approve' && <p>Approval publishes the story shown above.</p>}
                      {decision === 'correct' && (
                        <>
                          <h3>Public correction fields</h3>
                          <div
                            onInput={(e) => {
                              const form = e.currentTarget.closest('form');
                              if (form) {
                                const data = new FormData(form);
                                show(
                                  [
                                    data.get('headline'),
                                    data.get('brief') ||
                                      item.story.summary.map((s) => s.text).join(' '),
                                    data.get('note')
                                  ]
                                    .filter((v): v is string => typeof v === 'string')
                                    .join(' · ')
                                );
                              }
                            }}
                          >
                            <label>
                              Headline
                              <input
                                name="headline"
                                maxLength={250}
                                defaultValue={item.story.headline}
                              />
                            </label>
                            <label>
                              Replacement brief (optional)
                              <textarea name="brief" maxLength={1000} />
                            </label>
                            <label>
                              Public correction note
                              <textarea name="note" maxLength={1000} />
                            </label>
                            <label>
                              Supporting evidence
                              <select name="edge">
                                {item.evidence.map((edge, i) => (
                                  <option key={i} value={i}>
                                    {edge.claimId} · {edge.sourceId} · {edge.locator}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <h3>Public preview</h3>
                          <p>{preview || item.story.headline}</p>
                        </>
                      )}
                      <label>
                        <input key={decision} type="checkbox" required /> I reviewed the sources and
                        confirm this decision.
                      </label>
                      <Button type="submit">Record decision</Button>
                    </fieldset>
                  </form>
                </>
              )}
            </section>
            <section>
              <h2>Audit history</h2>
              <form
                method="post"
                onSubmit={(event) => {
                  event.preventDefault();
                  const id = event.currentTarget.querySelector('input')!.value.trim();
                  void run(() => history(id));
                }}
              >
                <label>
                  Story ID
                  <input name="id" required />
                </label>
                <Button disabled={busy} type="submit">
                  Look up history
                </Button>
              </form>
              {selected && <p>{selected}</p>}
              <label>
                Filter audit history
                <input type="search" value={filter} onChange={(e) => search(e.target.value)} />
              </label>
              {audit
                .filter((entry) =>
                  [entry.actor, entry.reason, entry.action, entry.decided_at, entry.version]
                    .join(' ')
                    .toLowerCase()
                    .includes(filter.toLowerCase())
                )
                .map((entry) => (
                  <p key={entry.version + ':' + entry.decided_at}>
                    <strong>
                      v{entry.version} · {entry.action}
                    </strong>
                    <br />
                    {entry.actor} · {entry.decided_at}
                    <br />
                    {entry.reason}
                  </p>
                ))}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
