import { it, expect, vi } from 'vitest';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
import { fetchFeed } from './transport.js';
const mock = vi.hoisted(() => ({ request: vi.fn(), lookup: vi.fn() }));
vi.mock('node:https', () => ({ request: mock.request }));
vi.mock('node:dns/promises', () => ({ lookup: mock.lookup }));
const source = {
  domain: 'news.example',
  feed_url: 'https://news.example/feed',
  etag: 'tag',
  modified: 'date'
};
function respond(statusCode: number, body: Buffer, headers = {}) {
  mock.lookup.mockResolvedValue([{ address: '8.8.8.8' }]);
  mock.request.mockImplementationOnce(
    (_url: URL, _options: unknown, callback: (stream: Readable) => void) => {
      const response = Object.assign(Readable.from([body]), { headers, statusCode });
      return Object.assign(new EventEmitter(), { end: () => callback(response) });
    }
  );
}
it('retains the origin, pins DNS and sends validators', async () => {
  respond(200, Buffer.from('feed'), { etag: 'new' });
  expect(await fetchFeed(source)).toMatchObject({ body: 'feed', etag: 'new' });
  expect(mock.request).toHaveBeenCalledWith(
    new URL(source.feed_url),
    expect.objectContaining({
      agent: false,
      lookup: expect.any(Function) as unknown,
      headers: expect.objectContaining({
        'If-None-Match': 'tag',
        'If-Modified-Since': 'date'
      }) as unknown
    }),
    expect.any(Function)
  );
  respond(304, Buffer.alloc(0));
  expect((await fetchFeed(source)).body).toBeNull();
});
it('refuses redirects, HTTP errors, oversized, compressed and invalid UTF-8 bodies', async () => {
  for (const status of [301, 302, 307, 429, 503]) {
    respond(status, Buffer.alloc(0), { location: 'https://elsewhere.example' });
    await expect(fetchFeed(source)).rejects.toThrow();
  }
  respond(200, Buffer.alloc(524289));
  await expect(fetchFeed(source)).rejects.toThrow();
  respond(200, Buffer.from([255]));
  await expect(fetchFeed(source)).rejects.toThrow();
  respond(200, Buffer.alloc(0), { 'content-encoding': 'gzip' });
  await expect(fetchFeed(source)).rejects.toThrow();
});
