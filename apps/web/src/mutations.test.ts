// @vitest-environment node
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { Mutations, UncertainWrite } from './mutations';

const input = { method: 'POST', body: '{"action":"approve"}' };
let stored: Map<string, string>;
beforeEach(() => {
  stored = new Map();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key)
  });
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  '/api/v1/submissions',
  '/api/v1/stories/42/comments',
  '/api/v1/reports',
  '/api/v1/admin/reports/42/sanction',
  '/api/v1/admin/appeals/42',
  '/api/v1/notices/42/appeal',
  '/api/v1/admin/submissions/42',
  '/api/v1/admin/stories/42/proposal-reviews',
  '/api/v1/admin/stories/42/proposals',
  '/api/v1/admin/reports/42/actions',
  '/api/v1/admin/stories/story/decisions'
])('keeps the original receipt key for manual verification of %s', async (path) => {
  const send = vi
    .fn<typeof fetch>()
    .mockRejectedValueOnce(Error('lost'))
    .mockResolvedValueOnce(Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);
  const panel = new Mutations();
  await expect(panel.send(path, input)).rejects.toThrow(UncertainWrite);
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.stringify([...stored])).not.toContain('approve');
  expect((await new Mutations().send(path, input)).value).toEqual({ ok: true });
  const keys = send.mock.calls.map(([, init]) => new Headers(init?.headers).get('Idempotency-Key'));
  expect(stored.size).toBe(0);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
});

it('blocks duplicate in-flight and uncertain account closures across reloads', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ id: 'ok' }));
  vi.stubGlobal('fetch', send);
  const panel = new Mutations();
  const path = '/api/v1/account';
  const input = { method: 'DELETE' };
  const first = panel.send(path, input);
  await expect(panel.send(path, input)).rejects.toThrow(UncertainWrite);
  await expect(first).rejects.toThrow(UncertainWrite);
  await expect(panel.send(path, input)).rejects.toThrow(UncertainWrite);
  expect(send).toHaveBeenCalledTimes(1);
  await expect(new Mutations().send(path, input)).rejects.toThrow(UncertainWrite);
  expect(send).toHaveBeenCalledTimes(1);
});

it('distinguishes a saved result from a lost response and never replays automatically', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ outcome: 'recorded' }, { status: 503 }));
  vi.stubGlobal('fetch', send);
  await expect(new Mutations().send('/api/v1/submissions', input)).rejects.toThrow('Saved.');
  expect(send).toHaveBeenCalledTimes(1);
});
