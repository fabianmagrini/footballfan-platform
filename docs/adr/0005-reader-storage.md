# H5 — Reader storage

## H5a

Use the existing postgres.js driver in the Nest adapter. The advisory lock and migration ledger share one transaction. Ship apps/api/migrations beside dist. Keep public text IDs for compatibility. Mutable stories point to immutable versioned JSON content with relational source links and immutable observations. The database prevents pointer rollback. Restore through a newer corrective revision. The integration test races migrations, checks constraints and reconnects.

## H5b

SourceRegistry accepts internal typed registrations. New records are pending with all permissions off. A human-reviewed decision must supply reviewer, timestamp, terms reference and specific permissions. Fetch selection requires explicit fetch permission. No polling or admin HTTP endpoints exist yet. H7 owns authenticated decisions and H8 must revalidate destinations before requests. Synthetic seed writes one approved display-only fixture transactionally and never reactivates disabled records.

## H5c

Nest selects storage on startup. DATABASE_URL selects PostgreSQL with no fallback on error. Production requires that variable and excludes fixture sources. The public query filters by lifecycle and current approval, joins every linked observation, then checks rights across the entire group. A disabled source hides the story on the next API read. See [FE-10](0010-reader-invalidation.md) for cross-client invalidation. All views use material timestamp and ID ordering pending ranking.

Run pnpm build and pnpm db:migrate with a dedicated migration identity. Use pnpm db:seed only on a disposable development database. The API needs SELECT access to reader tables. Keep the migration ledger and SQL files together. On failure the migration transaction rolls back. For application rollback keep the additive schema and deploy the last compatible database reader. Do not revert production to the fixture reader.

Verify with TEST_DATABASE_URL pointing at disposable PostgreSQL and pnpm test:db. CI migrates a separate default schema, seeds it and runs the compiled SSR suite against Nest. Tests cover missing approvals through the controller, reconnect, synthetic exclusion, rights revocation and withdrawal. Seed is the only writer for now. H7 must implement version creation and authenticated approval. No external sources are provisioned.
