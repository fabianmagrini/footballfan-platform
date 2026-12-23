# ADR 0003 — Public reads and job delivery

Accepted for the local scaffold. See [delivery backlog](../BACKLOG.md).

## H1 — Engineering baseline

Run `pnpm check`, `pnpm format:check` and `pnpm test:coverage`. Turbo builds dependencies before dev. ESLint restricts direct database imports in controllers and web code and framework imports in domain code. These checks cover named import patterns. Full graph and cycle detection remain open.

## H2 — Visibility

PublicStories filters current records once per request. Only PUBLISHED or DEVELOPING with matching approved version qualify. ID and slug resolve against this same set. Tests exercise all lifecycle states and stale approval. H5 must push selection into indexed queries and enforce immutable revisions.

## H3 — Evidence

Validate response structure and source references, then check the trusted review for the same story and version. Every sentence needs support for each claim and a matching claim for each citation. Each supporting edge requires a locator. Missing permissions suppress the story. Tests include fabricated identifiers, stale reviews and missing support. The fixture stands in for an editor. Semantic support, locator resolution against stored excerpts and reviewer authentication remain H5/H7 work.

## H4 — Transactional delivery

Apply `apps/worker/migrations/001_jobs.sql` to a development database before using the runner. Use stable namespaced job keys per logical operation. PostgreSQL arbitrates concurrent inserts. The receipt, handler writes through tx and completion outbox record commit together. Exceptions permit retry. Keep receipts across the replay window. Roll back by stopping consumers and retaining tables. The entry point remains idle until H8 wires a queue and relay. External effects need downstream idempotency.

Set TEST_DATABASE_URL to a disposable PostgreSQL 17 database and run `pnpm test:db` directly. The test creates and removes its own random schema. It races eight deliveries, reconnects, rolls back an injected error and retries. CI runs this separately because ordinary workspace tests skip integration without a database.
