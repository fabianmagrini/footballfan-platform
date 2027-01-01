import { createPortal } from 'react-dom';
import { Mutations, UncertainWrite } from '../mutations';
import { useAccess, useIdentity, signIn, signOut, headersFor } from '../identity';
import { useState, useRef, useLayoutEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  voteBursts,
  triageList,
  decisionList,
  safetyList,
  discussionPage,
  moderationQueue,
  voteResult,
  suggestionResult,
  type Story
} from '@footballfan/contracts';
import { Button } from './ui/button';
import { Link } from '@tanstack/react-router';

type Page = ReturnType<typeof discussionPage.parse>;
type Item = Page['comments'][number];
type Queue = ReturnType<typeof moderationQueue.parse>;
async function call(
  token: string,
  path: string,
  method = 'GET',
  body?: unknown,
  writes?: Mutations
): Promise<unknown> {
  const url = '/api/v1/' + path;
  const init = {
    method,
    cache: 'no-store',
    headers: {
      ...(path === 'account' && method === 'DELETE' ? { 'X-Confirm-Closure': 'DELETE' } : {}),
      ...headersFor(token),
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000)
  } as const;
  if (method !== 'GET') {
    if (!writes) throw new UncertainWrite();
    const { response, value } = await writes.send(url, init);
    if (!response.ok) throw new Error(String(response.status));
    return value;
  }
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<unknown>;
}
export function CommunityPanel({ story }: { story: Story }) {
  const panel = useRef<HTMLElement>(null);
  const changed = useRef(false);
  const [session, setSession] = useState('');
  useLayoutEffect(() => {
    if (changed.current)
      panel.current?.querySelector<HTMLElement>('fieldset summary, fieldset button')?.focus();
  }, [session]);
  return (
    <section
      id="discussion"
      tabIndex={-1}
      ref={panel}
      className="desk community"
      aria-label="Community"
    >
      <h2>Community</h2>
      <p>
        {story.engagement.upvotes} {story.engagement.upvotes === 1 ? 'upvote' : 'upvotes'} ·{' '}
        {story.engagement.commentCount}{' '}
        {story.engagement.commentCount === 1 ? 'comment' : 'comments'}
      </p>
      <Panel
        key={session ? 'member' : 'reader'}
        token={session}
        sign={(value) => {
          changed.current = true;
          setSession(value);
        }}
        id={story.id}
      />
    </section>
  );
}
function Panel({ token, sign, id }: { token: string; sign: (token: string) => void; id: string }) {
  const config = useIdentity();
  const access = useAccess(config.mode);
  const client = useQueryClient();
  const [page, setPage] = useState<Page>();
  const [reportPage, setReportPage] = useState(0);
  const [bursts, setBursts] = useState<ReturnType<typeof voteBursts.parse>>([]);
  const [links, setLinks] = useState<ReturnType<typeof triageList.parse>>([]);
  const [updates, setUpdates] = useState<ReturnType<typeof decisionList.parse>>([]);
  const [linkPage, setLinkPage] = useState(0);
  const [updatePage, setUpdatePage] = useState(0);
  const [notices, setNotices] = useState<ReturnType<typeof safetyList.parse>>([]);
  const [appeals, setAppeals] = useState<ReturnType<typeof safetyList.parse>>([]);
  const [queue, setQueue] = useState<Queue>();
  const [voted, setVoted] = useState(false);
  const previous = useRef<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    if (!busy && previous.current) {
      if (document.activeElement === document.body && previous.current.isConnected)
        previous.current.focus();
      previous.current = null;
    }
  }, [busy]);
  const [message, setMessage] = useState('');
  const [match, setMatch] = useState('');
  const path = 'stories/' + encodeURIComponent(id);
  const writes = useRef(new Mutations());
  const api = (url: string, method?: string, body?: unknown) =>
    call(token, url, method, body, writes.current);
  async function refresh(cursor?: string) {
    const data = discussionPage.parse(
      await api(path + (token ? '/discussion' : '/comments') + (cursor ? '?cursor=' + cursor : ''))
    );
    setPage(cursor && page ? { ...data, comments: [...page.comments, ...data.comments] } : data);
    if (token) setVoted(voteResult.parse(await api(path + '/vote')).voted);
  }
  const connected = useRef(false);
  useLayoutEffect(() => {
    if (connected.current || !token.startsWith('session:')) return;
    connected.current = true;
    void run(() => refresh());
  }, [token]);
  async function review(index = reportPage) {
    setQueue(moderationQueue.parse(await api('admin/reports?page=' + index)));
    setReportPage(index);
  }
  async function run(task: () => Promise<string | void>) {
    // Disabling the fieldset blurs keyboard controls in some browsers.
    previous.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setBusy(true);
    setMessage('');
    try {
      setMessage((await task()) || '');
    } catch (error) {
      if (error instanceof UncertainWrite) return setMessage(error.message);
      const status = error instanceof Error ? error.message : '';
      if (status === '401' || status === '403') setQueue(undefined);
      if (status === '404') setPage(undefined);
      setMessage(
        (
          {
            400: 'Check the fields and try again.',
            401: 'Token missing or expired. Sign in again before retrying.',
            403: 'This action requires additional permissions.',
            404: 'This item is unavailable.',
            409: 'Already reported or changed. Refresh before retrying.',
            429: 'Too many requests. Try again later.'
          } as Record<string, string>
        )[status] ?? 'Community unavailable. Refresh to check your changes.'
      );
    } finally {
      setBusy(false);
    }
  }
  function form(
    label: string,
    submit: (data: FormData) => Promise<string>,
    fields: React.ReactNode
  ) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const el = event.currentTarget;
          const data = new FormData(el);
          void run(async () => {
            const result = await submit(data);
            el.reset();
            return result;
          });
        }}
      >
        {fields}
        <Button type="submit">{label}</Button>
      </form>
    );
  }
  function inbox(staff: boolean) {
    const pageNumber = staff ? linkPage : updatePage;
    function load(index: number) {
      void run(async () => {
        const rows = await api((staff ? 'admin/submissions' : 'notifications') + '?page=' + index);
        if (staff) {
          setLinks(triageList.parse(rows));
          setLinkPage(index);
        } else {
          setUpdates(decisionList.parse(rows));
          setUpdatePage(index);
        }
        return (staff ? triageList : decisionList).parse(rows).length
          ? ''
          : 'No items on this page.';
      });
    }
    return (
      <details>
        <summary>{staff ? 'Review suggestions' : 'Submission notifications'}</summary>
        <Button onClick={() => load(0)}>Load first page</Button>
        {pageNumber > 0 && <Button onClick={() => load(pageNumber - 1)}>Previous page</Button>}
        <Button onClick={() => load(pageNumber + 1)}>Next page</Button>
        {staff
          ? links.map((link) => (
              <article key={link.id}>
                <p>
                  {link.url} · {link.context}
                </p>
                {form(
                  'Decide suggestion',
                  async (data) => {
                    await api('admin/submissions/' + link.id, 'POST', {
                      outcome: data.get('outcome'),
                      reason: data.get('reason')
                    });
                    setLinks([]);
                    return 'Decision saved. Reload the queue.';
                  },
                  <>
                    <label>
                      Decision
                      <select name="outcome">
                        <option>declined</option>
                        <option>accepted</option>
                      </select>
                    </label>
                    <label>
                      Feedback to submitter
                      <textarea name="reason" maxLength={1000} required />
                    </label>
                  </>
                )}
              </article>
            ))
          : updates.map((item) => (
              <p key={item.id}>
                {item.url} · {item.outcome} · {item.reason}
              </p>
            ))}
      </details>
    );
  }
  function report(item?: Item) {
    return (
      <details>
        <summary>Report {item ? 'comment' : 'story'}</summary>
        {form(
          'Send private report',
          async (data) => {
            await api('reports', 'POST', {
              storyId: id,
              commentId: item?.id,
              reason: data.get('reason'),
              detail: data.get('detail')
            });
            return 'Report received.';
          },
          <>
            <label>
              Reason
              <select name="reason">
                {['abuse', 'safety', 'spam', 'accuracy'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Private details
              <textarea name="detail" required maxLength={2000} />
            </label>
          </>
        )}
      </details>
    );
  }
  function compose(item?: Item, edit = false) {
    const label = edit ? 'Save edit' : item ? 'Send reply' : 'Post comment';
    return form(
      label,
      async (data) => {
        const body = data.get('body');
        if (edit && item)
          await api('comments/' + item.id, 'PATCH', { body, version: item.version });
        else await api(path + '/comments', 'POST', { body, parentId: item?.id });
        try {
          await refresh();
          await client.invalidateQueries();
        } catch {
          return 'Comment saved. Refresh discussion to see it.';
        }
        return 'Comment saved.';
      },
      <label>
        {edit ? 'Edit text' : item ? 'Your reply' : 'Your comment'}
        <textarea
          name="body"
          required
          maxLength={2000}
          defaultValue={edit ? (item?.body ?? '') : ''}
        />
      </label>
    );
  }
  function entry(item: Item) {
    const parent = page?.comments.find((p) => p.id === item.parentId);
    return (
      <article key={item.id + '-' + item.version} className={item.parentId ? 'reply' : ''}>
        <small>
          {item.mine ? 'You' : 'Fan'} · {new Date(item.createdAt).toLocaleString()}
        </small>
        {item.parentId && <p>In reply to {parent?.body?.slice(0, 90) ?? 'an earlier comment'}</p>}
        <p>{item.body ?? (token ? 'Comment unavailable' : 'Hidden by moderation')}</p>
        {token &&
          !item.mine &&
          (item.preference || item.body) &&
          (item.preference ? ['clear'] : ['mute', 'block']).map((mode) => (
            <Button
              key={mode}
              variant="outline"
              onClick={() =>
                void run(async () => {
                  await api('comments/' + item.id + '/preference', 'PUT', { mode });
                  await refresh();
                })
              }
            >
              {mode === 'clear'
                ? 'Undo ' + item.preference
                : mode === 'mute'
                  ? 'Mute author'
                  : 'Block author'}
            </Button>
          ))}
        {token && item.body && (
          <>
            {!page?.locked && (
              <>
                <details>
                  <summary>Reply</summary>
                  <blockquote>{item.body.slice(0, 120)}</blockquote>
                  {compose(item)}
                </details>
                {item.mine && (
                  <details>
                    <summary>Edit comment</summary>
                    {compose(item, true)}
                  </details>
                )}
              </>
            )}
            {report(item)}
          </>
        )}
      </article>
    );
  }
  const closure = (
    <details>
      <summary>Close account</summary>
      <p>
        Remove comments, votes and suggestions permanently. Moderation records are retained. Your
        identity provider account remains active.
      </p>
      <Button
        disabled={busy}
        onClick={() => {
          if (window.confirm('Permanently close your Football Fan account?'))
            void run(async () => {
              await api('account', 'DELETE');
              await signOut(token, 'community').catch(() => {});
              sign('');
              await client.invalidateQueries();
            });
        }}
      >
        Delete my account
      </Button>
    </details>
  );
  return (
    <>
      <p role="status">{message}</p>
      <fieldset disabled={busy}>
        {!token ? (
          config.mode === 'better-auth' &&
          (typeof access !== 'object' || !access.participate) ? null : (
            <details open={config.mode === 'better-auth'}>
              <summary>Participate</summary>
              {config.mode === 'better-auth' && (
                <p>Continue with your signed-in account to vote, comment or report.</p>
              )}
              {config.mode === 'disabled' ? (
                <p>Sign-in unavailable.</p>
              ) : config.mode === 'better-auth' ? (
                <Button
                  onClick={() =>
                    void run(async () => {
                      const value = await signIn(config, 'community');
                      await call(value, path + '/vote');
                      sign(value);
                    })
                  }
                >
                  Start participating
                </Button>
              ) : (
                form(
                  'Connect',
                  async (data) => {
                    const raw = data.get('token');
                    const value = typeof raw === 'string' ? raw.trim() : '';
                    if (!value) throw Error('401');
                    await call(value, path + '/vote');
                    sign(value);
                    return '';
                  },
                  <label>
                    Community access token
                    <input required name="token" type="password" autoComplete="off" />
                  </label>
                )
              )}
            </details>
          )
        ) : (
          <>
            {config.mode === 'better-auth' && document.getElementById('participation-account')
              ? createPortal(closure, document.getElementById('participation-account')!)
              : closure}
            <p>Ending participation keeps your private reader session open.</p>
            <Button
              variant="outline"
              onClick={() =>
                void run(async () => {
                  await signOut(token, 'community');
                  sign('');
                })
              }
            >
              Sign out
            </Button>
          </>
        )}
        <div className="tools">
          <Button onClick={() => void run(() => refresh())}>
            {page ? 'Refresh discussion' : 'Read discussion'}
          </Button>
          {token && page && (
            <Button
              aria-pressed={voted}
              onClick={() =>
                void run(async () => {
                  setVoted(
                    voteResult.parse(await api(path + '/vote', voted ? 'DELETE' : 'PUT')).voted
                  );
                  await client.invalidateQueries();
                })
              }
            >
              {voted ? 'Remove upvote' : 'Upvote'}
            </Button>
          )}
        </div>
        {token && (
          <>
            <details>
              <summary>Account notices</summary>
              <Button
                onClick={() =>
                  void run(async () => {
                    const list = safetyList.parse(await api('notices'));
                    setNotices(list);
                    return list.length ? '' : 'No account notices.';
                  })
                }
              >
                Check notices
              </Button>
              {notices.map((n) => (
                <article key={n.id}>
                  <p>
                    {n.until ? 'Restricted until ' + new Date(n.until).toLocaleString() : 'Warning'}{' '}
                    · {n.reason}
                  </p>
                  {n.detail ? (
                    <p>
                      {n.decision
                        ? (n.lift ? 'Lifted · ' : 'Upheld · ') + n.decision
                        : 'Appeal pending'}
                    </p>
                  ) : (
                    form(
                      'Appeal',
                      async (data) => {
                        await api('notices/' + n.id + '/appeal', 'POST', {
                          detail: data.get('detail')
                        });
                        setNotices(safetyList.parse(await api('notices')));
                        return 'Appeal received.';
                      },
                      <label>
                        Appeal details
                        <textarea required name="detail" maxLength={1000} />
                      </label>
                    )
                  )}
                </article>
              ))}
            </details>
            {inbox(false)}
            {report()}
            <details>
              <summary>Suggest a link</summary>
              {form(
                'Submit link',
                async (data) => {
                  setMatch('');
                  const result = suggestionResult.parse(
                    await api('submissions', 'POST', {
                      url: data.get('url'),
                      context: data.get('context') || undefined
                    })
                  );
                  setMatch(result.slug ?? '');
                  return result.slug
                    ? 'Already covered.'
                    : result.reason
                      ? result.state + ' · ' + result.reason
                      : 'Pending review · ' + result.id;
                },
                <>
                  <label>
                    Article URL
                    <input type="url" name="url" required />
                  </label>
                  <label>
                    Context and disclosures
                    <textarea name="context" maxLength={2000} />
                  </label>
                </>
              )}
              {match && (
                <Link to="/stories/$slug" params={{ slug: match }}>
                  Read existing story
                </Link>
              )}
            </details>
          </>
        )}
        {page?.locked ? <p>Discussion locked.</p> : token && page && compose()}
        {page && page.comments.length === 0 && <p>No comments yet.</p>}
        {page?.comments.map(entry)}
        {page?.next && (
          <Button onClick={() => void run(() => refresh(page.next ?? undefined))}>
            Older comments
          </Button>
        )}
        {token &&
          (config.mode !== 'better-auth' || (typeof access === 'object' && access.moderator)) && (
            <details>
              <summary>Moderator workspace</summary>
              {inbox(true)}
              <Button
                onClick={() =>
                  void run(async () => {
                    const list = voteBursts.parse(await api('admin/vote-bursts'));
                    setBursts(list);
                    return list.length ? '' : 'No voting alerts.';
                  })
                }
              >
                Check voting alerts
              </Button>
              {bursts.map((item) => (
                <p key={item.storyId}>
                  Review {item.storyId} · {item.voters} votes · burst detected, influence capped.
                  Check for legitimate news interest.
                </p>
              ))}
              <Button onClick={() => void run(review)}>Load reports</Button>
              <Button
                onClick={() =>
                  void run(async () => {
                    const list = safetyList.parse(await api('admin/appeals'));
                    setAppeals(list);
                    return list.length ? '' : 'No appeals.';
                  })
                }
              >
                Load appeals
              </Button>
              {appeals.map((a) => (
                <article key={a.id}>
                  <p>
                    {a.reason} · {a.detail}
                  </p>
                  {form(
                    'Resolve appeal',
                    async (data) => {
                      await api('admin/appeals/' + a.id, 'POST', {
                        lift: data.get('result') === 'Lift',
                        reason: data.get('reason')
                      });
                      setAppeals([]);
                      return 'Appeal resolved.';
                    },
                    <>
                      <label>
                        Outcome
                        <select name="result" required defaultValue="">
                          <option value="">Choose an outcome</option>
                          <option>Lift</option>
                          <option>Uphold</option>
                        </select>
                      </label>
                      <label>
                        Response
                        <textarea name="reason" required maxLength={1000} />
                      </label>
                    </>
                  )}
                </article>
              ))}
              {queue && reportPage > 0 && (
                <Button onClick={() => void run(() => review(reportPage - 1))}>
                  Previous reports
                </Button>
              )}
              {queue?.length === 30 && (
                <Button onClick={() => void run(() => review(reportPage + 1))}>Next reports</Button>
              )}
              {queue?.length === 0 && <p>No reports on this page.</p>}
              {queue?.map((r) => (
                <article key={r.id + '-' + r.expectedActions}>
                  <h3>
                    {r.reason} · {r.resolved ? 'Resolved' : 'Open'}
                  </h3>
                  <p>
                    {r.storyId} · {r.detail}
                  </p>
                  {r.original && (
                    <>
                      <p>Reported text · {r.original}</p>
                      <p>Current text · {r.body}</p>
                    </>
                  )}
                  {r.original && !r.resolved && (
                    <details>
                      <summary>Account action</summary>
                      <p>Warn or restrict this member separately from the content decision.</p>
                      {form(
                        'Issue notice',
                        async (data) => {
                          await api('admin/reports/' + r.id + '/sanction', 'POST', {
                            hours: Number(data.get('hours')),
                            reason: data.get('reason')
                          });
                          return 'Notice issued.';
                        },
                        <>
                          <label>
                            Restriction hours (0 for warning)
                            <input type="number" name="hours" min="0" max="168" required />
                          </label>
                          <label>
                            Reason for member
                            <textarea name="reason" required maxLength={1000} />
                          </label>
                        </>
                      )}
                    </details>
                  )}
                  <h4>Content decisions and reversals</h4>
                  {r.history.map((h, i) => (
                    <p key={i}>
                      {h.at} · {h.actor} · {h.action} · {h.reason}
                    </p>
                  ))}
                  {form(
                    'Record action',
                    async (data) => {
                      await api('admin/reports/' + r.id + '/actions', 'POST', {
                        action: data.get('action'),
                        reason: data.get('reason'),
                        expectedActions: r.expectedActions,
                        commentVersion: r.commentVersion
                      });
                      await review();
                      await refresh();
                      await client.invalidateQueries();
                      return 'Action recorded.';
                    },
                    <>
                      <label>
                        Action
                        <select name="action" required defaultValue="">
                          <option value="">Choose a content decision</option>
                          <option>
                            {r.body
                              ? r.hidden
                                ? 'restore'
                                : 'hide'
                              : r.locked
                                ? 'unlock'
                                : 'lock'}
                          </option>
                          {!r.resolved && <option>dismiss</option>}
                        </select>
                      </label>
                      <label>
                        Decision reason
                        <textarea name="reason" required maxLength={2000} />
                      </label>
                    </>
                  )}
                </article>
              ))}
            </details>
          )}
      </fieldset>
    </>
  );
}
