import { readerVersionSchema, feedResponseSchema, publicStorySchema } from '@footballfan/contracts';
import { queryOptions } from '@tanstack/react-query';
import { notFound } from '@tanstack/react-router';
export type View = 'top' | 'latest' | 'discussed';
async function read(path: string, signal: AbortSignal) {
  const origin = import.meta.env.SSR ? (process.env.API_ORIGIN ?? 'http://127.0.0.1:3001') : '';
  const request = import.meta.env.SSR
    ? (await import('@footballfan/observability')).readerFetch
    : fetch;
  const response = await request(origin + '/api/v1/' + path, {
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)])
  });
  if (
    !import.meta.env.SSR &&
    response.headers.has('x-ff-private') &&
    [401, 403].includes(response.status) &&
    location.pathname !== '/sign-in'
  )
    location.replace('/sign-in');
  if (response.status === 404) notFound({ throw: true });
  if (!response.ok) throw Error('News unavailable');
  return {
    body: (await response.json()) as unknown,
    readerVersion: response.headers.get('X-Reader-Version') ?? undefined
  };
}
export async function loadFeed(view: View, signal: AbortSignal) {
  const { body, readerVersion } = await read('feed?view=' + view, signal);
  return { ...feedResponseSchema.parse(body), readerVersion };
}
export const feedQuery = (view: View) =>
  queryOptions({
    queryKey: ['feed', view],
    queryFn: ({ signal }) => loadFeed(view, signal)
  });
export const storyQuery = (slug: string) =>
  queryOptions({
    queryKey: ['story', slug],
    queryFn: async ({ signal }) => {
      const { body, readerVersion } = await read('stories/' + encodeURIComponent(slug), signal);
      return { ...publicStorySchema.parse(body), readerVersion };
    }
  });

export async function checkVersion(signal: AbortSignal) {
  return readerVersionSchema.parse((await read('reader/version', signal)).body).version;
}

export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ['feed', 'search', q],
    queryFn: async ({ signal }) => {
      const { body, readerVersion } = await read('search?q=' + encodeURIComponent(q), signal);
      return { ...feedResponseSchema.parse(body), readerVersion };
    }
  });
