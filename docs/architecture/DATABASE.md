# PostgreSQL data model

The API and jobs share PostgreSQL 17 with scoped identities. Apply registered migrations in order using a migration principal. The [runner](../../apps/api/src/db/migrate.ts) takes a transaction advisory lock and records versions in reader_migrations. Existing versions are skipped. Never rewrite an applied migration.

```mermaid
erDiagram
  sources ||--o{ source_items : identifies
  source_items ||--o{ source_revisions : observes
  source_revisions ||--o{ revision_sources : supports
  stories ||--o{ story_revisions : versions
  story_revisions ||--o{ revision_sources : cites
  sources ||--o| feed_polls : schedules
  source_revisions ||--o| feed_outbox : queues
```

The story pointer selects one version by story ID and version. A revision can cite multiple immutable observations. Per-source canonical URL and item checksum constraints prevent duplicate observations. Revision order controls attribution.

| Data owner               | Responsibility and isolation                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Source operator and jobs | Maintain approved registry policy separately from leases, outbox and retry bookkeeping                            |
| Editorial                | Append revisions, decisions, merges and AI assessments. Never repair history with an in-place edit                |
| Community and moderation | Scope votes, comments and reports to actors. Restrict safety details and preserve action history                  |
| Identity operator        | Approve profile membership and privileged grants independently. Session role reads grants but cannot approve them |
| Mail operator            | Keep delivery and suppression separate from login approval                                                        |

## Migration inventory

<!-- inventory -->

| Migration                                                                      | New tables or change                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| [001_reader.sql](../../apps/api/migrations/001_reader.sql)                     | sources, source_items, source_revisions, stories, story_revisions, revision_sources        |
| [002_editorial.sql](../../apps/api/migrations/002_editorial.sql)               | editorial_decisions                                                                        |
| [003_ingestion.sql](../../apps/api/migrations/003_ingestion.sql)               | feed_polls, feed_outbox                                                                    |
| [004_community.sql](../../apps/api/migrations/004_community.sql)               | suggestions, submission_keys, votes, comments, reports, moderation_actions, locked_threads |
| [005_proposals.sql](../../apps/api/migrations/005_proposals.sql)               | ai_runs, ai_reviews                                                                        |
| [006_reader_version.sql](../../apps/api/migrations/006_reader_version.sql)     | reader_version                                                                             |
| [007_merges.sql](../../apps/api/migrations/007_merges.sql)                     | story_merges                                                                               |
| [008_accounts.sql](../../apps/api/migrations/008_accounts.sql)                 | closed_accounts                                                                            |
| [009_safety.sql](../../apps/api/migrations/009_safety.sql)                     | boundaries, sanctions, appeals, appeal_results                                             |
| [010_triage.sql](../../apps/api/migrations/010_triage.sql)                     | suggestion_decisions                                                                       |
| [011_discussion.sql](../../apps/api/migrations/011_discussion.sql)             | account_limits, rank_events, discussion_rank                                               |
| [012_discovery.sql](../../apps/api/migrations/012_discovery.sql)               | follows                                                                                    |
| [013_poll_usage.sql](../../apps/api/migrations/013_poll_usage.sql)             | poll_usage                                                                                 |
| [014_membership.sql](../../apps/api/migrations/014_membership.sql)             | profile_members                                                                            |
| [015_browser_sessions.sql](../../apps/api/migrations/015_browser_sessions.sql) | browser_sessions                                                                           |
| [016_mail.sql](../../apps/api/migrations/016_mail.sql)                         | transactional_mail, mail_suppression                                                       |
| [017_poll_rights.sql](../../apps/api/migrations/017_poll_rights.sql)           | poll rights                                                                                |
| [018_identity_grants.sql](../../apps/api/migrations/018_identity_grants.sql)   | identity_grants                                                                            |
| [019_identity.sql](../../apps/api/migrations/019_identity.sql)                 | actor_links, identity_invites, factor_uses                                                 |
| [020_factor_policy.sql](../../apps/api/migrations/020_factor_policy.sql)       | factor_setup, factor_attempts                                                              |
| [021_member_receipts.sql](../../apps/api/migrations/021_member_receipts.sql)   | member_receipts                                                                            |

<!-- end -->

Apply migration 021 before enabling keyed member writes. The community runtime needs SELECT, INSERT and DELETE on member_receipts and SELECT and INSERT access to the new closure_request column on closed_accounts. Verify these permissions under the restricted role before rollout. Existing closure rows can retain NULL.

Back up before schema changes, test migration twice in isolation and verify old and new readers before switching. Rehearse [private SQL recovery](../runbooks/PRIVATE-SQL.md). Prefer a corrective additive migration if old binaries cannot safely serve. Never roll back into a privilege bypass. See [session grants](../runbooks/IDENTITY.md) for restricted permissions.
