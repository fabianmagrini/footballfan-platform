# Delivery backlog

H1–H4 implemented for the scaffold. [Verification and limitations](adr/0003-public-reads-and-job-delivery.md). H11 tooling is implemented. Production approval remains blocked. [FE-10](adr/0010-reader-invalidation.md) is implemented. Require regression tests, operational notes and a green workspace check for each slice. See specification §§17–19 for launch gates.

| ID  | Scope                | Acceptance                                                                       |
| --- | -------------------- | -------------------------------------------------------------------------------- |
| H1  | Engineering baseline | Git, dependency boundaries, coverage and cold build work                         |
| H2  | Public reads         | Approved revisions only across feed, ID and slug                                 |
| H3  | Evidence             | Unknown or unrelated references fail closed                                      |
| H4  | Durable delivery     | Concurrent replay, restart and rollback tested on PostgreSQL                     |
| H5  | Story persistence    | Migrations, immutable revisions and rights registry replace fixtures             |
| H6  | Reader               | Routed detail and latest, mobile navigation, Playwright and accessibility checks |
| H7  | Editorial            | Authenticated review, correction, withdrawal and audit history                   |
| H8  | Ingestion            | Approved synthetic feed through outbox to review, replay and dead letters        |
| H9  | Community            | Ownership, vote uniqueness, reports and moderation tested                        |
| H10 | AI                   | Versioned proposals, evidence evaluation and adversarial holdout gates           |
| H11 | Release              | Security scans, telemetry, load and restore drills, rights and staffing sign-off |

## Frontend sequence

[FE-01 through FE-04](adr/0004-tanstack-start.md) implemented for the fixture reader. H11 tooling is implemented. Production approval remains blocked. [FE-10](adr/0010-reader-invalidation.md) is implemented.

| ID    | Acceptance                                                  |
| ----- | ----------------------------------------------------------- |
| FE-01 | Record SSR ownership and enforce web imports                |
| FE-02 | Start serves homepage HTML before JavaScript                |
| FE-03 | Typed feeds, detail and HTTP 404                            |
| FE-04 | Query prefetch, hydration and isolated request caches       |
| FE-05 | Tailwind, shadcn/ui and Storybook for accessible primitives |
| FE-06 | Responsive shell with keyboard navigation                   |
| FE-07 | Full story timeline, sources and corrections                |
| FE-08 | Canonical metadata, sitemap and robots                      |
| FE-09 | Browser journeys and accessibility regression gate          |
| FE-10 | Performance budgets and cache invalidation on withdrawal    |

Sequence FE-01 through FE-04 before H5, FE-05 and FE-06 after H5, FE-07 through FE-09 alongside H6, FE-10 before release.

## [H5 persistence](adr/0005-reader-storage.md)

- [x] H5a — Reentrant migrations, immutable revisions and version checks
- [x] H5b — Disabled-by-default registry, rights checks and synthetic seed
- [x] H5c — Database reads through Nest, restart and revocation regression tests

## [FE-05 design system](FE-05.md)

- [x] FE-05a — Tailwind 4 tokens and production CSS
- [x] FE-05b — shadcn/ui primitives and all evidence states
- [x] FE-05c — Storybook catalogue, accessibility tooling and CI

## [FE-06 responsive application shell](FE-06.md)

- [x] FE-06a — Shared landmarks, skip link and typed navigation
- [x] FE-06b — Compact feed, responsive layout and story reading view
- [x] FE-06c — Browser regression checks across mobile and desktop

## [FE-07 story experience](FE-07.md)

- [x] FE-07a — Validated timeline and correction API with evidence and rights checks
- [x] FE-07b — Cited brief, evidence roles, chronological history and feed notices
- [x] FE-07c — Browser, SSR and database regression gates

## [FE-08 SEO infrastructure](FE-08.md)

- [x] FE-08a — Canonical URLs, page titles, descriptions and social previews
- [x] FE-08b — Safe structured data for public stories and feeds
- [x] FE-08c — Robots, permission-aware sitemap and SSR regression gates

