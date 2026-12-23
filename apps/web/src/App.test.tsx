import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { dehydrate, hydrate } from '@tanstack/react-query';
import { RouterContextProvider } from '@tanstack/react-router';
import { Feed } from './App';
import { getRouter } from './router';
import { feedQuery } from './api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
