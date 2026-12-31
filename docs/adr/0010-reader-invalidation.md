# FE-10 • Cross-client reader invalidation

## A • Committed public changes

Migration 006 maintains an opaque UUID shared across API instances. PostgreSQL triggers rotate the token in the same transaction as publication, correction, withdrawal, changes to a public slug or a linked source's display permissions. Private candidate writes and unrelated registry administration leave it alone. A rollback cannot announce a withdrawal. The reader needs SELECT on reader_version and story and registry writers need UPDATE on its token. Apply the migration before rolling out API instances.

GET /api/v1/reader/version exposes only the token. Public feed, detail and timeline responses carry X-Reader-Version sampled before loading the data. A concurrent edit can cause an extra refresh but cannot tag a stale read as fresh. Route all reads to the same strongly consistent database. API reads and server-rendered documents use no-store. Preserve the header and bypass proxy caches for dynamic pages and API responses. Purge older HTML and API objects when deploying. Hashed static assets remain cacheable.

## B • Browser reconciliation

The client samples the shared version every two seconds while visible and on initial mount, focus, page restoration, visibility changes and reconnection. Short polling works through the current HTTP proxy and across API replicas without keeping one socket open per reader. Only one check runs at a time. The initial check compares the version in hydrated query data with the live value, closing the race between SSR and hydration. A failed probe never acknowledges a change.

A mismatch cancels reader fetches, removes inactive feed and story keys (including ID and slug aliases), invalidates active queries and refreshes TanStack Router loaders and head metadata. Loaders use fetchQuery to respect invalidation. A withdrawn detail becomes the public 404. The private editorial workspace is excluded from route reloads. Unchanged tokens require no additional full feed or detail reads. Existing browser data can remain visible offline or in suspended tabs until reconnection. No protocol can retract content already downloaded, copied or saved.

If three consecutive version probes fail, the client attempts a full reader refresh. Network outages can still prevent retrieval. Introduce the API before the browser bundle, then verify the proxy forwards X-Reader-Version and honours no-store even for missing stories. Disable any stale-on-error or offline copies of these routes. Older tabs running pre-FE-10 code require a reload.

## C • Verification and budgets

Run pnpm check and pnpm format:check. Use a disposable PostgreSQL 17 TEST_DATABASE_URL for pnpm test:db and pnpm test:editorial. The editorial test opens separate browser contexts, verifies approval, interrupts a version probe during correction, reconnects, checks metadata, withdraws, then checks back and forward navigation. The server smoke test verifies no-store on both successes and 404s. Run pnpm test:e2e separately for the browser matrix.

| Regression budget                                                              | Limit           |
| ------------------------------------------------------------------------------ | --------------- |
| Version response JSON                                                          | 64 bytes        |
| Compressed client JavaScript across all chunks                                 | 200 KiB         |
| Compressed CSS                                                                 | 8 KiB           |
| Withdrawal through both foreground reader contexts in the local editorial test | Under 5 seconds |

These budgets are engineering thresholds chosen for the current build. The separate H11 staging gate measures actual web vitals and serving latency. Normal polling costs about 30 checks per foreground tab per minute plus wake-ups. Watch http.request duration and volume for /api/v1/reader/version. A global token trades some unrelated reloads for correct invalidation across all feed views and aliases. Revisit fan-out and targeted invalidation as traffic grows. Discussion ranking also rotates this shared token at batch delivery or, for [Personal](0033-personal-readiness.md#ready-07c-freshness-boundary), on committed engagement changes. Private workspaces and third-party search engine caches remain outside this signal.
