# Personal hosting capacity and affordability

Accepted for offline planning. Deployment remains on hold. This decision supplements [operating profiles](0023-operating-profiles.md), [bootstrap](0027-gcp-bootstrap.md) and [Better Auth](0032-better-auth.md).

## Decision

Keep the Sydney-first, invitation-only Personal design as the evaluation target. Use Cloudflare Access and a Worker in front of an authenticated gateway, internal Cloud Run with a loopback API and private PostgreSQL. Better Auth owns application sessions. Require independent application invitations, scoped authorization and staff factors even after edge authentication. Leave the apex unchanged. Do not permit direct origin bypass. Keep Tunnel as an unapproved fallback. Prove outbound Google OAuth without NAT or reprice the NAT route.

Use one service slot with zero to two instances per revision and concurrency 20. Omit scheduled polling, delivery and ranking initially. Keep backups and independent monitoring. Personal computes Discussed and vote bursts on request. Verify the database and cost impact before invitations. Retain direct connections and separate database roles. Defer a shared pooler and external admission controller until their isolation, availability and cost are justified.

## Constraints and alternatives

The current rollout permits two overlapping revisions. [Capacity validation](../runbooks/PRIVATE-SQL.md#capacity-and-validation) requires 54 connections without jobs or 60 with jobs. The 36-slot local experiment cannot establish support for that overlap. A lower floor would require enforceable admission, maintenance and rollback controls, tested failure handling and a new decision. Keep Beta and Production unchanged.

Keep Micro as a test candidate only. A higher connection flag does not add memory. Require effective server and role limits, memory below 80%, two spare ordinary slots and protected monitoring and maintenance during rollout and recovery. Require zero normal refusals. A failure after authentication cannot consume the exceptional initial-login allowance. See [drill evidence](../runbooks/GCP-BOOTSTRAP.md#sustained-local-community-drill).

The owner selected continuous availability and a revised A$60 monthly budget including taxes before promotional credits. Allocate A$50 to Google and A$10 to Cloudflare. The [forecast](../runbooks/COSTS.md#ready-02-personal-tax-inclusive-forecast) of A$46.90 fits with A$3.10 Google headroom assuming free Cloudflare and no NAT. A longer month combined with weaker AUD reaches A$50.13. NAT or Small exceeds Google's allocation. Review the stress case and routing before approval. Preserve monitoring, backups and access controls. Scheduled database shutdown remains unselected.

## Release gates

1. READY-04 through READY-07 must prove maintenance and rollback, private routing, independent alerting and a ranking policy offline. Reconcile revised tax-inclusive costs with each provider cap or record an explicit owner decision.
2. READY-08 through READY-10 must review least privilege, state recovery and preflight. Seek separate authorization for GCP-05 and GCP-06 together. Preserve the existing project. Verify budget delivery before workloads.
3. Require separate hosting authorization, private connectivity, effective capacity evidence, restore and rollback drills, AUTH-36 and GCP-13 acceptance before invitations. No offline forecast or mock plan constitutes approval.

## READY-04 maintenance boundary

Use an external, SQL-independent maintenance gate and a separate revision fallback. Retire the old process before replacing the Personal slot. Validate both immutable releases and reconcile writes before allowing either to serve. The [offline rehearsal](../runbooks/PERSONAL-MAINTENANCE.md) deliberately keeps the gate closed on ambiguous evidence. This accepts temporary downtime during controlled replacement. It does not justify lowering the database floor. Hosted ownership fencing, authenticated probes and traffic switching still require qualification.

## READY-05 private routing

Use a fixed-origin [two-hop proxy](../runbooks/PERSONAL-MAINTENANCE.md#ready-05b-proxy-boundaries). Bind the Worker to one gateway. The gateway exchanges its own runtime identity for application access. Run IAM must enforce both service boundaries. A public listener without IAM would expose the gateway's invocation privilege. Retain invitation and staff authorization inside the app. Hold both proxies by default. Recheck costs and real provider behaviour before enabling either hop.

## READY-06 Monitoring lifecycle

Keep the minute operations reader separate from user traffic, application releases and deferred jobs. Use short PostgreSQL coordination transactions with distinct execution-only access and a separate read-only session. Prefer a visible gap over repeating ambiguous work. The [offline policy](../runbooks/OBSERVABILITY.md#ready-06a-replay-and-retention) proposes a 30-second admission window and a 24-hour minimum for resolved claims. Never expire active ownership by age. An independent observer detects silence even when the reader cannot report failure. Delivery acceptance, human acknowledgement and verified resolution are separate facts. Keep the existing capacity and cost gates.

## READY-07a Personal discussion ranking

Keep Discussed available. On Personal, compute the score in the existing feed statement from distinct visible contributors and current votes. Use the existing logarithmic weights, burst cap, daily decay and story ID tie-break. Preserve the approval and source filters. Calculate decay at read time. Avoid work on idle instances, database writes on reads and per-story network calls. Other profiles keep their existing batch path. This trades additional database work on Discussed requests for avoiding a scheduled job. Validate latency, query plans and billed runtime under representative activity before hosting.

## READY-07b Moderator review

Personal evaluates the same vote window on each moderator request. Eight votes within 60 seconds inclusive cap the vote contribution at seven. Review up to 100 flagged stories ordered by latest vote then story ID. The computed timestamp records the observation. Only the existing moderator endpoint exposes burst flags. A flag requires human review and never imposes a sanction.

## READY-07c Freshness boundary

In Personal, commit a new [reader token](0010-reader-invalidation.md) with changed votes, posts, visibility changes and closure affecting engagement. The existing publication trigger covers story merges and withdrawals. Idempotent retries, unchanged votes and comment text edits leave the ranking intact. A missing version row aborts the engagement write. Time decay alone is evaluated on the next feed request. An open idle page keeps its last snapshot until revalidation.

## READY-08 Execution and state recovery

Separate temporary organisation creation privileges, provider operations, per-root state impersonation and emergency recovery. Keep state writers keyless. Use the [offline review](../runbooks/GCP-BOOTSTRAP.md#offline-review-command) to bind reviewed files and plans to a single Personal target. A first migration requires an empty destination. Recovery requires a protected displaced copy, independent inventory reconciliation and a conditional write against the observed generation. Preserve the original seed until remote verification finishes. A partial operation requires reconciliation. Evidence validation cannot grant authority or change cloud state.

## READY-09 Deployment preflight

Keep the offline rehearsal permanently on HOLD. Require a clean candidate, separate protected plan bundle and matching backend and release metadata for Personal hosting review. Confirm actual Sydney backup placement during later authorized verification. See the [preflight runbook](../runbooks/PREFLIGHT.md).

## READY-10 Foundation decision

Keep the [foundation decision](../runbooks/FOUNDATION.md) separate from hosting qualification. The first seed must cover both projects and their state controls together. Even a matching owner record leaves the offline tool on HOLD. Require independent authentication and a fresh check before execution. Stop again before state migration.

## GCP-05a.5b.3d Sydney logging

The owner selected Sydney as the organisation default for future inheriting projects. Keep the two direct child projects. The previous global fallback would leave system log buckets outside the selected region. A folder override would change the reviewed parent and privilege model. Existing resources remain outside this decision.

[Foundation review](../runbooks/FOUNDATION.md#gcp-05a5b3d-logging-placement) now requires a fresh organisation location observation. The shared hosting root targets the Sydney `_Default` bucket only. Verify both system buckets in both projects after authorised creation. No setting is changed by this decision.

## GCP-05d offline assessment boundary

Keep [Personal incident rehearsals and prerequisite checks](../runbooks/FOUNDATION.md#gcp-05d-offline-rehearsals) separate from operational release evidence. Early automated containment can be rehearsed without weakening the accepted manual evidence contract. No simulator output satisfies live recovery, staffing, consent, IAM or provisioning gates. Consider any hosted adoption and its retention and delivery costs separately.
