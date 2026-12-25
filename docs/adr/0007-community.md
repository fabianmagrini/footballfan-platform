# H9 Community

See [the community extensions](0021-community-reader.md) for updated controls.

## Ownership

The community API verifies RS256 bearer tokens against COMMUNITY_PUBLIC_KEY and COMMUNITY_ISSUER. Require audience footballfan-community, sub, iat, exp, email_verified=true, lifetime since issue at most 15 minutes and role contributor or moderator. Moderators require mfa in amr. The issuer and subject identify an account. No request body can select the owner. Use a separate COMMUNITY_DATABASE_URL for scoped database access, otherwise DATABASE_URL is used.

Submissions default off. COMMUNITY_SUBMISSIONS_ENABLED=true permits canonical URL suggestions with optional context. Include a UUID Idempotency-Key. Reusing a key with different input conflicts. The first context per owner and URL wins. Owner-only status checks return a public match or pending. Suggestions are a manual triage queue. No arbitrary submitted URL is fetched and no suggestion gives a vote. Run pnpm test:community after building with a disposable TEST_DATABASE_URL to verify these boundaries.

## Votes and comments

Community writes resolve the currently approved story through the reader policy. Use the story ID, not the slug. PUT and DELETE on stories/{id}/vote set desired state. The primary key enforces uniqueness. PostgreSQL reads count actual votes and visible comments independently of stored editorial metadata.

GET stories/{id}/comments returns newest first with an opaque UUID cursor (30 rows). Authenticated GET stories/{id}/discussion also marks the viewer's own comments. Public responses omit account IDs. Replies reference a parent in the same story. PATCH comments/{id} requires the author's token and current version. A stale edit returns 409. Thread locks block replies and edits. The integration test races votes and edits and checks reply integrity and public privacy.

## Reports and moderation

POST reports privately records a story or comment, reason and detail. One unresolved report per reporter and target is allowed. The original comment is captured for review alongside its latest text. Safety reports sort first among open cases. This is a priority queue without an on-call alerting service.

GET admin/reports and POST admin/reports/{id}/actions require moderator MFA. Check original and current text before acting. Supply expectedActions for the target, commentVersion (null for story reports), a reason and a UUID Idempotency-Key. Conflicts require refresh. A moderator may dismiss, hide or restore a comment, or lock or unlock a story discussion. Use resolved cases for reversals. Hidden text becomes a placeholder, replies survive and counts exclude hidden posts. Decisions and state changes commit together. Only moderators can see private reasons and actor history through these routes. Integration tests cover denied access, action replay, stale actions, restoration and immutable history.

## Browser and verification

Run pnpm build and pnpm db:migrate before serving the application. The API needs PostgreSQL for community endpoints. From a published story, choose Read discussion for public comments or Participate to connect a short-lived test token. Choose Read discussion after connecting to load votes and comment controls. The token stays in component memory and is cleared on sign-out or leaving the story. Use Moderator workspace then Load reports for the global queue. Page numbers start at zero and each page contains at most 30 reports. Refresh after another moderator changes the queue.

With TEST_DATABASE_URL pointing to a disposable PostgreSQL 17 instance, run pnpm test:community and pnpm test:community:browser. The first runs HTTP requests against Nest with real signatures and database transactions. The second generates ephemeral tokens, starts the API and preview server and tests a mobile report journey with axe. Run browser suites serially because they share ports 3001 and 4173. CI includes both checks.

## Operational boundaries

The default API throttler applies per route and IP in one process. The issuer handles account verification. The token entry UI is for controlled testing. Do not use real account secrets for demos. Before public rollout, implement the open community items in the backlog. Treat the database as sensitive because it contains original reported text, reasons and account identifiers. Limit moderator access and keep this data out of analytics, traces and public caches.
