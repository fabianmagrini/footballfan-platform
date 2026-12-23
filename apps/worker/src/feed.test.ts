import { it, expect } from 'vitest';
import { parseFeed } from './feed.js';
const url = 'https://news.example/a/?utm_id=x#fragment';
const rss =
  '<rss><channel><item><link>' +
  url +
  '</link><title>A &amp; B</title><description>private</description></item></channel></rss>';
const atom =
  '<feed><entry><title><![CDATA[A & B]]></title><link rel="self" href="ignored"/><link href="' +
  url +
  '"/></entry></feed>';
const json = JSON.stringify({ items: [{ url, title: 'A   & B', body: 'private' }] });
it.each([
  ['rss', rss],
  ['atom', atom],
  ['api', json],
  ['official', json]
] as const)('projects permitted %s fields', (method, input) => {
  expect(parseFeed(method, 'news.example', input)).toEqual([
    { canonical: 'https://news.example/a', headline: 'A & B' }
  ]);
});
it.each([
  '<!DOCTYPE rss>' + rss,
  rss.slice(1),
  atom,
  rss.replace(url, 'https://evil.example'),
  rss.replace(url, 'http://news.example'),
  rss.replace(url, 'https://u@news.example'),
  rss.replace('A &amp; B', '')
])('rejects invalid feed %#', (raw) =>
  expect(() => parseFeed('rss', 'news.example', raw)).toThrow()
);
it('bounds batches', () => {
  expect(() =>
    parseFeed(
      'api',
      'news.example',
      JSON.stringify({ items: Array(101).fill({ url, title: 'A' }) })
    )
  ).toThrow();
  expect(() => parseFeed('rss', 'news.example', ' '.repeat(524289))).toThrow();
});
