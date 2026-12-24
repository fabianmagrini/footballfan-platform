# Release operations

## H11a • Security

Use Node 22.22.2+ on the 22 line, pnpm 10.12.1, Docker Compose v2 and Trivy 0.76.2. Use a frozen install. Run pnpm security:deps, pnpm security:source and pnpm security:compose. CI checks the lockfile including dev dependencies and scans the checkout before installation. Docker Compose is checked separately for local-only ports and privileges. Working tree scans do not cover Git history.

Use the candidate procedure below for application releases. The single-image security:image command is diagnostic only. The Image security workflow accepts public digests and rebuilds, scans and tests the database runtime weekly on ARM64 and AMD64. Use a trusted private runner for private images. High and critical findings or scanner failure block promotion. Record the digest, platform, scanner database timestamp and results. Rebuild or replace the affected artifact and rescan. Rotate exposed credentials immediately.

Run `bash infra/verify-postgres.sh` before the database drills. It builds without cache, scans and smoke-tests the local image. Check Alpine support and review upstream advisories for source-built components. See [database scan evidence](../adr/0011-postgres-runtime.md). Use the Release candidates workflow for application images. No exceptions were added.

See [release security](SECURITY.md) for dependency updates, upstream review and mandatory signed inventories. Local scans and the public Image security workflow provide diagnostics only.

## Publishing candidates

After CI passes for the reviewed main commit, manually dispatch **Release candidates**. Each native Linux runner tests and scans its own build before pushing unique GHCR tags. The workflow records the registry digests, generates GitHub provenance for each, rescans by digest, verifies the signer workflow and commit, and replays the synthetic test against pulled artifacts. Download both platform artifacts within seven days. Reject the set if either job fails, including after partial publication. Do not deploy a tag. Package visibility stays at registry defaults. No production environment or credentials are needed.

### Disposable staging

Supply a previous successful Release candidates run ID as **baseline**. Select a compatible main build whose artifacts are still available. The first build can omit this input to establish a baseline. Subsequent rehearsals must include it. Each native runner verifies the prior workflow, commit, repositories, lock and attestations and rescans the previous images. The runner pulls both sets by digest and switches baseline → candidate → baseline on one private synthetic database. Only the initial baseline is seeded. Rollback runs without reversing migrations. Require rehearsal.json with all three phases in both artifacts. A missing artifact, failed scan or incompatible schema blocks promotion.

This rehearsal checks application compatibility. Separately verify external routing, traffic switching, TLS, secrets and managed database recovery in the target environment. No workflow routes public traffic.

## Application candidate procedure

Use a clean checkout of the reviewed commit with Docker Buildx. Obtain the **platform manifest** references from trusted build outputs for web, API and worker, including any unchanged services. Verify each build's provenance and source revision against the approved deployment plan. Use fully qualified references like `ghcr.io/organisation/web@sha256:…` with 64 lowercase hex characters. Tags, local image IDs and multi-platform indexes cannot substitute for these references.

For public repositories dispatch **Image security** on the reviewed ref. Provide all three references and the target platform. Compare the workflow SHA with the approved commit. Successful runs retain lock.json and scanned.json for seven days. Archive reviewed copies in restricted evidence storage. For a local run set WEB, API and WORKER and choose an existing private directory outside the checkout for EVIDENCE. Use a new directory for each run.

```sh
set -eu
umask 077
pnpm --silent release:lock linux/amd64 "$WEB" "$API" "$WORKER" > "$EVIDENCE/lock.json"
pnpm --silent release:scan "$EVIDENCE/lock.json" > "$EVIDENCE/scanned.json"
```

Repeat for linux/arm64 when deployed. Public scanning uses a pinned scanner container without host credentials. For private images use a trusted runner with read-only registry credentials, native Trivy 0.76.2, default vulnerability policy and FF_NATIVE_TRIVY=1. Keep private references out of public dispatch inputs. Discard incomplete outputs on failure. Investigate blocked roles with the single-image diagnostic command.

Copy the signed Release candidates scanned.json into a separate evidence.json in the same directory. Add only checks to the copy. Keep the original signed summary and three .cdx.json files unchanged. Keep the generated images, platform, commit, digest and scans unchanged. The top-level digest binds the entire set. Deploy by the individual images entries. Recheck all references against the deployment configuration, review scanner coverage and retain the previous lock for rollback. Scans expire after 24 hours and database metadata after 48 hours. Attest imageScan after scanning. See [candidate identity](../adr/0012-release-candidates.md).

## H11b • Monitoring

Use the [observability runbook](OBSERVABILITY.md) for instrumentation, dashboards and routing checks.

Use GET /api/v1/health for liveness and /api/v1/ready for reader readiness. Production requires PostgreSQL. Readiness verifies migration 006 and the reader token and runs the reader query with a two-second response deadline. It excludes optional integrations. Return an instance to traffic only after repeated successes. Investigate consecutive 503s before restarting.

Collect http.request JSON from API stdout. Match the server-generated requestId to X-Request-Id. Aggregate durationMs and status by method and route template. Access records omit IPs, URLs, tokens, payloads and query strings. Do not capture headers or bodies at the proxy. Restrict logs to operators. Measure monthly public availability with external probes and server errors, including timeouts and deploys, excluding client errors. Alert at 99.5% monthly availability risk or sustained public p95 ≥400 ms.

Run pnpm ops:metrics once per minute with OPS_DATABASE_URL under a dedicated read-only role. Exit 0 means no alerts, 1 means unavailable and 2 means alert conditions. Page the safety lead immediately on safety-report. Page operations for dead letters or oldest delivery ≥900 seconds. Use ADR 0006 to investigate. Join feed_outbox.revision_id through revision_sources to editorial_decisions on story_id and version for private tracing. AI totals are month-to-date UTC. Investigate adapter failures and any spend, disable generation and keep manual review available. Route only aggregate metrics to alerting. Deduplicate repeated notices until acknowledged. Set up and test the collector, probes, paging and access controls before launch.

