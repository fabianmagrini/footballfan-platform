import { createFileRoute } from '@tanstack/react-router';
import { enabled } from '../seo';
import { sitemap } from '../crawl';
import { loadFeed } from '../api';
export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const feed = enabled ? await loadFeed('top', request.signal) : undefined;
          if (feed?.nextCursor) throw Error('Incomplete feed');
          return new Response(sitemap(feed?.stories ?? []), {
            headers: {
              'Content-Type': 'application/xml; charset=utf-8',
              'Cache-Control': 'no-store'
            }
          });
        } catch {
          return new Response('Sitemap temporarily unavailable', {
            status: 503,
            headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' }
          });
        }
      }
    }
  }
});
