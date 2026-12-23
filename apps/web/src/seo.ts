import type { Story, FeedResponse } from '@footballfan/contracts';
import type { View } from './api';
export const origin = 'https://footballfan.com.au';
export const enabled = import.meta.env.PROD && import.meta.env.VITE_INDEXING_ENABLED === 'true';
export const pages = {
  top: [
    '/',
    'Top football stories',
    'Follow the biggest football stories with attributed reporting and evidence updates.'
  ],
  latest: [
    '/latest',
    'Latest football news',
    'Read the latest material updates, announcements and corrections in football.'
  ],
  discussed: [
    '/discussed',
    'Most discussed football stories',
    'Explore the football stories attracting discussion and check the reporting behind them.'
  ]
} as const;
export function storyUrl(slug: string) {
  if (!slug.trim() || slug === '.' || slug === '..' || /[\\/]/.test(slug)) return undefined;
  return origin + '/stories/' + encodeURIComponent(slug);
}
function jsonLd(data: object) {
  return {
    type: 'application/ld+json',
    children: JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll(
      '<',
      '\\u003c'
    )
  };
}
function metadata(
  url: string,
  title: string,
  description: string,
  live: boolean,
  type: 'article' | 'website'
) {
  const name = title + ' | Football Fan';
  return {
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { title: name },
      { name: 'description', content: description },
      { name: 'robots', content: live ? 'index, follow' : 'noindex, nofollow' },
      { property: 'og:type', content: type },
      { property: 'og:site_name', content: 'Football Fan' },
      { property: 'og:locale', content: 'en_AU' },
      { property: 'og:title', content: name },
      { property: 'og:url', content: url },
      { property: 'og:description', content: description },
      { name: 'twitter:card', content: 'summary' },
      { name: 'twitter:title', content: name },
      { name: 'twitter:description', content: description }
    ]
  };
}
export function feedHead(view: View, data?: FeedResponse, allow = enabled) {
  const [path, title, description] = pages[view];
  const live = allow && !!data?.stories.length && data.stories.every((s) => s.indexable === true);
  return {
    ...metadata(origin + path, title, description, live, 'website'),
    scripts: live
      ? [
          jsonLd({
            '@type': 'CollectionPage',
            name: title,
            url: origin + path,
            description,
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: data?.stories
                .filter((s) => storyUrl(s.slug))
                .map((s, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  url: storyUrl(s.slug),
                  name: s.headline
                }))
            }
          })
        ]
      : []
  };
}
export function storyHead(story: Story, allow = enabled) {
  const url = storyUrl(story.slug);
  if (!url) return { meta: [], scripts: [], links: [] };
  const description =
    story.evidenceStatus.replaceAll('_', ' ') +
    ' · ' +
    (story.summary[0]?.text ?? story.headline).slice(0, 155);
  const live = allow && story.indexable === true;
  return {
    ...metadata(url, story.headline, description, live, 'article'),
    scripts: live
      ? [
          jsonLd({
            '@type': 'WebPage',
            url,
            name: story.headline,
            description,
            inLanguage: 'en-AU',
            dateModified: story.lastMaterialUpdateAt,
            publisher: { '@type': 'Organization', name: 'Football Fan', url: origin + '/' },
            citation: story.sources.map((source) => ({
              '@type': 'CreativeWork',
              url: source.url,
              publisher: { '@type': 'Organization', name: source.publisher }
            }))
          })
        ]
      : []
  };
}