## H11c • Load

After pnpm build, run pnpm test:load with local Docker. The script starts its own PostgreSQL 17 container on a random loopback port, migrates it and polls 200 synthetic sources with 50 observations each. Four consumers dispatch 10,000 events to private review while eight concurrent readers perform 1,000 feed and 1,000 story GETs against an ephemeral Nest listener. The test checks response contents, empty backlog, zero dead letters and a nearest-rank p95 below 400 ms on each route. All observations must reach review within 900 seconds.

This compresses twice the daily planning volume into a burst with one request per assumed daily reader. A single published fixture makes private data leaks detectable. It does not model a large public catalogue, a full day of sessions, publisher latency, TLS, edge caching or real devices. Repeat in isolated staging with representative data, traffic and page measurements before approval. Record p75 LCP ≤2.5 s and INP ≤200 ms separately.

## H11d • Recovery

Run pnpm test:recovery after building. The drill creates an isolated PostgreSQL 17 instance, captures a custom-format dump in memory, adds a post-snapshot vote and stops the source. A new cluster receives the verified archive in a single transaction. The drill checks a corrupted copy fails integrity verification, compares every public table, verifies vector values and the HNSW index, runs migrations again, checks visibility, uniqueness, immutable audit and replay, and dispatches pending work exactly once. Neither Docker drill accepts a database URL or external target. Only newly created containers are stopped.

The local timer runs from simulated loss through verified reads and replay. Snapshot age is measured at loss. A small synthetic restore cannot certify live RPO or RTO. For production, operations must enable encrypted automated backups at least daily plus continuous WAL archiving where available, restrict backup roles, store copies separately, monitor successful backup age and test key access. Alert before 24 hours of exposure. Perform a timed staging restore before launch, quarterly and after backup or schema changes.

For data loss, declare an incident, record the last known good transaction and detection time, stop writes and workers, and preserve the affected cluster. Provision a clean isolated target with compatible PostgreSQL extensions and roles. Restore the newest verified good backup and replay WAL to the approved point. Compare table counts, revision and permission invariants, private audit records and queued work. Validate readiness and reader, editor and moderation smoke tests. Reconcile missing writes before an authorised cutover. Keep the original isolated until incident closure. Escalate if potential loss exceeds 24 hours or recovery could exceed four hours. Retain measured loss window and time until verified service, including cutover.

See the [private staging runbook](STAGING.md) for target deployment, traffic reversal and managed restore drills.

## H11e • Decision and rollout

1. Assign named release, security, database, operations, editorial and moderation leads with recorded cover hours, escalation channels and incident authority. Confirm source terms, deletion and retention handling, privacy review, staffing, full P0 acceptance and AI gates. Record any deferred P1 limitations.
2. Build once from a clean reviewed commit. Record image digests, dependency lockfile and previous working digests. Keep environment credentials separate. Verify TLS, CSP, egress restrictions, backups, MFA, least privilege and no-store policies. Test all kill switches in staging. Automated publication remains disabled.
3. Run CI and scans, representative staging drills and an alert delivery test. Review migration compatibility with old and new binaries. Restore a copy before rehearsal. Use additive migrations, separate destructive cleanup and require explicit approval for data loss risk.
4. For each candidate run `pnpm release:check /absolute/private/evidence.json` from the clean checkout. Use the scanned candidate with a checks object. Use each name from infra/release.mjs as a key. Each value must repeat commit and digest and include passed (true), owner, at (UTC ISO timestamp) and evidence (HTTPS record URL). Evidence must be attested within the last seven days. Keep records in restricted storage. The checker verifies completeness and freshness only. The release owner must authenticate signers, review linked evidence, compare the digest to the artifact and enforce the protected deployment approval. No script deploys.
5. After approval, pause consumers, confirm backup and rollback readiness, apply compatible migrations once, then canary the API and web by digest. Smoke test readiness, approved story reads, withdrawn content, denial of anonymous admin access and cache invalidation. Watch errors, latency, safety reports and queue lag. Resume approved workers gradually. Promote only while all checks stay green. Record start, completion and owners.

### Incident response and rollback

Stop rollout on repeated readiness failures, persistent p95 breaches, unexpected spend, unsafe exposure, data corruption or lost writes. The incident lead timestamps detection, assigns a scribe and notifies affected operations, editorial, security and moderation owners. Preserve restricted evidence using request IDs. Avoid copying user text into incident channels.

Disable affected paths using INGESTION_ENABLED, AI_PROPOSALS_ENABLED and COMMUNITY_SUBMISSIONS_ENABLED and stop relevant schedules. Restart processes after environment changes. Stop delivery separately. For an unsafe story use editorial withdrawal, purge caches and verify anonymous reads and [open reader tabs](../adr/0010-reader-invalidation.md). Revoke compromised credentials. Route traffic to the previous compatible digests. Prefer a forward schema fix over reversing data changes. For corruption follow H11d. Verify the same smoke checks, reconcile queues, notify stakeholders and document the timeline, impact and corrective actions.

### Local rehearsal record

A synthetic run processed 200 sources, 10,000 observations and 2,000 reads in about 16 seconds. Feed and story p95 were 6.54 and 6.40 ms. Recovery compared 19 tables after restoring a 48,896-byte archive, with a 0.108-second snapshot age and 1.17-second measured recovery. These observations are local smoke evidence only. Release remains blocked pending the backlog gates.