## [FE-09 reader regression gates](FE-09.md)

- [x] FE-09a — Reader journeys, history, recovery and server-rendered navigation
- [x] FE-09b — Automated WCAG A/AA scans and keyboard checks
- [x] FE-09c — Chromium, Firefox and WebKit CI with diagnostics

## [H7 editorial workflow](H7.md)

- [x] H7a — Verified editor identity and role boundary
- [x] H7b — Transactional approval, corrections, withdrawals and append-only audit
- [x] H7c — Authenticated HTTP queue, concurrency and disclosure checks
- [x] H7d — Editorial console and browser journey

Before launch, integrate interactive sign-in with the selected issuer, and validate key rotation and audit retention.

## H8 ingestion

- [x] H8a Validate and canonicalise permitted metadata.
- [x] H8b Lease and poll approved sources with bounded retry.
- [x] H8c Deduplicate observations and dispatch durable review work.
- [x] H8d Exercise the editorial boundary and recovery in CI.

[H8 operations and decisions](adr/0006-ingestion.md). Before live ingestion, validate individual publisher terms and formats, provision isolated egress, schedule both commands and alert on dead letters and queue age. RC-09 covers manual cross-source consolidation. Track changed-headline reconciliation separately.

## H9 Community

- [x] H9a Verified identities and owner-only submissions.
- [x] H9b Concurrent votes and author-controlled discussion.
- [x] H9c Private reporting and audited moderation.
- [x] H9d Reader and moderator journeys and CI.

[Community operations and verification](adr/0007-community.md). Remaining work before community launch

- [x] Connect interactive sign-in, key rotation, account deletion, blocking and muting.
- [ ] Exercise the registered identity provider and key rollover in staging.
- [x] Add staff triage of unmatched suggestions, submission decisions and owner notifications.
- [x] Add account warnings, timed restrictions and appeals.
- [ ] Confirm retention and staffed safety escalation.
- [x] Add distributed account limits, coordinated voting detection, discussion ranking and ranking event delivery.

## H10 AI

- [x] H10a Versioned proposal contracts and offline adapter.
- [x] H10b Evidence, provenance and risk evaluation.
- [x] H10c Permission-bound runs and private editorial review.
- [x] H10d Adversarial regression and holdout gates in CI.

[H10 implementation](adr/0008-ai-proposals.md) and [evaluation guide](../evaluations/README.md). Production AI gates remain open.

- [ ] Secure rights-cleared, editor-adjudicated holdout data and audit temporal separation. Include at least 200 clustering pairs and audited claims across locales.
- [ ] Select a model and provider, agree data handling and spend limits, and evaluate against the offline baseline in shadow mode.
- [ ] Calibrate clustering, entity resolution and risk classification, including non-English cases. Measure semantic support and editor disagreement.
- [ ] Establish retention, reviewer oversight and explicit release approval before widening any automation.

## H11 Release

- [x] H11a Dependency, secret and container scanning.
- [x] H11b Readiness, redacted request logs and operational metrics.
- [x] H11c Reproducible 2× load checks.
- [x] H11d Isolated backup and restore drill.
- [x] H11e Release evidence, rollout, incident and rollback procedures.

[Release operations](runbooks/RELEASE.md) • Launch blockers

- [x] Remediate high and critical database image findings (DB-01 through DB-03).
- [ ] Review upstream PostgreSQL and pgvector advisories before promotion.
- [ ] Provision staging and production isolation, restricted secrets, alert routing, backup monitoring and protected promotion approvals.
- [ ] Repeat load, web vitals, accessibility, paging, rollback and recovery checks in representative staging. Record the actual recovery window.
- [ ] Complete remaining P0 acceptance scenarios, independent AI evaluation and rights, retention, editorial, moderation and operations sign-off. Record scoped P1 deferrals.

## FE-10 • Reader cache invalidation

