import { expect, it } from 'vitest';
import { pin, fetchFeed } from './transport.js';
it('requires exclusively public IPv4 results', () => {
  for (const ip of [
    '127.0.0.1',
    '169.254.169.254',
    '10.1.2.3',
    '::1',
    '192.168.0.1',
    '0.0.0.0',
    '100.64.0.1'
  ])
    expect(() => pin(['8.8.8.8', ip])).toThrow();
  expect(pin(['8.8.8.8'])).toBe('8.8.8.8');
});
it('refuses nonstandard ports before DNS', async () => {
  await expect(
    fetchFeed({
      feed_url: 'https://news.example:3000',
      domain: 'news.example',
      etag: null,
      modified: null
    })
  ).rejects.toThrow();
});
