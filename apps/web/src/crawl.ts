import type { Story } from '@footballfan/contracts';
import { origin, pages, storyUrl } from './seo';
export function robots(allow: boolean) {
  return allow
    ? 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + origin + '/sitemap.xml\n'
    : 'User-agent: *\nDisallow: /\n';
}
export function sitemap(stories: Story[]) {
  const urls = new Map<string, string>();
  if (stories.length && stories.every((s) => s.indexable))
    for (const [path] of Object.values(pages)) urls.set(origin + path, '');
  for (const story of stories) {
    const url = storyUrl(story.slug);
    if (url && story.indexable && (story.state === 'PUBLISHED' || story.state === 'DEVELOPING'))
      urls.set(url, story.lastMaterialUpdateAt);
  }
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    Array.from(
      urls,
      ([url, date]) =>
        '<url><loc>' + url + '</loc>' + (date ? '<lastmod>' + date + '</lastmod>' : '') + '</url>'
    ).join('') +
    '</urlset>'
  );
}
