import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { interests, preferences, type Story, type Preferences } from '@footballfan/contracts';
import { storageKey } from '../lib/discovery';
export function TeamMark({ label }: { label: string }) {
  return (
    <span className="mark" aria-hidden="true">
      {label
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')}
    </span>
  );
}
export function Shortcuts({
  stories,
  contextual = false
}: {
  stories: Story[];
  contextual?: boolean;
}) {
  const [choices, set] = useState<Preferences>([]);
  const [error, warn] = useState(false);
  useEffect(() => {
    function load() {
      try {
        set(preferences.parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]')));
        warn(false);
      } catch {
        warn(true);
      }
    }
    load();
    window.addEventListener('storage', load);
    window.addEventListener('ff-interests', load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener('ff-interests', load);
    };
  }, []);
  const teams = [
    ...new Map(
      stories
        .flatMap(interests)
        .filter((t) => ['club', 'national team'].includes(t.kind))
        .map((t) => [t.id, t])
    ).values()
  ];
  function follow(id: string) {
    try {
      const current = preferences.parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]'));
      if (current.some((p) => p.interest === id)) {
        set(current);
        return;
      }
      const next = preferences.parse([...current, { interest: id, frequency: 'all' }]);
      localStorage.setItem(storageKey, JSON.stringify(next));
      set(next);
      window.dispatchEvent(new Event('ff-interests'));
    } catch {
      warn(true);
    }
  }
  return (
    <div className="shortcuts">
      {teams.map((team) => {
        const selected = choices.find((p) => p.interest === team.id);
        if (contextual && !selected)
          return (
            <button key={team.id} className="shortcut" onClick={() => follow(team.id)}>
              <TeamMark label={team.label} />
              Follow {team.label} on this browser
            </button>
          );
        if (!selected || selected.frequency === 'mute') return null;
        return (
          <Link className="shortcut" key={team.id} to="/following">
            <TeamMark label={team.label} />
            {team.label} · {selected.frequency === 'major' ? 'Major only' : 'Following'}
          </Link>
        );
      })}
      <Link to="/following" hash="manage">
        Manage interests
      </Link>
      {error && <span role="alert">Browser preferences unavailable.</span>}
    </div>
  );
}
