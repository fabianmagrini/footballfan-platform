import { createFileRoute } from '@tanstack/react-router';
import { robots } from '../crawl';
import { enabled } from '../seo';
export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(robots(enabled), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
        })
    }
  }
});
