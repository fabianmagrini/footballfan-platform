# Community and reader delivery

## H9-01 • Interactive sign-in, key rotation and account closure

[ADR 0025](0025-authentication.md) supersedes hosted sign-in. The following settings apply only to legacy local fixtures.

Register an OIDC public client with an exact /sign-in callback at the reader origin, code flow with PKCE and CORS. Build the web app with VITE_COMMUNITY_ISSUER and VITE_COMMUNITY_CLIENT_ID. Configure COMMUNITY_ISSUER and HTTPS COMMUNITY_JWKS_URL on the API. Require the audience and claims in ADR 0007. Rotate by publishing both signing keys with unique kids ahead of signing, overlap through token expiry, and allow five minutes for JWKS caches. The static key and token entry remain available for tests when unconfigured. Verify real provider sign-in and rotation before rollout.

Migration 008 stores a subject hash for permanent local closure. Remove votes and submissions, replace authored comments with hidden placeholders and preserve incident and audit evidence. Identity provider deletion is separate. Confirm retention with the responsible owner. Run pnpm test:community with disposable PostgreSQL, then pnpm check.

## H9-02 • Boundaries, account notices and appeals

Migration 009 adds member controls by comment ID without public identity disclosure. Mute hides one direction. Block hides both authenticated views and prevents direct replies. Public threads remain public. Use the same placeholder to undo a preference. Moderators with MFA may issue one notice per open comment report. Zero hours warns, 1–168 restricts posting, editing, voting and submissions. Reporting, appeal and vote removal stay available. Check Account notices for decisions. A moderator other than the subject may resolve once, including the original moderator under single-staff operation. Sanctions and appeal decisions are immutable. Integration checks exercise owner isolation, reply denial, MFA, replay, restrictions and lifting.

## H9-03 • Staff triage and owner notifications

Migration 010 stores a single immutable decision per suggestion. In Moderator workspace load Review suggestions. Pending items exclude the reviewer's submissions and links already attached to published stories. Advance pages even when a filtered page is empty. Only moderator MFA can act. Decisions are serialized and notifications read the same record through owner-only joins. Review feedback is visible to the submitter. Acceptance does not fetch a link or grant rights. Community integration tests race decisions and check private visibility.

## H9-04 • Distributed account limits and discussion ranking

Migration 011 enforces 30 mutations per account per handler per minute across replicas. A PostgreSQL queue coalesces changes by story. Local API instances in embedded mode claim up to 50 at a time every five seconds using skip locked. [Personal](0033-personal-readiness.md#ready-07a-personal-discussion-ranking) reads current activity without a worker. Snapshot, queue acknowledgement and reader invalidation commit together. Grant the API role access to these tables before enabling it. Monitor discussion.delivery.failed, pending rows and oldest queue age.

Discussed weights log unique visible commenters twice as strongly as log votes and decays with days since latest activity. Eight distinct voters in sixty seconds flag a possible burst and cap vote weight at seven while the burst remains in the tally. Check voting alerts in Moderator workspace. These are initial thresholds, not proof of abuse. No account is sanctioned automatically. Test with pnpm test:community and pnpm test:community:browser.

## FE-11a • Published search and private follows

Migration 012 adds a PostgreSQL GIN index on current revision text and actor-scoped follows. GET search?q= uses plain terms against headline, category, summary, entities and source publisher, then the existing rights and evidence checks. Do not log query strings. GET me/follows returns preferences. PUT or DELETE me/follows/{id} modifies one authenticated interest. GET me/following returns the private filtered story list. All use no-store. Mute takes precedence across overlapping choices. Major includes officially announced and corroborated stories. pnpm test:community verifies source search, owner isolation, withdrawal and Top independence.

## FE-11b • Following and Search reader journeys

Use /following to filter available interests, adjust frequency and remove interests no longer in the public feed. Guest choices stay in local storage on this browser. Signing in loads a separate account list into memory for the page session. Leaving the page clears that session. Signing out returns to guest choices. A muted topic overrides followed clubs. Top remains global. The current catalogue is derived from the complete Latest response. Replace that catalogue with a paged endpoint before introducing partial feed pages.

Use /search?q=Sydney for shareable searches. Query data participates in reader invalidation. Search and Following inherit noindex. Run pnpm test:e2e for keyboard order, axe, mobile navigation, reload persistence, mute and search. Unit tests verify PKCE configuration, in-memory token storage, simulated JWKS overlap and key retirement. Exercise real provider login in staging with popup support before release.

## Verification scope

Use PostgreSQL 17 with a disposable loopback TEST_DATABASE_URL. Build first. Run pnpm test:db, pnpm test:community, pnpm test:community:browser, pnpm test:editorial, pnpm test:incidents, pnpm test:ingestion and pnpm test:e2e serially. The mobile journey includes reporting, issuing a restriction, appealing and lifting it. The live issuer, rollout privileges and actual data retention require separate operational checks.

## Recovering ambiguous writes

Serialize member changes and closure with the actor lock. Commit the acknowledgement and change together. A matching actor, UUID and operation fingerprint can return the original acknowledgement even after later changes. Refresh current state before acting on it. This adds storage and serializes concurrent changes by one actor. Keep the separate existing submission and moderation receipts. See [recovery](../runbooks/GCP-BOOTSTRAP.md#confirming-mutation-outcomes).
