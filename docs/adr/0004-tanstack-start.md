# FE-01 — TanStack Start

Start owns HTML, route matching and query hydration. NestJS owns API validation, authorisation and editorial policy. Web code consumes only public contracts over HTTP. Create a fresh router and QueryClient per SSR request. Never forward browser credentials to a configurable destination.

## FE-01 — Boundaries

Use Vite 8 because Start 1.170 requires Vite 8 or Rsbuild 2.0.5+ and the previous app used Rsbuild 1.7. Keep the generated route tree in Git for clean type checks. ESLint restricts web imports of database and API internals. Verify with pnpm lint and pnpm typecheck.

## FE-02 — Rendering

Start owns the document, stylesheet and hydration scripts. Run pnpm build, start the compiled Nest API on port 3001, then run `node apps/web/scripts/ssr.mjs`. CI strips scripts and verifies the fixture appears in rendered HTML. Use a Start-compatible server runtime and serve dist/client assets. Static hosting alone cannot serve this build.

## FE-03 — Routes

The same smoke test checks /, /latest, /discussed, detail by slug and two 404 cases. Nest still returns one fixture for all views. Removed inactive controls pending real account, transfer and policy routes. Story timelines and canonical redirects remain FE-07/08.

## FE-04 — Data

Each getRouter call creates an isolated QueryClient. The router integration transfers loader data to the browser. Public queries use separate keys and 30 seconds of freshness. The [FE-10 reader signal](0010-reader-invalidation.md) overrides freshness on editorial changes. Run `pnpm --filter @footballfan/web test` for component, isolation and hydration checks. SSR reads API_ORIGIN (default http://127.0.0.1:3001). Route browser /api requests to the same Nest service via the deployment proxy. No private queries or cookie forwarding.
