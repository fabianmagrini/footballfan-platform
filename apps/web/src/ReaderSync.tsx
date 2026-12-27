import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
import { type QueryClient, type Query } from '@tanstack/react-query';
import { checkVersion } from './api';

export const isReader = (q: Query) => q.queryKey[0] === 'story' || q.queryKey[0] === 'feed';

export function differs(client: QueryClient, version: string) {
  return client
    .getQueriesData<{ readerVersion?: string }>({ predicate: isReader })
    .some(([, data]) => data?.readerVersion !== undefined && data.readerVersion !== version);
}

export async function discard(client: QueryClient) {
  const filter = { predicate: isReader };
  await client.cancelQueries(filter);
  client.removeQueries({ ...filter, type: 'inactive' });
  await client.invalidateQueries({ ...filter, refetchType: 'none' });
}

export function watch(client: QueryClient, refresh: () => Promise<void>) {
  const lifetime = new AbortController();
  let previous: string | undefined;
  let pending = false;
  let retry = false;
  let failures = 0;
  async function renew() {
    retry = true;
    await discard(client);
    if (!lifetime.signal.aborted) await refresh();
    retry = false;
  }
  async function check() {
    if (
      pending ||
      window.location.pathname === '/sign-in' ||
      document.hidden ||
      lifetime.signal.aborted
    )
      return;
    pending = true;
    try {
      let version: string;
      try {
        version = await checkVersion(lifetime.signal);
        failures = 0;
      } catch {
        // The probe can be blocked independently of the public data endpoints.
        if (!lifetime.signal.aborted && ++failures % 3 === 0) await renew();
        return;
      }
      if (lifetime.signal.aborted) return;
      if (retry || (previous !== undefined && previous !== version) || differs(client, version)) {
        await renew();
      }
      previous = version;
    } catch {
      // Keep the retry flag set after a failed route refresh.
    } finally {
      pending = false;
    }
  }
  const wake = () => void check();
  const timer = setInterval(wake, 2000);
  document.addEventListener('visibilitychange', wake);
  for (const type of ['pageshow', 'online', 'focus']) window.addEventListener(type, wake);
  wake();
  return () => {
    lifetime.abort();
    clearInterval(timer);
    document.removeEventListener('visibilitychange', wake);
    for (const type of ['pageshow', 'online', 'focus']) window.removeEventListener(type, wake);
  };
}

export function ReaderSync() {
  const router = useRouter();
  // Same-route revalidation can reset scroll after the browser has already moved keyboard focus.
  useEffect(
    () =>
      router.subscribe('onRendered', ({ pathChanged }) => {
        const active = document.activeElement;
        if (!pathChanged && active?.matches('.community :focus-visible'))
          active.scrollIntoView({ block: 'nearest' });
      }),
    [router]
  );
  useEffect(
    () =>
      watch(router.options.context.queryClient, async () => {
        router.clearCache();
        if (router.state.location.pathname === '/editorial') return;
        await router.invalidate({ sync: true, forcePending: true });
        if (router.state.matches.some((m) => m.status === 'error'))
          throw Error('Reader refresh failed');
      }),
    [router]
  );
  return null;
}
