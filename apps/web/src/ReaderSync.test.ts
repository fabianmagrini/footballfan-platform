import { it, expect, vi, afterEach } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { discard, differs, watch } from './ReaderSync';
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('evicts inactive aliases, invalidates active feeds and leaves unrelated state alone', async () => {
  const client = new QueryClient();
  const feed = ['feed', 'latest'];
  client.setQueryData(feed, { readerVersion: 'a' });
  const observer = new QueryObserver(client, {
    queryKey: feed,
    staleTime: Infinity,
    queryFn: () => ({ readerVersion: 'a' })
  });
  const close = observer.subscribe(() => {});
  for (const key of [
    ['feed', 'top'],
    ['feed', 'discussed'],
    ['story', 'id'],
    ['story', 'slug'],
    ['private']
  ])
    client.setQueryData(key, { readerVersion: 'a' });
  expect(differs(client, 'a')).toBe(false);
  expect(differs(client, 'b')).toBe(true);
  await discard(client);
  expect(client.getQueryState(feed)?.isInvalidated).toBe(true);
  expect(client.getQueryCache().getAll()).toHaveLength(2);
  expect(client.getQueryState(['private'])?.isInvalidated).toBe(false);
  close();
  client.clear();
});
it('reconciles stale hydration, ignores unchanged signals and recovers from probe failure', async () => {
  vi.useFakeTimers();
  const client = new QueryClient();
  client.setQueryData(['feed', 'top'], { readerVersion: 'old' });
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ version: a }))
    .mockResolvedValueOnce(Response.json({ version: a }))
    .mockResolvedValueOnce(Response.json({ version: 'invalid' }))
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce(Response.json({ version: b }));
  vi.stubGlobal('fetch', fetcher);
  const reload = vi.fn().mockResolvedValue(undefined);
  const stop = watch(client, reload);
  try {
    await vi.advanceTimersByTimeAsync(6000);
    expect(reload).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(1);
    expect(reload).toHaveBeenCalledTimes(2);
  } finally {
    stop();
  }
  await vi.advanceTimersByTimeAsync(4000);
  expect(fetcher).toHaveBeenCalledTimes(5);
});

it('cancels late reads so older data cannot resurrect an evicted story', async () => {
  const client = new QueryClient();
  const key = ['story', 'withdrawn'];
  let finish!: (value: string) => void;
  const read = client.fetchQuery({
    queryKey: key,
    queryFn: () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      })
  });
  const rejected = expect(read).rejects.toThrow();
  await discard(client);
  finish('old data');
  await rejected;
  expect(client.getQueryData(key)).toBeUndefined();
});
it('pauses when hidden, retries failed refreshes and removes listeners on unmount', async () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const version = crypto.randomUUID();
  const client = new QueryClient();
  client.setQueryData(['story', 'first'], { readerVersion: 'old' });
  const fetcher = vi.fn(() => Promise.resolve(Response.json({ version })));
  vi.stubGlobal('fetch', fetcher);
  const reload = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(undefined);
  const stop = watch(client, reload);
  try {
    await vi.advanceTimersByTimeAsync(4000);
    expect(fetcher).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(4000);
    expect(reload).toHaveBeenCalledTimes(2);
  } finally {
    stop();
    hidden.mockRestore();
  }
  window.dispatchEvent(new Event('pageshow'));
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it('falls back to full reads when only the version endpoint is unavailable', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('proxy error')));
  const refresh = vi.fn().mockResolvedValue(undefined);
  const stop = watch(new QueryClient(), refresh);
  try {
    await vi.advanceTimersByTimeAsync(4000);
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    stop();
  }
});
