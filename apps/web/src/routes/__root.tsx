import { ReaderSync } from '../ReaderSync';
import { ReaderShell } from '../components/ReaderShell';
import { Button } from '../components/ui/button';
import {
  HeadContent,
  Scripts,
  Link,
  Outlet,
  createRootRouteWithContext
} from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import css from '../styles.css?url';
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'robots', content: 'noindex, nofollow' },
      { title: 'Football Fan' }
    ],
    links: [{ rel: 'stylesheet', href: css }]
  }),
  shellComponent: ({ children }) => (
    <html lang="en-AU">
      <head>
        <HeadContent />
      </head>
      <body>
        <ReaderShell>{children}</ReaderShell>
        <Scripts />
      </body>
    </html>
  ),
  notFoundComponent: () => (
    <section className="text-foreground">
      <h1>Page not found</h1>
      <Button asChild>
        <Link to="/">Top stories</Link>
      </Button>
    </section>
  ),
  component: () => (
    <>
      <ReaderSync />
      <Outlet />
    </>
  )
});
