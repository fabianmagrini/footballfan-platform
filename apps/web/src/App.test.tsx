import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { dehydrate, hydrate } from '@tanstack/react-query';
import { RouterContextProvider } from '@tanstack/react-router';
import { StoryDetail } from './components/StoryDetail';
import { publicStorySchema } from '@footballfan/contracts';
import { Feed } from './App';
import { getRouter } from './router';
import { feedQuery } from './api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
const story = {
  id: 's1',
  version: 1,
  slug: 'story',
  headline: 'A clear football headline',
  category: 'transfer',
  evidenceStatus: 'reported',
  state: 'PUBLISHED',
  lastMaterialUpdateAt: '2026-12-23T00:00:00.000Z',
  summary: [
    { text: 'A source reported a material development.', claimIds: ['c1'], sourceIds: ['r1'] }
  ],
  sources: [
    { id: 'r1', publisher: 'Example publisher', url: 'https://example.org/story', role: 'origin' }
  ],
  entities: [],
  engagement: { upvotes: 2, commentCount: 1 },
  aiAssisted: true
};

describe('App', () => {
  beforeEach(() =>
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ snapshotId: 'snap', stories: [story], nextCursor: null }))
        )
      )
    )
  );
  it('renders evidence status and source attribution', async () => {
    const router = getRouter();
    render(
      <RouterContextProvider router={router}>
        <Feed view="top" />
      </RouterContextProvider>
    );
    expect(await screen.findByText('A clear football headline')).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveTextContent('Reported');
    expect(screen.getByRole('link', { name: /Example publisher/ })).toHaveAttribute(
      'href',
      'https://example.org/story'
    );
  });
});

it('isolates request caches and reuses fresh dehydrated data', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(Response.json({ snapshotId: 's', stories: [story], nextCursor: null }))
    )
  );
  const a = getRouter().options.context.queryClient;
  const b = getRouter().options.context.queryClient;
  const options = feedQuery('top');
  const feed = await a.ensureQueryData(options);
  expect(b.getQueryData(options.queryKey)).toBeUndefined();
  hydrate(b, dehydrate(a));
  expect(await b.fetchQuery(options)).toEqual(feed);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(b.getQueryData(feedQuery('latest').queryKey)).toBeUndefined();
});

it('shows the active feed heading and empty state', async () => {
  const router = getRouter();
  router.options.context.queryClient.setQueryData(feedQuery('latest').queryKey, {
    snapshotId: 'empty',
    readerVersion: crypto.randomUUID(),
    stories: [],
    nextCursor: null
  });
  render(
    <RouterContextProvider router={router}>
      <Feed view="latest" />
    </RouterContextProvider>
  );
  expect(await screen.findByRole('heading', { name: 'Latest stories', level: 1 })).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('No stories yet.');
});

it('attributes both sides of a disputed transfer without an announcement badge', () => {
  const disputed = publicStorySchema.parse({
    ...story,
    evidenceStatus: 'disputed',
    sources: [
      ...story.sources,
      { id: 'r2', publisher: 'Club', url: 'https://example.org/denial', role: 'denial' }
    ],
    uncertainty: [
      { text: 'Outlet reports an agreement', sourceIds: ['r1'], claimIds: ['offer'] },
      { text: 'Club denies an agreement', sourceIds: ['r2'], claimIds: ['denial'] }
    ]
  });
  render(<StoryDetail story={disputed} />);
  expect(screen.getByText('Disputed')).toBeVisible();
  expect(screen.queryByText('Officially announced')).toBeNull();
  expect(screen.getByText('Outlet reports an agreement')).toHaveTextContent('[1]');
  expect(screen.getByText('Club denies an agreement')).toHaveTextContent('[2]');
  expect(screen.getByRole('link', { name: 'Source 2: Club' })).toHaveAttribute('href', '#source-2');
});