- [x] FE-10a Commit-aware reader versions and HTTP cache policy.
- [x] FE-10b Reconcile browser queries, route data and document metadata.
- [x] FE-10c Verify independent clients, navigation, recovery and performance budgets.

- [ ] Before rollout, verify X-Reader-Version forwarding, the dynamic cache bypass and withdrawal latency through the staging edge. Measure version endpoint traffic at representative concurrency.

## Release remediation • PostgreSQL

- [x] DB-01 Replace vulnerable database runtime packages and verify privilege drop.
- [x] DB-02 Build pgvector, exercise extension compatibility and isolate the old data volume.
- [x] DB-03 Use the scanned image in CI, load and restore drills. Verify both architectures.
- [x] DB-04 Document migration, rollback, scan evidence and unresolved release dependencies.

## Release remediation • Application images

- [x] RC-01 Bind evidence to a deterministic web, API and worker manifest for one commit and platform. Reject incomplete or mutable references.
- [x] RC-02 Verify registry manifests and scan each candidate image. Reject incomplete or stale reports.
- [x] RC-03 Automate public scans and retain review evidence. Rehearse failure paths.

- [x] RC-04 Implement application image builds, GHCR publication, provenance verification, candidate scanning and disposable staging promotion and rollback by digest.

### RC-04 • Candidate delivery

