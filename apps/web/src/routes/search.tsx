import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { searchText } from '@footballfan/contracts';
import { useState } from 'react';
import { StoryCard } from '../StoryCard';
import { Link } from '@tanstack/react-router';
import { suggestion, teamLabels } from '../lib/discovery';
import { feedQuery, searchQuery } from '../api';
import { Button } from '../components/ui/button';

export const Route = createFileRoute('/search')({
  validateSearch: (raw: Record<string, unknown>): { q?: string } => {
    const parsed = searchText.safeParse(typeof raw.q === 'number' ? String(raw.q) : raw.q);
    return parsed.success ? { q: parsed.data } : {};
  },
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context, deps }) =>
    deps.q ? context.queryClient.fetchQuery(searchQuery(deps.q)) : null,
  head: () => ({ meta: [{ title: 'Search | Football Fan' }] }),
  component: Search
});
function Search() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [error, setError] = useState(false);
  return (
    <div className="layout">
      <section>
        <div className="section-heading">
          <h1>Search</h1>
        </div>
        <form
          role="search"
          className="discover"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = searchText.safeParse(new FormData(e.currentTarget).get('q'));
            setError(!parsed.success);
            if (parsed.success) void navigate({ search: { q: parsed.data } });
          }}
        >
          <label htmlFor="terms">Stories, clubs, competitions and sources</label>
          <div className="search-row">
            <input
              key={q ?? ''}
              id="terms"
              type="search"
              name="q"
              maxLength={100}
              defaultValue={q}
              placeholder="Try Sydney or Football Australia"
            />
            <Button type="submit">Search</Button>
          </div>
          {error && <p role="alert">Enter a word or number to search.</p>}
        </form>
        {q && !error && <Results q={q} />}
      </section>
      <aside>
        <h2>Search the coverage</h2>
        <p>
          Use a team name, topic or publisher. All words must match. Results show the latest
          published version of each story.
        </p>
      </aside>
    </div>
  );
}
function Results({ q }: { q: string }) {
  const {
    data: { stories }
  } = useSuspenseQuery(searchQuery(q));
  return (
    <>
      <p role="status">
        {stories.length
          ? stories.length + ' ' + (stories.length === 1 ? 'story' : 'stories')
          : 'No stories'}{' '}
        for “{q}”
      </p>
      {!stories.length && <Recovery q={q} />}
      {stories.map((s) => (
        <StoryCard key={s.id} story={s} />
      ))}
    </>
  );
}

function Recovery({ q }: { q: string }) {
  const { data } = useSuspenseQuery(feedQuery('latest'));
  const labels = teamLabels(data.stories);
  const match = suggestion(q, labels);
  return (
    <p>
      {match ? (
        <Link to="/search" search={{ q: match }}>
          Did you mean {match}?
        </Link>
      ) : (
        <>
          Try fewer words or choose a team.{' '}
          {labels.slice(0, 4).map((label) => (
            <Link className="shortcut" key={label} to="/search" search={{ q: label }}>
              {label}
            </Link>
          ))}
        </>
      )}
    </p>
  );
}
