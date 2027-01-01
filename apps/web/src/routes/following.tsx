import { storageKey } from '../lib/discovery';
import { Mutations, UncertainWrite } from '../mutations';
import { useAccess, useIdentity, signIn, signOut, headersFor } from '../identity';
import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState, useEffect, useRef } from 'react';
import {
  preferences,
  interests,
  followsStory,
  type Preferences,
  followInput
} from '@footballfan/contracts';
import { feedQuery } from '../api';
import { StoryCard } from '../StoryCard';
import { Button } from '../components/ui/button';

export const Route = createFileRoute('/following')({
  loader: ({ context }) => context.queryClient.fetchQuery(feedQuery('latest')),
  head: () => ({ meta: [{ title: 'Following | Football Fan' }] }),
  component: Following
});

function Following() {
  const writes = useRef(new Mutations());
  async function account(token: string, interest?: string, frequency?: string) {
    const path = '/api/v1/me/follows';
    const init = {
      headers: { ...headersFor(token), 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    } as const;
    if (interest) {
      const { response, value } = await writes.current.send(
        path + '/' + encodeURIComponent(interest),
        {
          ...init,
          method: frequency ? 'PUT' : 'DELETE',
          body: frequency ? JSON.stringify({ frequency }) : undefined
        }
      );
      if (!response.ok) throw Error();
      return preferences.parse(value);
    }
    const response = await fetch(path, init);
    if (!response.ok) throw Error();
    return preferences.parse(await response.json());
  }
  const config = useIdentity();
  const access = useAccess(config.mode);
  const {
    data: { stories }
  } = useSuspenseQuery(feedQuery('latest'));
  const [local, setLocal] = useState<Preferences>([]);
  const [member, setMember] = useState<{ token: string; choices: Preferences }>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');
  useEffect(() => {
    function load() {
      try {
        setLocal(preferences.parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]')));
      } catch {
        setMessage('Browser preferences could not be loaded.');
      }
    }
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);
  const choices = member?.choices ?? local;
  const available = new Map(stories.flatMap(interests).map((x) => [x.id, x]));
  const selected = stories.filter((s) => followsStory(s, choices));
  async function save(interest: string, value: string) {
    setBusy(true);
    setMessage('');
    try {
      const frequency = value ? followInput.parse({ frequency: value }).frequency : undefined;
      if (member) {
        setMember({ ...member, choices: await account(member.token, interest, frequency) });
      } else {
        const updated = local.filter((p) => p.interest !== interest);
        if (frequency) updated.push({ interest, frequency });
        preferences.parse(updated);
        localStorage.setItem(storageKey, JSON.stringify(updated));
        setLocal(updated);
        window.dispatchEvent(new Event('ff-interests'));
      }
    } catch (error) {
      if (error instanceof UncertainWrite) return setMessage(error.message);
      setMessage('Could not save changes. Check your session or browser storage.');
    } finally {
      setBusy(false);
    }
  }
  async function login() {
    setBusy(true);
    setMessage('');
    try {
      if (member) {
        await signOut(member.token, 'community');
        setMember(undefined);
        return;
      }
      const token = await signIn(config, 'community');
      setMember({ token, choices: await account(token) });
    } catch {
      setMessage(member ? 'Sign-out failed. Please retry.' : 'Sign-in unavailable. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="layout">
      <section>
        <div className="section-heading">
          <h1>Following</h1>
          <span>{choices.length} selected</span>
        </div>
        <p role="status">
          {message ||
            (!choices.length
              ? 'Choose interests to build your feed.'
              : selected.length
                ? selected.length + ' matching ' + (selected.length === 1 ? 'story' : 'stories')
                : 'No matching stories yet.')}
        </p>
        {selected.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}
        <h2 id="manage" tabIndex={-1}>
          Manage interests
        </h2>
        <p>{member ? 'Saving to your account' : 'Saving on this browser'}</p>
        {member &&
          local
            .filter(
              (p) => !choices.some((x) => x.interest === p.interest && x.frequency === p.frequency)
            )
            .map((p) => (
              <Button
                key={p.interest}
                disabled={busy}
                onClick={() => void save(p.interest, p.frequency)}
              >
                Copy {available.get(p.interest)?.label ?? p.interest} · {p.frequency} to account
              </Button>
            ))}
        <div className="discover">
          <label htmlFor="interest">Find a club, competition or topic</label>
          <input
            id="interest"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter interests"
          />
          {Array.from(available.values())
            .filter((x) =>
              (x.label + ' ' + x.kind + (x.id === 'australia-women' ? ' Matildas' : ''))
                .toLowerCase()
                .includes(filter.trim().toLowerCase())
            )
            .map((x) => (
              <label className="interest" key={x.id}>
                <span>
                  {x.label} · {x.kind}
                </span>
                <select
                  disabled={busy}
                  value={choices.find((p) => p.interest === x.id)?.frequency ?? ''}
                  onChange={(e) => void save(x.id, e.target.value)}
                >
                  <option value="">Off</option>
                  <option value="all">Follow</option>
                  <option value="major">Major only</option>
                  <option value="mute">Mute</option>
                </select>
              </label>
            ))}
          {choices
            .filter((p) => !available.has(p.interest))
            .map((p, i) => (
              <Button key={p.interest} disabled={busy} onClick={() => void save(p.interest, '')}>
                Remove unavailable interest {i + 1} · {p.interest}
              </Button>
            ))}
        </div>
      </section>
      <aside>
        <h2>Your feed</h2>
        <p>
          {member
            ? 'Using account preferences for this visit.'
            : 'Preferences are saved in this browser. Your account has a separate list.'}
        </p>
        {config.mode === 'better-auth' && typeof access === 'object' && access.participate && (
          <Button disabled={busy} onClick={() => void login()}>
            {member ? 'Sign out' : 'Sign in for account preferences'}
          </Button>
        )}
        <p>
          Major only includes official and corroborated news. Muting an interest hides its stories
          here even when another interest matches.
        </p>
        <p>Top stays the same for everyone.</p>
      </aside>
    </div>
  );
}
