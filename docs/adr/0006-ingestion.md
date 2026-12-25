# H8 source ingestion

## H8a • Accepted input

Parser version 1 reads RSS channel items, Atom entries with alternate links and api/official JSON objects containing an items array of title and url pairs. Only plain headlines and same-domain HTTPS links survive validation. The original feed and article bodies are never stored. Invalid entries reject the batch to prevent advancing validators past missing evidence. Limits are 512 KiB, 24 XML levels and 100 entries. DTDs are forbidden.

The worker feed tests compare all four mappings, hostile XML, destination checks, size limits and tracking removal. Identity uses the shared domain URL policy.

## H8b • Polling

Migration 003 adds an explicit headline right, default off. Only enabled reviewed sources with link, fetch and headline rights and supported parser version enter the poll view. A registry update invalidates cached validators and fences in-flight results. A one-minute lease with a random token lets another worker reclaim stalled requests. Network I/O happens outside transactions. IPv4 DNS answers must all be public unicast. The connection pins one answer while retaining the original TLS hostname. Redirects and compressed responses are refused. Use isolated outbound networking in deployment.

Successful batches commit observations, outbox events, ETag, Last-Modified and next due time together. Failed attempts back off from 30 seconds with jitter and stop on the fifth failure locally or after three retries under hosted [operating profiles](../runbooks/PROFILES.md). Inspect feed_polls.last_error and dead_at. After resolving the fault reset failures to zero, dead_at to null and due_at to now() for the affected source only. Registry changes also reset polling. The ingestion integration test covers revocation during fetch and dead-letter recovery.

## H8c • Review delivery

The worker owns observations. PostgreSQL uniqueness on source and canonical URL identifies an item. SHA-256 of the normalised headline identifies a distinct observation within it. Repeated metadata including a return to a previous headline is ignored. A changed headline creates a separate review candidate. Editors should check for an existing story and withhold duplicates. Cross-publisher clustering and automatic merging are outside this increment.

The API consumes feed_outbox with row locks and SKIP LOCKED. Each delivery rechecks source permissions and policy generation. A savepoint protects candidate creation, evidence linking and acknowledgement together. The observation ID determines the story ID, making replay safe even after a human decision. Candidates start in REVIEW_REQUIRED with an origin link, no summary and no approval. Revoking headline permission hides associated revisions on public and editorial reads.

Inspect undispatched feed_outbox rows by seq, failures, due_at and dead_at. Five delivery failures stop retries. Fix the cause before resetting failures, dead_at and due_at as for polling. A registry change quarantines earlier outstanding work immediately. Review the specific observation against the new terms before manually authorising a redrive with the current policy_version. Never blanket-reset quarantined work.

## H8d • Regression gates

After building, run `pnpm test:db`, `pnpm test:ingestion` and `pnpm test:editorial` with TEST_DATABASE_URL set to a disposable PostgreSQL 17 database. CI uses isolated schemas. The ingestion suite injects fictional JSON at the transport boundary, races pollers and consumers, expires a lease, reconnects between observation and delivery, breaks evidence insertion to test rollback and redrive, then checks the H7 queue and approved reader. Worker tests exercise XML and mock HTTPS separately. No test needs an enabled publisher.