- [x] RC-04a Build separate non-root web, API and worker images using frozen production dependencies. Local ARM64 scans returned no high or critical findings.
- [x] RC-04b Exercise production entrypoints with disposable synthetic data.
- [x] RC-04c Publish by platform, attest, verify, scan and exercise registry digests. [Run 51454693899](https://github.com/fabianmagrini/footballfan-platform/actions/runs/51454693899) passed on both architectures.
- [x] RC-04d Automate staging promotion and rollback to a compatible previous lock on both native runners. See [workflow results](https://github.com/fabianmagrini/footballfan-platform/actions/workflows/candidates.yml).
- [ ] Before promotion, independently review the exact release commit and both platform artifacts, confirm fresh scans and rehearsal evidence and verify traffic switching in the target hosting environment.

### RC-05 • Hosting and recovery

- [x] RC-05a Define an isolated target and validate the infrastructure configuration. AWS Sydney is provisional, tested with mocks only.
- [x] RC-05b Configure private Fargate slots and HTTPS routing with mocked plan tests.
- [ ] Deploy verified images into an inactive staging slot and check readiness.
- [x] RC-05c Add DNS-only switch guards, preview probes and automated rollback tests.
- [ ] Switch traffic and reverse it after a failed edge check.
- [x] RC-05d Prepare guarded RDS point-in-time restore and recovery timing checks. The local 21-table restore passed.
- [ ] Restore a managed database to a new isolated instance and measure data loss and elapsed recovery.

## Release remediation • Remaining increments

### RC-06 • Security hardening

- [x] RC-06a Schedule dependency updates with explicit coverage checks.
- [x] RC-06b Monitor upstream PostgreSQL and pgvector advisories and fail closed on unavailable data.
- [x] RC-06c Pin workflow dependencies and enforce least privilege.
- [x] RC-06d Generate and verify software bills of materials (SBOMs) for immutable application images.

- [ ] Verify the first hosted [RC-06 run](runbooks/SECURITY.md), confirm Dependabot settings and alert recipients, and archive both signed platform sets before promotion.

### RC-07 • Observability

- [x] RC-07a Correlate structured service logs and redact untrusted values.
- [x] RC-07b Export bounded request, worker and operational metrics.
- [x] RC-07c Link web SSR, API and job spans through OpenTelemetry.
- [x] RC-07d Supply Grafana dashboards and verify 16 queries, eight rules and four local notifications in the [observability drill](runbooks/OBSERVABILITY.md).
- [ ] Before launch verify hosted retention, access controls, sampling, escalation and live acknowledgements.

### RC-08 • Performance

- [x] RC-08a Measure cold feed and story Web Vitals under desktop and mobile profiles.
- [x] RC-08b Exercise a mixed public catalogue under concurrent delivery.
- [x] RC-08c Enforce [regression budgets](runbooks/PERFORMANCE.md) and retain CI evidence.
- [ ] Compare representative devices, network profiles and sustained traffic in isolated staging before launch.

### RC-09 • Acceptance

- [x] RC-09a Exercise role boundaries, moderation and publication in three isolated browser projects.
- [x] RC-09b Verify keyboard access, focus, reflow and automated accessibility across private states.
- [x] RC-09c Exercise provenance, disputes, merging and continuity of public discussion.
- [x] RC-09d Map launch scenarios to reproducible checks and explicit remaining gates.

[Acceptance matrix and test instructions](runbooks/ACCEPTANCE.md) · [Merge decision](adr/0017-acceptance.md)

- [ ] Verify migrations 007–012 and restricted database roles in isolated staging. Check old URLs and permissions after withdrawal and restore.
- [ ] Record assistive technology sign-off with actual devices, screen readers, keyboard navigation and zoom. Review inconclusive axe results manually.
- [ ] Obtain product acceptance for Following and search, including the current catalogue and account scope. FIP-07 calibration remains with RC-10. Keep automated merging disabled.

### RC-10 • AI governance

- [x] RC-10a Harden the evidence policy and expand adversarial regressions.
- [x] RC-10b Reconcile independent private labels and measure evidence quality.
- [x] RC-10c Require candidate-bound AI evidence during release verification.
- [ ] Obtain rights-cleared, independently adjudicated holdout evidence and run the real assessment.

### RC-11 • Operational readiness

- [x] RC-11a Rehearse safety, editorial, AI and source incidents in isolation.
- [x] RC-11b Validate retention schedules and reconcile enabled source permissions.
- [x] RC-11c Verify staffing, rehearsal records and owner approvals against each release candidate.
- [x] RC-11d Test the [release command](runbooks/OPERATIONS.md) against missing, altered and mismatched operational evidence.
- [ ] Conduct staffed staging exercises and obtain authentic owner sign-offs before release.

### RC-12 • Release automation

- [x] RC-12a Assemble private release evidence and verify its contents.
- [x] RC-12b Verify signed promotion and rollback rehearsals.
- [x] RC-12c Bind protected approvals to a specific release plan.
- [x] RC-12d Exercise end-to-end promotion and rollback gates without deploying.
- [x] Configure the protected environment for sole owner review.
- [ ] Verify actual production evidence and approvals before any live transition.

## RC-13 through FE-11

- [x] RC-13 Protect main with mandatory up-to-date Actions checks (verify and staging-plan), PRs, conversation resolution and admin enforcement. Sole owner approval on release-approval, main only, no admin bypass.
- [x] RC-14 Integrate Dependabot #1–4, #6–8 and #10–12 together. Regenerate the shared lock with pnpm 10.12.1. Verify frozen installation, audit, security tests and all workspace checks.
- [x] RC-15 Verify signed AMD64 and ARM64 artifacts and rollback rehearsals in [run 51722837143](https://github.com/fabianmagrini/footballfan-platform/actions/runs/51722837143).
- [x] Repeat candidate builds after merging [PR 13](https://github.com/fabianmagrini/footballfan-platform/pull/13). Verify image, inventory and rehearsal attestations for both platforms at [1fd9018](https://github.com/fabianmagrini/footballfan-platform/actions/runs/51724558780). Repeat after the community and discovery branch lands.
- [ ] Record [manual owner dry review](https://github.com/fabianmagrini/footballfan-platform/actions/runs/51723902819).

- [x] H9-01 Interactive sign-in, key rotation and account closure
- [x] H9-02 Boundaries, account notices and appeals
- [x] H9-03 Staff triage and owner notifications
- [x] H9-04 Distributed account limits and discussion ranking
- [x] FE-11a Published search and private follows
- [x] FE-11b Following and Search reader journeys

## Infrastructure portability

- [x] INF-01 Define the staging contract
- [x] INF-02 Separate provider traffic checks
- [x] INF-03 Stage a Cloudflare cache policy
- [x] INF-04 Model Sydney staging
- [x] INF-05 Separate continuous ranking from scheduled jobs
- [x] INF-06 Qualify managed PostgreSQL
- [x] INF-07 Verify immutable registry copies and staging switches
- [x] INF-08 Model expenditure and alert thresholds
- [x] INF-09 Rehearse local staging and rollback

- [ ] INF-09 hosted qualification requires an approved staging project, private networking, operator identity, billing and delivery checks, live pgvector and PITR qualification, actual traffic rehearsal and owner sign-off. See [portable staging](runbooks/PORTABILITY.md).

## Operating profiles

- [x] OP-01 Separate operating capacity from deployment environment
- [x] OP-02 Validate inherited profile contracts
- [x] OP-03 Forecast and compare AUD costs
- [x] OP-04 Personal GCP capacity
- [x] OP-05 Scheduled processing
- [x] OP-06 Resource protection
- [x] OP-07 Membership admission
- [x] OP-08 Logging, trace sampling and spend alerts
- [x] OP-09 Temporary beta staging
- [x] OP-10 Production capacity rehearsal
- [x] OP-11 Upgrade and downgrade plans
- [x] OP-12 CI and agent controls
- [x] OP-13 Offline qualification

- [ ] [Operating profiles](runbooks/PROFILES.md) hosted qualification is on hold. Verify final AUD SKU prices, free allowance availability and omitted networking costs, obtain owner approval for spend and infrastructure, then verify restricted identities, retention, alerts, expiry handling, capacity and recovery. Offline completion does not grant deployment approval.

## Pre-provisioning readiness

- [x] PRE-01 Reconcile Sydney rates and free allowances against published pricing. [Worksheet and assumptions](runbooks/COSTS.md).
- [x] PRE-02 Reduce Personal job starts to 5,840 per 730 hours. Verify [nominal review windows and durable overflow](adr/0024-personal-processing.md) offline.
- [x] PRE-03 Select Auth0 and integrate verified identity and role mapping. [Offline qualification and rollout](runbooks/IDENTITY.md).
  - [x] PRE-03a Select provider, validate configuration and test claim mapping.
  - [x] PRE-03b Integrate verified API principals and revocable browser sessions.
  - [x] PRE-03c Connect reader, Following and editorial sign-in through the same-origin proxy.
  - [x] PRE-03d Rehearse sign-in and denial paths offline and document rollout.
- [x] PRE-04 Authenticated private access for invited friends. [Offline verification and operator drills](runbooks/PRIVATE-ACCESS.md).
  - [x] PRE-04a Issue read-only sessions and enforce live membership.
  - [x] PRE-04b Protect hosted pages and API traffic before dispatch.
  - [x] PRE-04c Add private login, logout and expiry handling.
  - [x] PRE-04d Verify production server boundaries locally and document operator drills.
- [x] PRE-05 GCP project bootstrap and protected Terraform state management. [Offline preparation and recovery](runbooks/GCP-BOOTSTRAP.md).
  - [x] PRE-05a Define isolated staging and state projects, billing and API boundaries.
  - [x] PRE-05b Protect separate bootstrap and hosting state stores.
  - [x] PRE-05c Bind backend configuration to reviewed profile and project identities.
  - [x] PRE-05d Rehearse state recovery offline and enforce mock-only CI checks.
- [x] PRE-06 GitHub Actions workload identity federation with restricted claims. [Offline verification and suspension](runbooks/GITHUB-FEDERATION.md).
  - [x] PRE-06a Restrict immutable GitHub identity, workflow, ref and environment claims.
  - [x] PRE-06b Isolate the provider and bind only a keyless staging probe.
  - [x] PRE-06c Gate a manual, short-lived authentication check and test permission drift.
  - [x] PRE-06d Document activation, denial and emergency suspension. Verify offline controls.
- [x] PRE-07 Implement least-privilege IAM and secret rotation policies. [Runbook](runbooks/RUNTIME-IAM.md).
- [x] PRE-08 Complete private PostgreSQL networking, verified TLS and connection limits. [Runbook](runbooks/PRIVATE-SQL.md).
- [x] PRE-09 Define DNS and TLS configuration, validation and rollback. [Runbook](runbooks/STAGING-HTTPS.md).
- [x] PRE-10 Integrate transactional email with delivery tests and suppression handling. [Runbook](runbooks/TRANSACTIONAL-MAIL.md).
- [x] PRE-11 Complete the initial source rights register before ingestion. [Runbook](runbooks/SOURCE-RIGHTS.md).
- [x] PRE-12 Implement spending safeguards and rehearse emergency shutdown. [Runbook](runbooks/SPENDING.md).
- [x] PRE-13 Run deployment preflight qualification and record outstanding approvals. [Runbook](runbooks/PREFLIGHT.md).

- [ ] Obtain publisher evidence and independent approval before adding any live source grant. Initial external permissions are empty.
- [ ] After separate approval, qualify GitHub environment protections, actual OIDC claims, restricted Google token exchange, negative cases, audit records and emergency suspension. Keep the probe disabled until then.
- [ ] Perform hosted IAM denial and rotation, private SQL TLS and failover, DNS recovery, controlled mailbox delivery and spending alert drills. PRE-13 remains a deployment hold until approvals and release evidence are verified.
- [ ] Before GCP bootstrap, approve the parent, two-project quota, billing, KMS and all-service audit costs. Qualify real backend migration, writer isolation, lock contention and generation recovery under separate authorization.
- [ ] Before private cutover, qualify the invited HTTPS journey and protected release probes with a short-lived reader session. Confirm direct API isolation and emergency withdrawal.
- [ ] Qualify the real Auth0 tenant after approval. Verify actual claims, MFA, key rotation, private origin and session cookies. Review pricing and data residency. Mobile clients require separate approval and client binding.
- [ ] Verify Personal hosted queue latency and full costs before activation. The model exceeds A$30 in a 31-day month or with exhausted allowances.
- [ ] Review Beta pricing variance of A$5.62 over the original OP ceiling. Keep the ceiling and activation hold pending owner review.

These items do not authorize provisioning, public access, feed activation or spending.

## Authentication evaluation

Track offline qualification in the [evaluation runbook](runbooks/IDENTITY-EVALUATION.md).

- [x] AUTH-01 Compare Auth0, Firebase Authentication and Identity Platform for Personal.
- [x] AUTH-02 Separate verification from role, admission and session policy.
- [x] AUTH-03 Prototype Google sign-in and project-specific token exchange offline.
- [x] AUTH-04 Test authorization, MFA and session parity and record gaps.
- [x] AUTH-05 Record the provider decision and migration gates.

- [ ] Before enabling managed sign-in, confirm costs, residency, MFA and recovery and complete the hosted checks in [ADR 0030](adr/0030-identity-selection.md).

## Authentication second review

[Evaluation and verification](runbooks/AUTH-REVIEW.md). Completion covers local work only.

- [x] AUTH-06 Compare provider costs across operating profiles.
- [x] AUTH-07 Enforce application-owned privileged grants.
- [x] AUTH-08 Prototype Better Auth.
- [x] AUTH-09 Prototype WorkOS AuthKit.
- [x] AUTH-10 Prototype Clerk.
- [x] AUTH-11 Run shared provider conformance tests.
- [x] AUTH-12 Exercise social sign-in, privileged MFA and recovery.
- [x] AUTH-13 Assess Android and iOS compatibility.
- [x] AUTH-14 Evaluate privacy, residency, portability and deletion.
- [x] AUTH-15 Evaluate maintenance and operational response.
- [x] AUTH-16 Benchmark authentication latency and resources.
- [x] AUTH-17 Select a provider and record migration criteria.
- [x] AUTH-18 Integrate the selected provider and retire superseded paths.

- [ ] Before activation verify actual Auth0 MFA method timestamps, recovery and social connections, tenant residency, deletion and export. Qualify migration 018 and read-only grants in staging under [ADR 0031](adr/0031-identity-reassessment.md).
- [ ] Verify native callbacks, client isolation and recovery on Android and iOS before admitting mobile clients.

## Documentation consolidation

- [x] DOC-01 [Documentation home](README.md)
- [x] DOC-02 [Current status and evidence levels](STATUS.md)
- [x] DOC-03 [Architecture and data flows](ARCHITECTURE.md)
- [x] DOC-04 [Threat model](THREAT_MODEL.md)
- [x] DOC-05 [Technology stack and alternatives](architecture/TECHNOLOGY-STACK.md)
- [x] DOC-06 [Authentication architecture](architecture/AUTHENTICATION.md)
- [x] DOC-07 [Personal GCP deployment sequence](deployment/PERSONAL-GCP.md)
- [x] DOC-08 [Account ownership and recovery](operations/ACCOUNT-OWNERSHIP.md)
- [x] DOC-09 [Consolidated cost scenarios](runbooks/COSTS.md#combined-operating-forecast)
- [x] DOC-10 [Developer onboarding](development/GETTING-STARTED.md)
- [x] DOC-11 [Agent workflow and PR template](../AGENTS.md)
- [x] DOC-12 [Database catalogue and ERD](architecture/DATABASE.md)
- [x] DOC-13 [API and schema reference](architecture/API.md)
- [x] DOC-14 [Domain glossary](product/GLOSSARY.md)
- [x] DOC-15 [Story lifecycle](product/STORY-LIFECYCLE.md)
- [x] DOC-16 [Testing strategy](development/TESTING.md)
- [x] DOC-17 [Environment catalogue](development/CONFIGURATION.md)
- [x] DOC-18 [ADR catalogue](adr/README.md)
- [x] DOC-19 [Specification traceability](product/TRACEABILITY.md)
- [x] DOC-20 [Troubleshooting](development/TROUBLESHOOTING.md)
- [x] DOC-21 [Release history](../CHANGELOG.md)
- [x] DOC-22 [Privacy and data lifecycle](operations/DATA-LIFECYCLE.md)
- [x] DOC-23 [Native client integration](architecture/NATIVE.md)
- [x] DOC-24 [Documentation verification and CI](development/DOCUMENTATION.md)

## Better Auth implementation

See the [plan](BETTER-AUTH-PLAN.md) and [increment evidence](runbooks/BETTER-AUTH.md). Completion here covers offline implementation only.

- [x] AUTH-19 Record Better Auth design and migration inventory
- [x] AUTH-20 Prove social sign-in and TOTP
- [x] AUTH-21 Qualify isolated PostgreSQL adapter
- [x] AUTH-22 Persist identity mappings and grants
- [x] AUTH-23 Gate account creation on invitations
- [x] AUTH-24 Resolve application roles and first owner
- [x] AUTH-25 Integrate Better Auth runtime
- [x] AUTH-26 Protect factor enrollment and recovery
- [x] AUTH-27 Bind application sessions to parent
- [x] AUTH-28 Constrain identity proxy and callbacks
- [x] AUTH-29 Integrate browser authentication
- [x] AUTH-30 Update hosted identity configuration
- [x] AUTH-31 Rehearse operations and costs
- [x] AUTH-32 Verify authentication journeys
- [x] AUTH-33 Rehearse identity transition
- [x] AUTH-34 Switch runtime and retire Auth0
- [x] AUTH-35 Refresh documentation and release readiness
- [ ] AUTH-36 Hosted qualification and activation

## Local development

See [local setup and verification](runbooks/LOCAL_DEVELOPMENT.md).

- [x] LOCAL-01 Restore pnpm dev and automatic API restart
- [x] LOCAL-02 Persistent isolated local PostgreSQL
- [x] LOCAL-03 Rich fictional stories and review queue
- [x] LOCAL-04 Five local role identities
- [x] LOCAL-05 Offline Better Auth invitation, sign-in, MFA and logout
