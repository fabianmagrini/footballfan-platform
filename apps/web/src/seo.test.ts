import { robots, sitemap } from './crawl';
import { storyHead } from './seo';
import type { Story } from '@footballfan/contracts';
import { it, expect } from 'vitest';
import { feedHead, storyUrl } from './seo';
it('encodes slugs and rejects path traversal', () => {
  expect(storyUrl('cup ?#')).toBe('https://footballfan.com.au/stories/cup%20%3F%23');
  for (const slug of ['..', 'a/b', '']) expect(storyUrl(slug)).toBeUndefined();
});
it.each(['top', 'latest', 'discussed'] as const)(
  'defaults %s to noindex and one canonical',
  (view) => {
    const head = feedHead(view, undefined, true);
    expect(head.links).toHaveLength(1);
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex, nofollow' });
    expect(head.meta).toContainEqual({ property: 'og:url', content: head.links[0]!.href });
  }
);

const story: Story & { state: 'PUBLISHED' } = {
  id: 's',
  slug: 'cup',
  headline: 'Cup </script><script>bad()',
  version: 1,
  category: 'competition',
  state: 'PUBLISHED',
  lastMaterialUpdateAt: '2026-12-01T00:00:00Z',
  evidenceStatus: 'reported',
  summary: [],
  entities: [],
  sources: [{ id: 'r', publisher: 'Daily', url: 'https://example.org', role: 'origin' }],
  engagement: { upvotes: 0, commentCount: 0 },
  aiAssisted: false
};
const liveStory = { ...story, indexable: true as const };
it('requires both production eligibility and launch permission', () => {
  expect(storyHead(story, true).scripts).toEqual([]);
  expect(storyHead(liveStory, false).scripts).toEqual([]);
  expect(
    feedHead('top', { stories: [story], snapshotId: '1', nextCursor: null }, true).scripts
  ).toEqual([]);
});
it('serializes public citations without introducing markup or fabricated publication dates', () => {
  const head = storyHead(liveStory, true);
  const content = head.scripts[0]!.children;
  expect(content).not.toContain('<');
  expect(JSON.parse(content)).toMatchObject({
    '@type': 'WebPage',
    name: story.headline,
    citation: [{ url: 'https://example.org' }]
  });
  expect(content).not.toContain('datePublished');
  expect(head.meta).toContainEqual({ name: 'robots', content: 'index, follow' });
});
it('orders feed entries by displayed position', () => {
  const head = feedHead(
    'latest',
    { stories: [liveStory], snapshotId: '1', nextCursor: null },
    true
  );
  expect(JSON.parse(head.scripts[0]!.children)).toMatchObject({
    mainEntity: { itemListElement: [{ position: 1, url: storyUrl('cup') }] }
  });
});

it('advertises the sitemap only after release', () => {
  expect(robots(false)).toContain('Disallow: /\n');
  expect(robots(true)).toContain('Sitemap: https://footballfan.com.au/sitemap.xml');
});
it('deduplicates eligible URLs and excludes fixtures and withdrawals', () => {
  const xml = sitemap([
    liveStory,
    liveStory,
    { ...story, slug: 'demo' },
    { ...liveStory, state: 'WITHDRAWN', slug: 'removed' }
  ]);
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect([...doc.querySelectorAll('loc')].map((n) => n.textContent)).toEqual([storyUrl('cup')]);
  expect(doc.querySelector('lastmod')?.textContent).toBe(story.lastMaterialUpdateAt);
  expect(sitemap([])).not.toContain('<loc>');
});
