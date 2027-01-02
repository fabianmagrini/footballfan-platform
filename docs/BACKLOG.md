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
- [ ] Verify Personal hosted queue latency and full costs before activation. Reprice scheduled work against the revised A$50 Google allocation.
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
- [x] LOCAL-06 Detect stale demo builds before serving traffic. Rebuild during a running session and verify the server reloads matching assets or gives a restart instruction. Exercise the interactive reader after restart.
- [x] LOCAL-07 Investigate the local WebKit reader 401 after a successful demo login. Reproduce and trace session establishment, test supported browser journeys and retain origin and cookie protections. Track hosted Safari separately.

## Fan experience and design review

[Compare the four interactive concepts](product/footballfan-concepts.html) locally in a browser. Selected direction D combines A’s editorial lead, C’s evidence and B’s team preferences. See the [implementation log](product/FAN-EXPERIENCE.md). The concepts use fictional stories and temporary preferences. They do not implement these backlog items.

### Access and feedback

- [x] **UX-01 · High** Distinguish read-only access, expired sessions, outages and uncertain writes. Preserve drafts and verify retry cannot duplicate a contribution.
- [x] **UX-02 · High** Show the remaining staff enrolment window using the server expiry. Test background tabs and accessible expiry warnings without per-second announcements.
- [x] **UX-03 · High** Distinguish expired setup from incorrect, reused or rate-limited codes when safe. Give a useful next action without exposing secrets.
- [x] **UX-04 · High** Offer an explicit restart after setup expiry. Invalidate superseded setup material and verify fresh enrolment and replay denial.
- [x] **UX-05 · Medium** Show navigation and tools by verified capability. Test all five roles, including direct access denials for non-moderators.
- [x] **UX-06 · Medium** Simplify participation for eligible signed-in fans. Preserve scoped proofs, fresh staff verification and return to the intended action.
- [x] **UX-07 · Medium** Provide a discoverable editorial workspace entry for authorised users and a route back to the reader.

### Reading and discovery

- [x] **UX-08 · High** Repair mobile wrapping, metadata alignment and singular counts. Check Search, small targets and long labels at 320, 360, 390 and 430px.
- [x] **UX-09 · High** Align Search and Following for covered participants. Verify both cup finalists receive the change, including mute precedence and Major only. Keep incidental mentions distinct.
- [x] **UX-10 · High** Distinguish clubs, national teams, competitions, people and topics. Verify aliases, mixed coverage and interests outside the current feed.
- [x] **UX-11 · High** Refine typography, spacing, colours and accessible evidence labels in the design system. Document responsive states and rights-safe team identifiers in Storybook.
- [x] **UX-12 · High** Introduce a clear editorial lead, sourced context and compact supporting stories. Demonstrate meaningful Top, Latest and Discussed ordering with varied data.
- [x] **UX-13 · High** Compare mobile navigation options. Preserve focus, selected view and scroll position when returning from a story.
- [x] **UX-14 · High** Put followed news ahead of settings. Support contextual follows, visible save scope and deliberate reconciliation of browser and account preferences.
- [x] **UX-15 · High** Lead with what changed, why it matters and what remains uncertain. Check source independence, corrections, AI disclosure, accessible citations and time zones.
- [x] **UX-16 · Medium** Improve team search and empty states. Test typo suggestions, editable queries and recovery from zero results without silently changing intent.

### Community, staff and qualification

- [x] **UX-17 · High** Link comment counts to discussions, preserve reply context and expose voting and reporting alongside content. Verify locked, hidden and restored states.
- [x] **UX-18 · Medium** Group settings and destructive controls under Account. Distinguish participation sign-out, site exit, session revocation and account closure.
- [x] **UX-19 · Medium** Separate moderation of content from member restrictions. Compare reported and current text, require an explicit decision and preserve reversal history.
- [x] **UX-20 · Medium** Separate pending and live queues, show decision-specific fields and preview public changes. Verify withdrawal consequences and searchable audit history.
- [x] **UX-21 · High** Show material developments since the last visit. Handle first visits, read state, corrections and withdrawals without leaking removed content.

### Deferred until after launch

These items are low priority and do not block launch. Existing automated accessibility, layout and interaction checks remain in CI.

- [ ] **UX-22 · Low** After launch, test physical iOS and Android devices with screen readers, keyboard navigation, enlarged text and slow connections. Record device, browser and remaining gaps.
- [ ] **UX-23 · Low** After launch, run the five-minute usability test with an independent football fan. Record confidence comprehension, missed team updates, wrong turns and task completion.

## Personal GCP rollout

Follow the [Personal deployment handbook](deployment/PERSONAL-GCP.md). Record completed checks here and keep account details and evidence in the restricted operator vault. Planning does not authorize cloud changes. AUTH-36 and the release hold remain in effect.

- [x] GCP-01 Google administration account and recovery — owner confirmed all five checkpoints. Follow the [account walkthrough](operations/ACCOUNT-OWNERSHIP.md#footballfan-google-administration).
  - [x] GCP-01a Google Cloud Identity already set up by the FootballFan account owner (self-reported).
  - [x] GCP-01b Owner confirmed dedicated administrator sign-in, the FootballFan organisation and Directory → Users access.
  - [x] GCP-01c Owner confirmed independent mailbox access, recovery settings and administrator recovery policy review.
  - [x] GCP-01d Owner confirmed 2-Step Verification, a registered key, independent backup access and review of devices and sign-in methods.
  - [x] GCP-01e Owner confirmed independent backup sign-in, admin access, test sign-out, secure storage and private recording.
- [x] GCP-02 Billing and spending controls — planning complete. Live delivery pending GCP-05. Follow the [billing walkthrough](runbooks/SPENDING.md#gcp-02-billing-and-spending-controls).
  - [x] GCP-02a Owner reported no Cloud Billing accounts visible to the FootballFan administrator.
  - [x] GCP-02b Owner confirmed personal funding and Australia. Plan a dedicated self-serve account with an Individual payments profile and AUD billing.
  - [x] GCP-02c Owner confirmed billing readiness using the [billing setup walkthrough](runbooks/SPENDING.md#gcp-02c--verify-billing-readiness).
    - [x] GCP-02c.1 Owner saw only Create account in the billing list.
    - [x] GCP-02c.2 Owner confirmed the US$300 trial form appeared.
    - [x] GCP-02c.3 Owner confirmed Australia, Individual and AUD.
    - [x] GCP-02c.4 Owner reported account creation and no outstanding payment warnings.
    - [x] GCP-02c.5 Owner verified trial status, permissions and project association.
      - [x] GCP-02c.5a Owner confirmed active trial, expected account name, credit and duration, no payment warnings and My First Project visible.
      - [x] GCP-02c.5b Owner confirmed Billing Account Administrator access, no unexpected principals and only My First Project linked under footballfan.com.au.
  - [x] GCP-02d Agree [Personal spending controls](runbooks/SPENDING.md#gcp-02d--agree-spending-controls).
    - [x] GCP-02d.1 Reproduce the offline cost baseline and identify exclusions. No live spending approved.
    - [x] GCP-02d.2 Owner selected A$50 per month before promotional credits. Planning only.
    - [x] GCP-02d.3 Owner chose one calendar-month alert budget (amount revised to A$40 at GCP-04g.2) across the billing account, including My First Project while linked, excluding promotional credits.
    - [x] GCP-02d.4 A$25/40/50 actual and A$50 forecast checkpoints retained for combined reviews. Live verification pending GCP-05.
    - [x] GCP-02d.5 Owner confirmed manual escalation and restart, trial details, both reminders and controlled shutdown unless paid billing is explicitly approved.
  - [x] GCP-02e [Plan billing notifications](runbooks/SPENDING.md#gcp-02e--plan-billing-notifications). Keep workloads on hold until delivery is verified.
    - [x] GCP-02e.1 Owner confirmed administrator access, expected billing principals and forwarding to a monitored mailbox. Budget delivery remains unverified.
    - [x] GCP-02e.2 Owner selected forwarded role email plus direct Monitoring delivery to an independent secondary mailbox.
    - [x] GCP-02e.3 Sole operator confirmed independent access, both delivery checks, private evidence and workload hold until verified at GCP-05.
- [x] GCP-03 [Local tools and authentication](runbooks/GCP-BOOTSTRAP.md#gcp-03-local-tools-and-authentication) — read-only checks complete.
  - [x] GCP-03a Inventory Apple silicon Mac, Homebrew and Terraform 1.17.2. No gcloud on the inspected PATH.
  - [x] GCP-03b Verified Homebrew Google Cloud SDK 596.0.2 on PATH.
  - [x] GCP-03c Owner confirmed the Terminal matches the local review. Only the empty default configuration, no impersonation, relevant overrides or standard ADC file.
  - [x] GCP-03d Verified the intended Cloud Identity account in a dedicated CLI configuration.
    - [x] GCP-03d.1 Owner confirmed empty configurations. CLI verified default active and footballfan inactive.
    - [x] GCP-03d.2 Owner confirmed successful CLI sign-in with project unset.
    - [x] GCP-03d.3 Owner confirmed the exact administrator privately. Local checks passed for credential selection, project isolation and absent standard ADC file.
  - [x] GCP-03e Verified local user Application Default Credentials independently, without service account keys.
    - [x] GCP-03e.1 Checked local ADC path, environment, provider settings and CLI project defaults. No conflicts detected in the inspected shell.
    - [x] GCP-03e.2 Owner chose standard user-wide ADC under the existing macOS account.
    - [x] GCP-03e.3 Owner saved local ADC without warnings. No quota project assigned.
    - [x] GCP-03e.4 Token acquisition and independent identity comparison passed. CLI settings preserved. Review any API-specific quota requirement before use.
  - [x] GCP-03f Read-only access verification. No provisioning.
    - [x] GCP-03f.1 Verified one visible active organisation matching footballfan.com.au.
    - [x] GCP-03f.2 Verified one visible open billing account.
    - [x] GCP-03f.3 Verified only My First Project visible, active under the expected organisation with billing enabled. Link matched the sole visible open account after cooldown.
    - [x] GCP-03f.4 Verified project creation at the organisation root and billing association on the linked account. Project-side checks await target projects.
    - [x] GCP-03f.5 ADC successfully read the same organisation as the CLI. Terraform execution and provider-wide permissions remain untested.
    - [x] GCP-03f.6 Handed off two-project quota, policy and remaining permission checks to GCP-04. No provisioning authorised.
- [ ] GCP-04 [Terraform and cost review](runbooks/GCP-BOOTSTRAP.md#gcp-04-terraform-and-cost-review) — in progress. No provisioning authorised.
  - [x] GCP-04a Reviewed both Terraform roots and bootstrap sequencing. Offline validation and 43 mocked tests passed. Personal budget sequencing moved to bootstrap at GCP-04g.5.
  - [x] GCP-04b Confirmed hierarchy and naming conventions. Availability remains unverified.
    - [x] GCP-04b.1 Owner selected the footballfan.com.au organisation root for both Personal projects. No folder or change to My First Project.
    - [x] GCP-04b.2 Owner selected existing project ID templates with one shared eight-character random hexadecimal suffix. Generated once outside Git.
    - [x] GCP-04b.3 Owner retained both buckets, separate encryption keys and writer identities. Offline names and prefixes verified.
  - [x] GCP-04c Reviewed two-project capacity and effective organisation policies at the chosen parent.
    - [x] GCP-04c.1 Reconfirmed active organisation root and two required new projects. Seven configured policies visible.
    - [x] GCP-04c.2 Console showed no allocation row. Service Usage returned a 50-project limit. Root inventory including pending deletion found one active project and no folders. Estimated headroom 49. Recheck before creation.
    - [x] GCP-04c.3 Reviewed four effective root constraints. No conflict identified with the current Personal topology. Verify actual project settings at GCP-05.
    - [x] GCP-04c.4 Reviewed six effective constraints. Organisation and contact domain matched. Retain keyless identities and uniform bucket access.
    - [x] GCP-04c.5 No root policy blocker found for the current design. Review actual IAM principals and recheck capacity before creation.
  - [x] GCP-04d IAM design review complete. Hardening pending separate authorisation before provisioning.
    - [x] GCP-04d.1 Reviewed organisation bindings. Project Creator and Billing Account Creator are domain-wide.
    - [x] GCP-04d.2 Verified root project creation. Target-project grants remain unverified until GCP-05.
    - [x] GCP-04d.3 Verified billing association and budget permissions on the linked account.
    - [x] GCP-04d.4 Reviewed separate state writers. Operator impersonation is outstanding before state migration.
    - [x] GCP-04d.5 Reviewed conditional runtime IAM. Verify explicit rotation inputs or pre-existing identities before hosting.
    - [x] GCP-04d.6 Reviewed optional GitHub probe. Keep disabled pending separate verification.
    - [x] GCP-04d.7 Owner selected pre-provisioning hardening. Verify explicit administrator Project Creator and recovery before removing domain-wide creator grants. No access changes authorised.
  - [x] GCP-04e Reviewed API declarations and dependencies. Live prerequisites remain open.
    - [x] GCP-04e.1 Reviewed seed dependencies and quota context. Live prerequisites remain unverified.
    - [x] GCP-04e.2 Verified five state entries and reviewed KMS, bucket and identity dependencies.
    - [x] GCP-04e.3 Verified twelve hosting entries. Carry repository, secrets and pre-workload budget dependencies forward.
    - [x] GCP-04e.4 Reviewed conditional DNS and verified two additional federation entries with a mock plan.
    - [x] GCP-04e.5 Owner retained 17 baseline declarations. Defer GitHub federation and optional DNS. No services enabled.
  - [x] GCP-04f [Design handoff](runbooks/GCP-BOOTSTRAP.md#gcp-04f6-design-handoff) complete. Implementation and hosted proof remain open.
    - [x] GCP-04f.1 Verified regional placement and identified exceptions in offline Terraform plans and configuration.
    - [x] GCP-04f.2 Owner chose Sydney-first placement for supported data stores, backups, secret replicas and logs. Reconcile logging defaults before creation.
    - [x] GCP-04f.3 Owner retained one web/API slot, 0–2 instances per revision and concurrency 20. Omit scheduled jobs initially.
    - [x] GCP-04f.4 Owner selected Micro first, Small fallback. Validate pool sizing and recovery before acceptance. Reprice both at GCP-04h.
    - [x] GCP-04f.5 Selected private browser access and approved acceptance criteria.
      - [x] GCP-04f.5a Reviewed internal ingress, single-slot routing and outbound dependencies.
      - [x] GCP-04f.5b Owner chose browser-only Cloudflare Access with Better Auth and invitations.
      - [x] GCP-04f.5c Compared browser routes and selected a gateway candidate.
        - [x] GCP-04f.5c.1 Owner requested alternatives. Reviewed Tunnel, Worker federation, gateway and direct IAP. No VM selected.
        - [x] GCP-04f.5c.2 Owner selected Cloudflare Worker and separate IAM-protected Cloud Run gateway for qualification. Application ingress stays internal.
        - [x] GCP-04f.5c.3 Recorded design constraints. Outstanding qualification tracked under GCP-04h, GCP-08 and GCP-12.
          - [x] Reviewed provider contracts, existing routing and origin dependencies offline. No gateway deployed.
          - [x] Owner confirmed personal.footballfan.com.au, beta federation for Personal evaluation with Tunnel fallback and A$50 combined monthly target for Google Cloud and Cloudflare.
      - [x] GCP-04f.5d Owner approved first and returning journeys, six [acceptance scenarios](runbooks/GCP-BOOTSTRAP.md#gcp-04f5d-private-reader-acceptance), browser coverage and all three pre-invitation gates.
    - [x] GCP-04f.6 Assigned outstanding configuration, cost and qualification checks to rollout milestones.
  - [x] GCP-04g [Budget reconciliation](runbooks/SPENDING.md#gcp-04g-budget-reconciliation) — no live billing changes.
    - [x] GCP-04g.1 Traced the A$30 profile, projection, cost gates, project filters and alert rules. Reproduced the scheduled baseline.
    - [x] GCP-04g.2 Owner allocated A$40 to Google Cloud and A$10 to Cloudflare within the A$50 monthly target.
    - [x] GCP-04g.3 Owner confirmed Google actual A$15/30/40, forecast A$40 and weekly combined reviews.
    - [x] GCP-04g.4 Implemented A$40 Personal account-wide Google budget with recurring-credit allowlist, exact alerts and offline tests. Live verification pending GCP-05.
    - [x] GCP-04g.5 Personal bootstrap owns the budget and independent email channel. Hosting rejects duplicate billing and requires project-specific delivery confirmation. Live evidence pending GCP-05.
    - [x] GCP-04g.6 Tested combined Google and Cloudflare projections across both tiers, job modes, month lengths and allowance cases. See the [worksheet](runbooks/COSTS.md).
    - [x] GCP-04g.7 Documented [weekly combined reviews](runbooks/SPENDING.md#personal-spending-review), private notification evidence and owner escalation. Live receipts pending GCP-05.
  - [ ] GCP-04h Verify Workers beta eligibility and Access seats. Reprice Google Cloud and Cloudflare together against A$60 including state, connectivity and applicable taxes.
    - [x] GCP-04h.1 Workers plan decision. [Cloud Run binding reviewed](runbooks/GCP-BOOTSTRAP.md#gcp-04h1-workers-eligibility). Owner confirmed Workers Free active. Retain Free. Verify federation during separately authorised hosted testing before relying on it.
    - [x] GCP-04h.2 [Check Access seats, plan and limits](runbooks/GCP-BOOTSTRAP.md#gcp-04h2-access-plan-and-seats).
      - [x] GCP-04h.2a Owner saw Zero Trust onboarding and stopped. Plan and live seat capacity unverified.
      - [x] GCP-04h.2b Owner confirmed 10 planned Access seats. Verify seat counts after authorised onboarding.
      - [x] GCP-04h.2c Owner adopted Zero Trust Free at A$0 monthly for 10 planned seats. Retain A$10 Cloudflare contingency. Live checks deferred.
    - [ ] GCP-04h.3 [Refresh Sydney prices and outstanding Google costs](runbooks/GCP-BOOTSTRAP.md#gcp-04h3-google-pricing-review).
      - [x] GCP-04h.3a Owner confirmed Sydney single-zone PostgreSQL hourly rates of US$0.0142 for Micro and US$0.0473 for Small.
      - [x] GCP-04h.3b [Check storage and recovery costs](runbooks/COSTS.md#gcp-04h3b-sydney-storage-and-recovery).
        - [x] GCP-04h.3b.1 Owner confirmed Sydney SSD and used backup rates equivalent to US$0.2295 and US$0.108 per GiB-month respectively.
        - [x] GCP-04h.3b.2 Owner confirmed 10 GiB backup estimate with 20 GiB sensitivity, 14 retained backups and seven days of recovery logs.
        - [x] GCP-04h.3b.3 Owner approved four-hour restore estimate, 24-hour sensitivity and A$1 Micro or A$2 Small contingency per drill within Google allocation.
      - [x] GCP-04h.3c [Review Cloud Run, gateway, jobs and Scheduler allowances](runbooks/COSTS.md#gcp-04h3c-personal-runtime).
        - [x] GCP-04h.3c.1 Owner confirmed Sydney active CPU, active memory and request rates match the worksheet.
        - [x] GCP-04h.3c.2 Owner approved 20,000 requests and five billable hours per service monthly, including startup and shutdown, with a double-usage sensitivity.
        - [x] GCP-04h.3c.3 Verify job rates, minimum billing and Scheduler charges.
          - [x] GCP-04h.3c.3a Checked launch omissions, future schedule, task settings and published billing rules.
          - [x] GCP-04h.3c.3b Owner confirmed both Sydney Cloud Run Jobs on-demand rates.
          - [x] GCP-04h.3c.3c Owner approved gross monthly job and Scheduler scenarios of A$0 at launch, A$12.71 at 60 seconds and A$24.96 at 120 seconds.
        - [x] GCP-04h.3c.4 Owner approved available allowances for expected cost and exhausted allowances for affordability, excluding promotions. Actual billing-account usage unverified.
      - [x] GCP-04h.3d [Price connectivity, transfer, NAT and fallback paths](runbooks/COSTS.md#gcp-04h3d-personal-networking).
        - [x] GCP-04h.3d.1 Traced repository network paths and distinguished planned gateway from existing Terraform.
        - [x] GCP-04h.3d.2 Owner approved analysis of all three routes, starting with no NAT. No routing changes approved.
        - [x] GCP-04h.3d.3 [Classify launch dependencies](runbooks/GCP-BOOTSTRAP.md#gcp-04h3d3-outbound-dependencies).
          - [x] GCP-04h.3d.3a Traced browser, API, mail and telemetry paths offline. Hosted reachability unverified.
          - [x] GCP-04h.3d.3b Owner approved manual private invitations, Google-native or private monitoring and deferred email, ingestion and AI for launch costing. Carry DNS, OAuth and routing tests into hosted qualification.
        - [x] GCP-04h.3d.4 [Price Public NAT and alternative routes](runbooks/COSTS.md#gcp-04h3d4-public-nat).
          - [x] GCP-04h.3d.4a Verified published Public NAT assignment, external IPv4 and processing rates. Cloud Run assignment hours remain unknown.
          - [x] GCP-04h.3d.4b Owner approved one continuously used IPv4 address over 730 and 744 hours for Public NAT costing. No fixed source IP required initially.
          - [x] GCP-04h.3d.4c Owner approved A$9.08 baseline and A$12.79 stress case for Public NAT pricing. Actual usage unverified.
          - [x] GCP-04h.3d.4d Owner approved [A without NAT as baseline, B Public NAT as fallback and C subject to separate review](runbooks/COSTS.md#gcp-04h3d4d-outbound-route-comparison). Hosted verification remains open.
        - [x] GCP-04h.3d.5 [Estimate transfer and flow logs, then price Tunnel separately](runbooks/COSTS.md#gcp-04h3d5-transfer-and-fallback).
          - [x] GCP-04h.3d.5a Mapped internet response traffic separately from private paths and NAT processing.
          - [x] GCP-04h.3d.5b Owner confirmed Sydney Premium Tier to Australia at US$0.19/GiB. Actual Cloudflare billing destination pending.
          - [x] GCP-04h.3d.5c Owner approved [transfer assumptions](runbooks/COSTS.md#gcp-04h3d5-transfer-and-fallback) of A$0.57 baseline and A$2.86 stress including illustrative inter-zone traffic. Adopt A$3 for transfer at GCP-04h.3d.6.
          - [x] GCP-04h.3d.5d Owner retained [Flow Logs settings](runbooks/COSTS.md#gcp-04h3d5d-vpc-flow-logs) and approved A$1 monthly separately from transfer.
          - [x] GCP-04h.3d.5e [Compare Tunnel fallback costs](runbooks/COSTS.md#gcp-04h3d5e-tunnel-fallback).
            - [x] GCP-04h.3d.5e.1 Compared limited and continuous VM operation with gateway costs removed.
            - [x] GCP-04h.3d.5e.2 Verified Sydney zonal standard disk at US$0.054/GiB-month. Modelled 10 GiB through stopped periods.
            - [x] GCP-04h.3d.5e.3 Owner retained the 120-hour Tunnel contingency only. Always-on Tunnel excluded under current budget.
        - [x] GCP-04h.3d.6 Reconcile network allowances and compare alternatives.
          - [x] GCP-04h.3d.6a Replace the A$2 placeholder with A$3 transfer and A$1 Flow Logs.
          - [x] GCP-04h.3d.6b Reconcile gateway, NAT and limited Tunnel scenarios and test budget gates.
          - [x] GCP-04h.3d.6c [Reconciled forecasts](runbooks/COSTS.md#gcp-04h3d6-reconciled-network-costs). A$28.80 launch and A$41.50 scheduled without allowances. Keep jobs omitted.
      - [ ] GCP-04h.3e [Reconcile operating overhead](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e-operating-overhead).
        - [x] GCP-04h.3e.1 [Protected Terraform state](runbooks/COSTS.md#gcp-04h3e1-terraform-state).
          - [x] GCP-04h.3e.1a Inspect both bucket policies and verify Sydney Standard storage and operation prices.
          - [x] GCP-04h.3e.1b Owner retained protections and approved A$0.50 monthly for both state buckets and operations.
        - [x] GCP-04h.3e.2 [Price state encryption](runbooks/COSTS.md#gcp-04h3e2-state-encryption).
          - [x] GCP-04h.3e.2a Inspect key configuration and confirm published software key rates.
          - [x] GCP-04h.3e.2b Test version accumulation, partial periods and operation volumes.
          - [x] GCP-04h.3e.2c Owner approved A$1.50 monthly for year one, with review at every rotation and before year two.
        - [x] GCP-04h.3e.3 [Artifact Registry](runbooks/COSTS.md#gcp-04h3e3-artifact-registry).
          - [x] GCP-04h.3e.3a Trace GHCR provenance, image roles and Sydney transfer path.
          - [x] GCP-04h.3e.3b Test storage, shared credit and optional scan pricing.
          - [x] GCP-04h.3e.3c Owner approved A$2 monthly, existing CI scanning, five recent releases per role and protection of deployed, rollback and recovery digests. Dry-run review before deletion.
        - [x] GCP-04h.3e.4 [Secret Manager](runbooks/COSTS.md#gcp-04h3e4-secret-manager).
          - [x] GCP-04h.3e.4a Verified seven launch and ten scheduled references in mock plans.
          - [x] GCP-04h.3e.4b Test version overlap, replicas, accesses and notifications.
          - [x] GCP-04h.3e.4c Owner approved A$2.50 monthly for one Sydney location with rotation safeguards.
        - [ ] GCP-04h.3e.5 [Review observability costs](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5-observability).
          - [x] GCP-04h.3e.5a Inspect telemetry exporters, instruments and hosting gaps.
          - [x] GCP-04h.3e.5b Application metrics.
            - [x] Compared sample and byte billing and tested pricing boundaries.
            - [x] Owner approved sample pricing, five million baseline and A$1 monthly ingestion allowance.
          - [x] GCP-04h.3e.5c [Trace volumes, sampling and ingestion](runbooks/COSTS.md#gcp-04h3e5c-trace-ingestion).
            - [x] GCP-04h.3e.5c.1 Inspect trace paths, sampling defaults and Cloud Trace billing.
            - [x] GCP-04h.3e.5c.2 Test volume, sampling and allowance boundaries.
            - [x] GCP-04h.3e.5c.3 Owner approved 100% launch sampling and A$0.20 monthly for trace ingestion. Collector and delivery qualification remain open.
          - [x] GCP-04h.3e.5d [Dashboard reads, alert policies, checks and notifications](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5d-monitoring-costs).
            - [x] GCP-04h.3e.5d.1 Inventory local dashboards, alert rules and receivers.
            - [x] GCP-04h.3e.5d.2 Hosted dashboard access.
              - [x] Tested read pricing, per-call minimum and shared allowance scenarios.
              - [x] Owner approved Google Cloud console, local Grafana and A$0.25 monthly external read contingency.
            - [x] GCP-04h.3e.5d.3 [Alert policy costs](runbooks/COSTS.md#gcp-04h3e5d3-alert-policy-pricing).
              - [x] Inventory eight PromQL rules and check announced pricing.
              - [x] Tested current and announced rate scenarios separately.
              - [x] Owner approved Google-native alerting, A$0 current policy fee and equivalent active coverage. Review before June 2027.
            - [x] GCP-04h.3e.5d.4 [Availability checks](runbooks/COSTS.md#gcp-04h3e5d4-uptime-checks).
              - [x] Verified local readiness responses and sidecar boundaries. Hosted delivery pending.
              - [x] Tested project credits, four public check intervals and two month lengths.
              - [x] Owner approved passive monitoring and startup checks with no scheduled public probes. Assess authenticated monitoring separately at GCP-04h.3e.5e.
            - [x] GCP-04h.3e.5d.5 [Notification delivery and escalation](runbooks/OBSERVABILITY.md#gcp-04h3e5d5-personal-notification-plan).
              - [x] Verified local team, severity, timing and resolution contracts.
              - [x] Reviewed hosted channels, single-operator risk and cost.
              - [x] Owner approved mobile and email for pages, email for review and A$0 incremental channel fees. Live delivery and cover remain open.
          - [ ] GCP-04h.3e.5e [Telemetry collection and coverage](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e-telemetry-collection).
            - [x] GCP-04h.3e.5e.1 Inspect exporter configuration and request-based CPU constraints.
            - [x] GCP-04h.3e.5e.2 [Collector cost comparison](runbooks/COSTS.md#gcp-04h3e5e2-collector-compute).
              - [x] Tested direct export overhead, sidecar service repricing and continuous collector costs.
              - [x] Owner selected direct export for offline qualification and the sidecar as fallback. No deployment decision.
            - [ ] GCP-04h.3e.5e.3 [Direct export qualification](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3-direct-export).
              - [x] GCP-04h.3e.5e.3a Test local OTLP transport and compare global and Sydney endpoint routes.
              - [x] GCP-04h.3e.5e.3b Owner selected global endpoint assessment first, preserving Sydney-first requirements. No residency exception approved.
              - [x] GCP-04h.3e.5e.3c [Runtime authentication](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3c-runtime-authentication). Owner selected ff-app ADC and narrow custom permission assessment first. No grants approved.
                - [x] Inventory service identity, quota project and permission gaps.
                - [x] Verified synthetic credentials and explicit quota headers across two local batches for both exporters.
                - [ ] Verify hosting-project ADC, token refresh, least-privilege IAM and residency before hosted acceptance.
              - [x] GCP-04h.3e.5e.3d [Signal compatibility](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3d-signal-compatibility). Offline defaults and failed-query redaction tested. Owner selected shared resource metadata, strict privacy controls and Sydney-first qualification. Implementation pending.
              - [ ] GCP-04h.3e.5e.3e [Delivery reliability](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3e-delivery-reliability).
                - [x] GCP-04h.3e.5e.3e.1 Verify short-request buffering and scheduled export offline.
                - [x] GCP-04h.3e.5e.3e.2 Owner retained request-based billing for direct export qualification with independent platform monitoring.
                - [x] GCP-04h.3e.5e.3e.3 Owner selected five seconds to drain, three for telemetry and two for exit.
                  - [ ] Implement the deadline and verify actual process termination for web and API before deployment.
                - [ ] GCP-04h.3e.5e.3e.4 [Exporter failure isolation](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3e4-exporter-failure-isolation).
                  - [x] 3e.4a Verify metric denial, reader query outcomes and subsequent export locally.
                  - [x] 3e.4b Owner selected continued reader access and sanitised reporting. Trace denial and healthy metric delivery verified locally.
                    - [ ] Implement rate-limited failure and recovery reporting independent of the failed exporter.
                  - [x] 3e.4c Owner retained 2.5-second exporter timeout and SDK retries only within the remaining flush window.
                    - [x] Test a one-second retry, excessive delay and stalled socket during trace shutdown.
                    - [x] Verify simultaneous metric and trace recovery, repeated rejection and stalled sockets with the full three seconds.
                    - [ ] Verify cancellation with less time remaining when the process deadline is implemented.
                  - [x] 3e.4d Owner retained 1,024 queued spans per process. Drop incoming diagnostic spans at capacity and report aggregate loss and recovery independently.
                    - [x] Compare healthy and stalled reader bursts, count dropped spans and verify recovery.
                    - [ ] Verify sanitised drop and recovery reporting and representative HTTP latency before deployment.
                - [x] GCP-04h.3e.5e.3e.5 [Hosted acceptance plan](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e3e5-hosted-acceptance-plan).
                  - [x] 3e.5a Owner approved 120 seconds inclusive for both metrics and traces after one isolated request. Repeat contaminated trials. Hosted verification pending.
                  - [x] 3e.5b Owner approved three consecutive complete trials, controlled overload and recovery within 120 seconds.
                    - [x] Test proposed synthetic acceptance decisions and rerun trace, pressure and delivery fixtures.
                    - [ ] Verify actual hosted topology, diagnostics, reader latency and process deadlines after authorisation.
                  - [x] 3e.5c Owner approved fixed monthly allocations of A$40 Google and A$10 Cloudflare within A$50 total. Separate approvals for trial and hosting.
                    - [x] Test exact ceilings, independent overruns, missing inputs, incomplete evidence and changed assumptions offline.
                    - [ ] Reconcile remaining costs in 5e.6 and 3e.7. Obtain separate authorisation before any hosted work.
            - [ ] GCP-04h.3e.5e.4 [Operational snapshots at scale-to-zero](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4-operational-snapshots).
              - [x] 5e.4a Check reader cadence, stale alert and one Job per minute cost floor.
              - [ ] 5e.4b [Request-billed monitoring](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b-request-billed-monitoring).
                - [x] 5e.4b.1 Owner selected a dedicated authenticated service for assessment. Warm compute, request fees and Scheduler modelled offline.
                - [x] 5e.4b.2 [Snapshot lifecycle costs](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b2-snapshot-lifecycle-costs).
                  - [x] Owner selected 500 ms warm and 1,000 ms sensitivity. Both remain unmeasured.
                  - [x] 5e.4b.2a Compare 1%, 5% and 10% cold calls with and without startup CPU boost.
                  - [x] 5e.4b.2b Select startup duration assumptions.
                    - [x] Owner chose 5% cold calls (2,190 starts in 730 hours), with 1% and 10% sensitivities.
                    - [x] Verify startup duration costs and unrounded budget crossings.
                    - [x] Owner selected two seconds for planning and five seconds for stress.
                  - [x] 5e.4b.2c [Boost and shutdown](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b2c-boost-and-shutdown).
                    - [x] Test six shutdown durations, combined stress and unrounded budget boundaries.
                    - [x] 5e.4b.2c.1 Owner selected startup CPU boost off for the dedicated monitor only. No deployment changes.
                    - [x] 5e.4b.2c.2 Owner selected one second for shutdown planning and ten seconds for stress. Retain mixed sensitivity.
                      - [x] Verify mixed shutdown costs and budget headroom at 5% and 10% cold starts.
                      - [x] Carry the unrounded lifecycle baseline into retry estimates. Retain A$2.87 combined stress overrun before retries.
                - [ ] 5e.4b.3 [Failed attempts and retries](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3-failed-attempts-and-retries).
                  - [x] 5e.4b.3a Test 1%, 5% and 10% first-attempt failures and warm retry costs.
                  - [x] 5e.4b.3b Select monitoring invocation retry policy.
                    - [x] Owner selected 1% first-attempt failures for planning, 5% stress and 10% severe disruption. Model five seconds per failed first attempt.
                    - [x] Compare waiting for the next scheduled snapshot with one warm retry under synthetic recovery outcomes.
                    - [x] Owner selected zero automatic Scheduler retries. Preserve the next scheduled run and independent telemetry SDK policy.
                  - [ ] 5e.4b.3c [Invocation timing](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c-invocation-timing).
                    - [x] 3c.1 Test handler, Cloud Run, Scheduler and late dispatch boundaries offline.
                    - [ ] 3c.2 [Delivery protection](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2-delivery-protection).
                      - [x] Owner approved 15 s handler, 25 s Cloud Run and 30 s Scheduler deadlines for planning.
                      - [x] 3c.2a Owner selected shared PostgreSQL records for same-run duplicate protection.
                        - [x] Test synthetic claim outcomes, invalid metadata and distinct adjacent minutes offline.
                        - [ ] Verify authenticated header parsing, atomic claims and restart behaviour before hosting.
                      - [ ] 3c.2b [Overlapping minutes and storage permissions](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b-overlapping-minutes).
                        - [x] 2b.1 Model one active claim, visible skips and duplicate outcomes offline.
                        - [ ] 2b.2 [PostgreSQL claim design](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2-postgresql-claims).
                          - [x] Owner selected skip and report for overlapping minutes. No catch-up work.
                          - [x] 2b.2a Owner selected monitor_job and monitor_run with short atomic claims.
                            - [x] Simulate both serial orders, duplicate, missing guard, lock timeout, rollback and lost commit acknowledgement.
                            - [ ] Verify real contention, constraints and rollback with two PostgreSQL sessions before acceptance.
                          - [ ] 2b.2b [Coordination time budgets](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2b-coordination-time-budgets).
                            - [x] Test synthetic lock contention, cumulative waits and two coordination budgets.
                            - [x] 2b.2b.1 Owner selected a 100 ms lock wait per acquisition for coordination only.
                            - [x] 2b.2b.2 Select statement and whole-operation limits for claim and finish.
                              - [x] Test cumulative lock waits, statement boundaries, commit timing and reduced handler time offline.
                              - [x] 2b.2b.2a Owner approved 250 ms per coordination SQL statement including lock waits.
                              - [x] 2b.2b.2b [Operation deadlines](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2b2b-operation-deadlines).
                                - [x] Compare handler margins and test cleanup reserves, late commits and missing acknowledgements offline.
                                - [x] Owner approved 500 ms separately for claim and finish, capped by remaining handler time after reserves.
                                - [x] Model separate application and transaction clocks and exclude the operational reader from the proposed backstop.
                                - [x] Owner approved a one-second PostgreSQL 17 transaction backstop on dedicated coordination sessions only. Verify isolation before activation.
                            - [ ] 2b.2b.3 [Connection and cleanup review](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2b3-connection-and-cleanup).
                              - [x] Test the one-second boundary and synthetic checkout limits with reduced handler time.
                              - [x] 2b.2b.3a Owner selected separate coordination and reader pools, one connection each per instance. Keep 100 ms provisional coordination checkout cap.
                              - [x] 2b.2b.3b [Cancellation and disposal](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2b3b-cancellation-and-disposal).
                                - [x] Test synthetic checkout ordering, delayed timers, obsolete sessions and late rejection.
                                - [x] 3b.1 Owner selected managed late cleanup. Track outstanding checkout and release only verified unused sessions.
                                - [x] 3b.2 Owner approved conditional reuse only after confirmed cleanup. Quarantine uncertain sessions.
                                  - [x] Model query settlement, confirmed rollback, unavailable cleanup time and uncertain commits offline.
                                  - [ ] Verify cancellation races, rollback and pool isolation with the actual driver before hosting.
                                - [x] 3b.3 Record pool retirement, replacement and recovery policy.
                                  - [x] Simulate duplicate retirement, pending or failed close, stale callbacks and next-minute replacement.
                                  - [x] 3b.3a Owner selected one retirement owner and deferred replacement on a later scheduled minute after confirmed closure.
                                  - [x] 3b.3b Owner approved a shared 500 ms cleanup reserve within the handler deadline. Keep stuck pools unavailable and escalate.
                                    - [x] Model reduced time, delayed settlement and replacement verification.
                                    - [ ] Verify driver disposal, recovery diagnostics and cold checkout before hosting.
                              - [ ] 2b.2b.3c [Handler and fleet capacity](runbooks/GCP-BOOTSTRAP.md#gcp-04h3e5e4b3c2b2b3c-handler-and-fleet-capacity).
                                - [x] Model the approved handler reserve and monitor revision overlap.
                                - [x] Owner selected zero minimum, one maximum instance per revision and one concurrent request per monitor instance.
                                - [x] Compare 52 planned ordinary slots with published defaults and synthetic reserve and surge cases.
                                - [x] Owner chose demand optimisation first. Inventory API pools and model job omission and revision overlap.
                                - [x] Owner selected one Personal app instance per revision, zero minimum and concurrency 20 for planning. Stagger rollouts.
                                - [x] Compare current, reader-priority and single-connection pools with separate identities and ten maintenance slots.
                                - [x] Owner selected one connection per API pool for Personal qualification. Preserve all five identities.
                                - [x] Compare recovery and rollout margins at illustrative limits of 25 and 30.
                                - [x] Owner selected 30 connections for Micro assessment only. No downtime or limit change approved.
                                - [x] Model memory thresholds independently of usable slots, missing evidence and exceptional surge.
                                - [x] Owner selected review at 80% memory, stop at 90%, and at least two spare ordinary connections.
                                - [x] Test isolated and combined app and monitor surges against the two-slot minimum.
                                - [x] Owner selected shared admission assessment for the 30-connection candidate. Target 12 pooled sessions across all revisions.
                                - [x] Compare seven static role maxima with staggered peaks and test excess demand offline.
                                - [x] Owner selected PgBouncer for investigation only. Preserve seven identities and the shared 12-session budget.
                                - [x] Test alias and process multiplication and idle backend retention across staggered rollouts.
                                - [x] Owner selected transaction pooling for assessment. Session pooling remains a fallback.
                                - [x] Test Postgres.js preparation defaults, Better Auth schema options and direct Cloud SQL transport restrictions offline.
                                - [x] Owner selected prepare: false for pooled Postgres.js qualification only. Preserve direct clients and parameter binding.
                                - [x] Check Better Auth schema startup options, isolated fixtures and URL override rejection offline.
                                - [x] Owner selected explicit search_path tracking for Better Auth startup options during qualification.
                                - [ ] Verify actual schema resolution and both clients across backend swaps.
                                - [x] Owner selected startup statement_timeout tracking at 5000 ms for monitor qualification.
                                - [ ] Verify cancellation and recovery on reused backends and measure queue time separately.
                                - [x] Owner selected separate pooler trust and verified TLS on both connections for assessment. Preserve direct validation.
                                - [x] Screen a dedicated Sydney e2-micro against mixed shutdown headroom. Compute alone exceeds it.
                                - [x] Owner selected direct connection reassessment. Model draining owners, recovery and extra job sessions.
                                - [x] Owner selected two app owners and one monitor for investigation. Current pool sizes exceed the budget and Cloud Run scaling cannot enforce it.
                                - [x] Owner selected single-session core pool and independent admission assessment. Trace API clients and test representative transaction reuse offline.
                                - [ ] Verify concurrent requests, rollback, pool wait bounds and authentication on isolated PostgreSQL before lowering the schema minimum.
                                - [x] Owner selected serverless admission investigation. Model Firestore reservations, daily quota and unsafe expiry offline.
                                - [x] Owner selected manual recovery assessment. Shared app secrets prevent selective credential revocation. Model complete group evidence and reject stale recovery.
                                - [x] Owner selected repricing first. No evaluated default meets both the current capacity screen and Google allocation.
                                - [x] Owner selected lean Personal assessment. Model web-only maintenance with existing pools, isolated monitoring and no scheduled jobs. Defer controller and pooler work.
                                - [x] Owner selected 36-slot Micro assessment. Test synthetic memory boundaries, missing evidence, reserve changes and 38/44 demand scenarios.
                                - [x] Owner selected temporary unavailability. Trace reader checks and readiness, test refusal, fresh-request recovery and no sidecar replay offline.
                                - [x] Owner selected immediate refusal without an application queue. Model 503 before database dispatch and preserve socket restrictions.
                                - [x] Owner selected separate startup and readiness checks. Verify existing health handler through simulated 65-second hold and reject failed traffic readiness offline.
                                - [x] Owner selected compatibility option A. Implement exact Personal GET /api/v1/health access and startup probe. Preserve direct readiness and verify all profile plans offline.
                                - [ ] Confirm direct readiness consumers and cold-start recovery before narrowing access. Verify authenticated promotion separately.
                                - [x] Assess native PostgreSQL limits for lean Personal. Seven role ceilings fit 18 on paper. Lingering sessions and concurrent attempts rule out native-only admission.
                                - [x] Owner selected B for Personal exceptional overload investigation. Model controlled initial login refusal and verify redacted readiness 503 with a fresh recovery request.
                                - [x] Owner selected A for the Personal drill. Test 5% maximum controlled refusals and recovery within 30 seconds, with zero retries, duplicate writes, data loss or outside refusals.
                                - [x] Owner selected shared classification. Handle native Postgres.js and pg 53300 errors in Personal. Verify disposable login refusals, Better Auth start propagation and redacted reader HTTP recovery.
                                - [x] Owner selected shared request-stage tracking. Confirm transaction completion for submissions, moderation actions and editorial decisions. Test one receipt after post-commit status failure and concurrent manual retries.
                                - [x] Share pending write protection in community and editorial panels. Block in-flight duplicates and uncertain unkeyed repeats. Retain keys for receipt-backed routes.
                                - [x] Add migration 021 and atomic community receipts with actor isolation and account closure cleanup.
                                - [x] Recover pending keys across same-tab reloads without storing bodies or credentials. Verify a lost comment response and one persisted comment across Chromium, Firefox and WebKit.
                                - [x] Verify callback database refusal, simulated failure after session commit and fresh sign-in. Consume the completion marker before reader exchange and test reload after 503 across all three engines.
                                - [x] Reconcile uncertain setup, confirmation and device revocation with the [operator snapshot](runbooks/BETTER-AUTH.md#interrupted-authenticator-or-device-changes). Verify partial removal and fresh authorized cleanup locally.
                                - [ ] Verify restricted operator access and rehearse interrupted factor and session recovery before hosted activation.
                                - [x] Collect independent login and HTTP evidence in the [local Personal drill](runbooks/GCP-BOOTSTRAP.md#local-personal-refusal-drill). Measure the 5% boundary and recovery with separate monitor and maintenance probes.
                                - [x] Exercise concurrent [pooled community reads and writes](runbooks/GCP-BOOTSTRAP.md#pooled-community-drill) locally. Reconcile comments, ownership, receipts and quota charges. Include drain time in recovery.
                                - [x] Verify a native pooled refusal after authentication, unknown outcome, unchanged writes and charges, fresh recovery and exclusion from the initial-login allowance.
                                - [x] Run the [sustained local drill](runbooks/GCP-BOOTSTRAP.md#sustained-local-community-drill) with three invited contributors and sample connection and memory headroom. Reconcile all 18 writes and check recovery for every user.
                                - [ ] Verify first-login evidence for representative pooled application traffic before accepting any hosted refusal. Require continuous protected access, memory and spare-slot evidence and authoritative write reconciliation.
                                - [ ] Verify fleet capacity and zero rejections during normal use, rollout and recovery. Exercise overload refusal end to end.
                                - [ ] Verify overload handling, actual memory and reserves, and validate the READY-01 Terraform floor before any deployment.
                                - [ ] Verify maintenance and rollback, ranking freshness, sign-in and complete tax-inclusive costs before launch.
                                - [ ] Verify independent revocation, recovery deadlines and full cost including exhausted allowances before selecting a controller.
                                - [ ] Prove admission before connecting, stale owner exclusion and job scheduling within the ceiling.
                                - [ ] Verify pooler TLS, timeout and schema isolation, queue latency, availability and hosting cost before selection.
                                - [ ] Resolve Micro capacity gap before hosting. Verify transient demand, effective settings, load evidence and Terraform floor.
                          - [x] 2b.2c Define replay cutoffs, retention and cleanup safeguards.
                        - [x] 2b.3 Review restricted coordination permissions and read-only operational access.
                      - [x] 3c.2c Test recovery after abandoned attempts and late completion.
                    - [x] 3c.3 Test missed runs, clustered failures and stale alert timing before acceptance.
                  - [ ] 5e.4b.3d Reconcile cost including cold retries and remaining margin.
                - [ ] 5e.4b.4 Reconcile shared allowances and compare against remaining Google headroom.
              - [ ] 5e.4c Assess private invocation, read-only access, duplicate handling and independent failure detection.
              - [ ] 5e.4d Reconcile incremental costs and define hosted verification before approval.
            - [ ] GCP-04h.3e.5e.5 Assess authenticated reader checks, identity and request impact.
            - [ ] GCP-04h.3e.5e.6 Reconcile collector and monitoring costs and record hosted qualification gates.
        - [ ] GCP-04h.3e.6 Check audit logs, routing and retention without duplicating existing logging costs.
        - [ ] GCP-04h.3e.7 Integrate approved costs, test forecasts and reconcile Google headroom.
      - [ ] GCP-04h.3f Reconcile Google estimates, test projections and flag remaining unknowns.
    - [ ] GCP-04h.4 Reconcile both providers, FX and applicable taxes.
    - [ ] GCP-04h.5 Record affordability, remaining blockers and architecture decision.
  - [x] GCP-04i Reviewed execution controls, protected state migration and recovery offline in READY-08. Live hardening remains pending.
  - [x] GCP-04j Record [foundation readiness](runbooks/FOUNDATION.md), blockers and scope for a separate creation decision.
- [ ] GCP-05 Project bootstrap — verify both project IDs, numbers, billing links, budgets, enabled APIs and inherited access.
  - [x] GCP-05a [Read-only foundation verification and project naming](runbooks/FOUNDATION.md#gcp-05a-read-only-verification). No creation authority.
    - [x] GCP-05a.1–2 Review local isolation, naming templates and identity consistency privately.
    - [x] GCP-05a.3 Compare the intended parent, visible inventory and candidate names without reserving IDs.
    - [x] GCP-05a.4 Review billing scope, budget ownership, notification paths and offline thresholds. Live delivery requires separate evidence.
    - [x] GCP-05a.5a–e Review capacity, [Sydney logging](runbooks/FOUNDATION.md#gcp-05a5b3d-logging-placement), effective policies, credentials and least privilege.
    - [x] GCP-05a.5f Review directory, IAM and billing recovery separately. Document rehearsal, monitoring and evidence requirements. Live recovery remains a separate gate.
    - [x] GCP-05a.6 [Foundation review handoff](runbooks/FOUNDATION.md#gcp-05a6-foundation-review-handoff). Retain the existing Personal project names and protected suffix. Global availability remains unverified.
      - [x] Recorded historical findings, recovery gaps and fresh evidence requirements. Offline report returned HOLD for 34 resources.
  - [ ] GCP-05b [Emergency administrator setup](runbooks/FOUNDATION.md#gcp-05b-emergency-administrator-setup). Deferred until after launch. Resume at 3c.20b.2. Keep the dependent GCP-05c emergency rehearsal pending and review the recovery gap before any foundation approval.
    - [x] GCP-05b.1 Owner confirmed Cloud Identity Free is active with capacity for another user.
    - [x] GCP-05b.2 Check automatic licensing, identity separation, group membership and effective directory policy.
      - [x] GCP-05b.2a Owner confirmed Cloud Identity Free is the only subscription. No paid service or trial was listed.
      - [x] GCP-05b.2b Check identity availability, group membership and inherited access.
        - [x] GCP-05b.2b.1 Owner selected an address privately and found no visible user, group or alias conflicts. Availability remains unreserved.
        - [x] GCP-05b.2b.2 Review automatic group membership and inherited access before creation.
          - [x] GCP-05b.2b.2a Owner confirmed the unfiltered directory group list was empty.
          - [x] GCP-05b.2b.2b Owner reported no domain-wide principal visible in organisation IAM.
          - [x] GCP-05b.2b.2c Review project and billing account scope separately for broad access.
            - [x] GCP-05b.2b.2c.1 Owner reported no domain-wide principal visible on My First Project.
            - [x] GCP-05b.2b.2c.2 Owner reported no domain-wide principal visible on the existing billing account.
      - [x] GCP-05b.2c Confirm effective sign-in and recovery policies before creation.
        - [x] GCP-05b.2c.1 Owner confirmed the intended unit permits two-step verification enrolment. Actual enrolment remains pending.
        - [x] GCP-05b.2c.2 Review recovery options before and after elevation and reconcile any policy changes.
          - [x] GCP-05b.2c.2a Owner confirmed user self-recovery is off. Retain administrator-assisted password reset during initial setup.
          - [x] GCP-05b.2c.2b Owner confirmed Super Admin self-recovery remains enabled with no configuration group overrides.
    - [ ] GCP-05b.3 After explicit approval, create and verify an unprivileged emergency identity.
      - [x] GCP-05b.3a Inspected the new user form. Submission is a separate owner action.
        - [x] GCP-05b.3a.1 Owner confirmed the standard name, primary email and optional secondary email fields.
        - [x] GCP-05b.3a.2 Owner reported no additional settings on the form. Password defaults remain unknown.
        - [x] GCP-05b.3a.3 Owner confirmed the button reads Add New User.
      - [x] GCP-05b.3b Owner confirmed account creation and secure initial credential storage.
        - [x] GCP-05b.3b.1 Owner reported successful submission. Verify effective access separately.
        - [x] GCP-05b.3b.2 Owner saved the generated password privately.
      - [x] GCP-05b.3c Verified licensing, memberships and directory administrator role status.
        - [x] GCP-05b.3c.1 Owner confirmed the intended address, active status, top-level unit, Cloud Identity Free and no paid licences.
        - [x] GCP-05b.3c.2 Owner confirmed no group memberships or directory administrator roles before first sign-in.
    - [ ] GCP-05b.4 Secure the account and verify independent sign-in and fallback before elevation.
      - [ ] GCP-05b.4a First sign-in blocked by Google. Pause setup and elevation until sign-in succeeds.
        - [x] GCP-05b.4a.1 Owner found no matching User log event on initial inspection. Cause unknown.
        - [x] GCP-05b.4a.2 Owner found no corresponding notification in the external mailbox. Alert generation and delivery remain unconfirmed.
        - [x] GCP-05b.4a.3 Owner reported an in-browser warning immediately after entering the initial password. Cause unresolved.
        - [x] GCP-05b.4a.4 Owner reported no matching events on the second search. Cause remains unresolved.
        - [x] GCP-05b.4a.5 Owner reported Active and no recorded sign-in. Reporting delay leaves the outcome uncertain.
        - [x] GCP-05b.4a.6 Owner confirmed a repeated protective sign-in block. The trigger and duration are unknown.
        - [ ] GCP-05b.4a.7 First sign-in remains on hold.
          - [x] GCP-05b.4a.7a Owner selected a precautionary 24-hour pause before switching devices.
          - [ ] GCP-05b.4a.7b [Controlled first sign-in retry](runbooks/FOUNDATION.md#gcp-05b4a7b-controlled-first-sign-in-retry). Keep sign-in on hold pending the checks below.
            - [x] GCP-05b.4a.7b.1 Owner confirmed at least 24 hours since the recovery Mac block, no further attempts during the pause, no unfamiliar security alerts and continued primary administrator access.
            - [x] GCP-05b.4a.7b.2 Owner confirmed the primary Mac, existing administrator session still open, separate Chrome profile, signed out with sync off, and a blank tab.
            - [ ] GCP-05b.4a.7b.3 Make one manual attempt in the prepared profile.
              - [x] GCP-05b.4a.7b.3a Owner confirmed the Google logo, Sign in heading, Email or phone field and exact HTTPS host accounts.google.com.
              - [x] GCP-05b.4a.7b.3b Owner confirmed the emergency address, footballfan.com.au domain, password prompt, HTTPS on accounts.google.com and no warning or additional challenge.
              - [x] GCP-05b.4a.7b.3c Controlled attempt reached additional verification. Sign-in remains unconfirmed.
                - [x] GCP-05b.4a.7b.3c.1 Initial password submitted.
                - [x] GCP-05b.4a.7b.3c.2 Owner reported an identity verification challenge.
                - [x] GCP-05b.4a.7b.3c.3 Owner reported a phone number entry prompt. Sign-in remains unconfirmed.
                - [x] GCP-05b.4a.7b.3c.4 Owner confirmed the stated purpose is anti-abuse verification.
                - [x] GCP-05b.4a.7b.3c.5 Owner reported recurring phone verification failure. Pause SMS attempts.
                - [x] GCP-05b.4a.7b.3c.6 Owner reported “Something went wrong” and a restart after selecting “Try another way”.
                - [x] GCP-05b.4a.7b.3c.7 Owner confirmed return to email entry. Sign-in remains unconfirmed.
                - [x] GCP-05b.4a.7b.3c.8 Owner confirmed User log events opened with a populated table.
                - [x] GCP-05b.4a.7b.3c.9 Owner saw earlier attempts only in the filtered results.
                - [x] GCP-05b.4a.7b.3c.9a Reviewed an earlier failed login with password and phone challenges. Cause unknown.
                - [x] GCP-05b.4a.7b.3c.10 Owner reported a successful login associated with the primary environment.
                - [x] GCP-05b.4a.7b.3c.11 Owner confirmed the successful login belonged to the primary administrator. Emergency access remains unconfirmed.
                - [x] GCP-05b.4a.7b.3c.12 Owner confirmed only earlier emergency account events were visible. Latest attempt remains unresolved.
                - [x] GCP-05b.4a.7b.3c.13 Owner confirmed the per-user 10-minute control is available.
                - [x] GCP-05b.4a.7b.3c.14 Owner confirmed all six safeguards for the emergency account.
                - [x] GCP-05b.4a.7b.3c.15 Owner approved one monitored 10-minute exception for the emergency account and one sign-in attempt.
                - [x] GCP-05b.4a.7b.3c.16 Owner confirmed the console reported login challenges temporarily disabled.
                - [x] GCP-05b.4a.7b.3c.17 Recorded the supervised attempt. Emergency access remains blocked.
                  - [x] 3c.17a Owner confirmed active status at the time of observation.
                  - [x] 3c.17b Owner used the single approved attempt.
                  - [x] 3c.17c Phone verification still required. No verified session.
                - [x] GCP-05b.4a.7b.3c.18 Exception expired and activity review closed. Emergency sign-in remains blocked.
                  - [x] 3c.18a Owner confirmed the temporary control is available again after expiry.
                  - [x] 3c.18b Reviewed emergency account events for the exception window.
                    - [x] 3c.18b.1 Owner confirmed the password-only failure predates activation.
                    - [x] 3c.18b.2 Owner located a later failed login for comparison with the window.
                    - [x] 3c.18b.3 Owner confirmed a failed login with `Password, IDV any phone` during the exception. Cause unresolved.
                    - [x] 3c.18b.4 Completed the activity review.
                      - [x] 3c.18b.4a Owner observed only the expected failed login during the exception.
                      - [x] 3c.18b.4b Owner reported no unexpected account or security changes in either User or Affected user results.
                      - [x] 3c.18b.4c Closed the single-use exception with no unexplained activity reported. Phone verification remains unresolved. No repeat authorised.
                - [x] GCP-05b.4a.7b.3c.19 Assessed recovery options. Emergency access remains blocked.
                  - [x] 3c.19a Owner closed the emergency window and retained the primary administrator session. Reviewed support for the recorded Cloud Identity Free edition.
                  - [x] 3c.19b Owner received the SMS and entered the code before the protective warning appeared. Code acceptance is unknown.
                  - [x] 3c.19c Compared troubleshooting and support routes. Selection pending.
                    - [x] 3c.19c.1 Reviewed phone guidance. No exact match for the reported warning.
                    - [x] 3c.19c.2 Owner confirmed Directory status Active. Emergency access remains unverified.
                    - [x] 3c.19c.3 Compared the observed assistant with documented Free support.
                      - [x] 3c.19c.3a Reviewed the active account and Free support options. Prepared a redacted draft privately.
                      - [x] 3c.19c.3b Owner observed automated help. Human support remains unconfirmed.
                      - [x] 3c.19c.3c Recommend a generic support availability enquiry before considering community guidance.
                  - [x] 3c.19d Assessed the human support route in the Admin console.
                    - [x] 3c.19d.1 Owner selected the generic human support request only.
                    - [x] 3c.19d.2 Owner requested human support through the assistant.
                    - [x] 3c.19d.3 Owner reported an upgrade requirement. No upgrade authorised.
                  - [x] 3c.19e Reviewed automated guidance for managed accounts.
                    - [x] 3c.19e.1 Owner selected a no-cost, anonymised enquiry.
                    - [x] 3c.19e.2 Owner received automated troubleshooting guidance.
                    - [x] 3c.19e.3 Reviewed Google documentation. Cause, fixed cooldown and timer reset claims remain unverified.
                - [ ] GCP-05b.4a.7b.3c.20 Check two-step verification before choosing a recovery action.
                  - [x] 3c.20a Owner confirmed 2SV is off and not enforced.
                  - [ ] 3c.20b Assess recovery options and record the next decision.
                    - [x] 3c.20b.1 Exclude 2SV backup codes for the current configuration.
                    - [ ] 3c.20b.2 Inspect existing recovery methods without editing or testing them.
                    - [ ] 3c.20b.3 Compare available methods and agree on a separate recovery action.
      - [ ] GCP-05b.4b Replace the initial password and verify the correct account.
      - [ ] GCP-05b.4c Verify independent recovery email access.
      - [ ] GCP-05b.4d Enrol the passkey and verify two-step verification status.
      - [ ] GCP-05b.4e Secure and test an independent fallback and fresh sign-in before elevation.
    - [ ] GCP-05b.5 After separate confirmation, assign and verify the directory role and review effective access.
  - [ ] GCP-05c Rehearse emergency access and verify monitoring. Record sign-in, fallback, role events, alert coverage and independent delivery evidence.
  - [ ] GCP-05d [Refresh foundation prerequisites](runbooks/FOUNDATION.md#gcp-05d-foundation-prerequisite-refresh). HOLD pending evidence. No provider access or temporary grants authorised.
    - [x] GCP-05d.1 Offline scope review returned HOLD for 34 creates. GCP-05b/c remain deferred.
    - [x] GCP-05d.2 Recovery gap assessed. Separate access unverified. Provisioning remains on HOLD.
      - [x] GCP-05d.2a Owner reports reliance on the primary administrator and one device.
      - [x] GCP-05d.2b No verified independent fallback for device loss, account lockout or operator unavailability. No waiver.
    - [x] GCP-05d.3 Prepare offline without starting the review window.
      - [x] GCP-05d.3a Local checkout has outstanding documentation changes. Clean revision required before plan review.
      - [x] GCP-05d.3b Node 22.23.2, pnpm 10.12.1 and Terraform 1.17.2 meet declared requirements. Both unchanged bootstrap and GCP locks select Google 7.46.2. No provider initialisation.
      - [x] GCP-05d.3c Prepare private evidence storage and review timing offline.
        - [x] GCP-05d.3c.1 Owner confirmed FileVault is on for the primary Mac.
        - [x] GCP-05d.3c.2 Owner selected local, unsynchronised `~/.footballfan/foundation/` outside Git.
        - [x] GCP-05d.3c.3 Prepared and verified private local directories without collecting evidence.
          - [x] 3c.3a Checked existing ancestors, ownership, links and access controls. Target absent.
          - [x] 3c.3b Created foundation, a unique review directory and three empty subdirectories with umask 077.
          - [x] 3c.3c Verified owner, mode 0700, no extended ACLs or symlinks and empty seed, review and decision directories.
        - [x] GCP-05d.3c.4 [Evidence separation and handling](runbooks/FOUNDATION.md#gcp-05d3c4-evidence-separation). Offline walkthrough only.
          - [x] 3c.4a Documented the exact 12-file seed inventory against the CLI.
          - [x] 3c.4b Checked the single-file review bundle and private evidence boundaries.
          - [x] 3c.4c Distinguished the authenticated decision from the comparison input.
          - [x] 3c.4d Owner adopted all ten evidence handling rules.
        - [x] GCP-05d.3c.5 [Review timing and stop conditions](runbooks/FOUNDATION.md#gcp-05d3c5-review-timing-and-stop-conditions). Window unopened.
          - [x] 3c.5a Checked prerequisites. HOLD for separate recovery evidence, a clean revision, workspace verification and provider read approval.
          - [x] 3c.5b Verified the UTC sequence, one-hour maximum and exclusive expiry against the offline validators.
          - [x] 3c.5c Documented stop, access removal and fresh review procedures.
          - [x] 3c.5d Owner adopted all five timing and execution safeguards. No window, access or provisioning approval.
    - [ ] GCP-05d.4 [Identity, organisation and project verification](runbooks/FOUNDATION.md#gcp-05d4-identity-organisation-and-project-verification). Offline preparation only until prerequisites and separate permission are in place.
      - [x] GCP-05d.4a Checked the Personal naming templates, direct organisation parent and Sydney evidence rules offline.
      - [x] GCP-05d.4b Owner confirmed access, format, original selection and reuse for both project names. Value kept private.
      - [ ] GCP-05d.4c [Readiness and permission boundary](runbooks/FOUNDATION.md#gcp-05d4c-readiness-and-permission-boundary). HOLD. No provider access requested.
        - [x] 4c.1 Rechecked offline HOLD, recovery evidence gap, checkout and local workspace indicators.
        - [x] 4c.2 [Personal recovery review](runbooks/FOUNDATION.md#personal-recovery-review). Design assessment only. HOLD remains.
          - [x] 4c.2a Compared current bootstrap requirements with the single-account and single-device baseline.
          - [x] 4c.2b Assessed device loss, account lockout, operator absence, IAM, payments and billing.
          - [x] 4c.2c Separated pre-seed access from later state, database and service recovery drills.
          - [x] 4c.2d Compared Personal options and documented evidence and transition requirements.
          - [x] 4c.2e [Personal incident recovery decisions](runbooks/FOUNDATION.md#personal-incident-recovery-decisions). Existing targets remain in force.
            - [x] 4c.2e.1 Owner selected incident-specific expectations for operator absence.
            - [x] 4c.2e.2 Owner proposed 24 hours from loss to verified restoration for Personal availability-only incidents. Existing four-hour requirement remains in force pending approval.
            - [x] 4c.2e.3 [Security, privacy and safety response](runbooks/FOUNDATION.md#security-privacy-and-safety-response).
              - [x] 2e.3a Reviewed escalation rules and identified unverified backup coverage.
              - [x] 2e.3b Owner selected owner-only response with automated containment for Personal design review. Existing coverage gates remain.
              - [x] 2e.3c [Acknowledgement and missed alerts](runbooks/FOUNDATION.md#acknowledgement-and-missed-alerts).
                - [x] 3c.1 Reviewed alert routes and distinguished delivery, acknowledgement and containment.
                - [x] 3c.2 Owner selected daily Sydney-local coverage including weekends. Exact hours kept private. Overnight response is best effort and unplanned absence remains a gap.
                - [x] 3c.3 Define elapsed acknowledgement targets for urgent incidents.
                  - [x] 3c.3a Defined the clock and explicit human acknowledgement.
                  - [x] 3c.3b Owner proposed two elapsed hours from detection for in-hours human acknowledgement. Immediate safety paging remains unchanged.
                  - [x] 3c.3c Owner selected a deadline one hour after the next Sydney opening for overnight detections. Missed responses remain open.
                  - [x] 3c.3d Review boundary and daylight saving cases before missed-alert design.
                    - [x] 3d.1 Modelled opening, closing and overnight deadlines offline.
                    - [x] 3d.2 Owner selected an evening transition with best-effort acknowledgement by closing and a next-morning fallback.
                    - [x] 3d.3 Reviewed daylight saving and repeated-hour handling.
                      - [x] 3d.3a Modelled normal, shorter and longer nights including evening carryover.
                      - [x] 3d.3b Checked repeated and skipped local times using UTC elapsed minutes.
                      - [x] 3d.3c Owner selected fixed Sydney local deadlines year-round, with UTC elapsed measurements.
                    - [x] 3d.4 Confirm late and missing acknowledgements before escalation design.
                      - [x] 3d.4a Compared the proposed deadline model with existing rehearsal evidence. Six illustrative boundary cases checked offline.
                      - [x] 3d.4b Owner selected a strict deadline with no grace period. Acceptance exactly at the deadline is on time.
                      - [x] 3d.4c Selected missed acknowledgement recording and reporting design.
                        - [x] 4c.1 Reviewed existing exercise fields and modelled five deadline and ownership cases offline.
                        - [x] 4c.2 Owner selected full acknowledgement history with elapsed time, fixed lateness at first acceptance and one recorded miss per incident.
                        - [x] 4c.3 Owner selected severity-based follow-up for Personal. Mandatory human review for security, privacy and safety. Low-risk automatic closure remains a proposal subject to verification and gate review.
                        - [x] 4c.4 Selected private evidence and single-count reporting.
                          - [x] 4c.4a Owner selected all 14 structured fields and mandatory reviews for critical incidents. Routine notes remain optional.
                          - [x] 4c.4b Owner selected all ten metrics, private dashboard, automated monthly summary and trend comparisons.
                            - [ ] Follow-up before implementation: review aggregate retention, privacy, delivery schedule and cost. No activation authorised.
                      - [x] 3d.4d Documented closure evidence and proposed rehearsal ordering.
                        - [x] 4d.1 Owner selected separate operational recovery and administrative closure with independent acknowledgement tracking.
                        - [x] 4d.2 Selected severity-based verification and evidence-based reopening.
                          - [x] 4d.2a Owner selected independent automated verification with mandatory human confirmation for critical incidents.
                          - [x] 4d.2b Reopen unresolved failures with history intact. Link new failures after verified recovery and investigate uncertain cases separately.
                        - [x] 4d.3 Design recommendation B: version evidence for independent automation and human acknowledgement. Offline simulator tested. Release integration pending.
                - [x] 3c.4 Modelled failed-channel and missed-response actions offline without assuming another responder.
                - [x] Implemented synthetic aggregate reports and a private local HTML dashboard for rolling windows and two UTC months. No scheduled delivery.
                - [ ] Verify real channel delivery, durable reminder deduplication, operator availability and restricted dashboard integration before launch.
                - [x] 3c.5 Rehearsal evidence defined. Missing human coverage recorded as a launch blocker.
              - [x] 2e.3d Proposed immediate scoped access and visibility restrictions. Authority and effective timing remain unverified.
              - [x] 2e.3e Immediate safety paging and moderator action required. Backup gap recorded.
              - [x] 2e.3f Tested verification, recurrence, missed deadlines and uncovered responses offline.
            - [x] 4c.2e.4 Preserved 24-hour data loss and four-hour verified data recovery targets.
            - [x] 4c.2e.5 Immediate surge review and owner-approved containment. No automatic shutdown or spending cap.
            - [x] 4c.2e.6 Assessed overlapping privacy and spend incidents during absence. No independent response demonstrated.
            - [x] 4c.2e.7 Recorded the remaining gaps without weakening readiness checks.
          - [x] 4c.2f Offline design handoff complete. Live coverage, recovery and implementation approval remain open.
          - [x] Offline review summary documented. Personal remains on HOLD. Outstanding items above require implementation, coverage evidence or a separate decision.
          - [x] Tested isolated Personal v2 rehearsal cases for both event orders, failed actions and missed deadlines. Existing v1 release checks remain separate.
        - [x] [Offline prerequisite checks](runbooks/FOUNDATION.md#gcp-05d-prerequisite-checks) cover revision, identity, recovery, inventory and parent-bound logging denial paths.
        - [ ] 4c.3 Verify recovery evidence, clean revision, provider lock and encrypted default workspace before live review.
        - [ ] 4c.4 Confirm the proposed read scope, exclusions and evidence handling.
        - [ ] 4c.5 Obtain separate time-bound permission before any provider read. Stop if prerequisites change.
      - [ ] GCP-05d.4d Verify CLI and Application Default Credentials identities privately.
      - [ ] GCP-05d.4e Check organisation, project inventory, naming conflicts and existing project exclusion.
      - [ ] GCP-05d.4f Verify the Sydney logging default for the same parent within the review window.
      - [ ] GCP-05d.4g Record evidence coverage and outstanding gaps before the billing review.
    - [ ] GCP-05d.5 Refresh billing, budget, effective permissions and service prerequisites.
      - [x] Offline billing, authority, target, duplicate budget and exact service inventory checks tested.
    - [ ] GCP-05d.6 Review temporary access scope, separate approval, expiry and removal checks.
      - [x] Offline temporary grant scope, timing and post-removal checks tested. No grant issued.
    - [ ] GCP-05d.7 Reconcile evidence and record HOLD or handoff to GCP-05e. No apply.
      - [x] Offline status returned HOLD. Tested redacted reports and invalid inputs. Live reconciliation remains pending.
  - [ ] GCP-05e Prepare and independently review the protected GCP-05/06 seed plan. Bind the clean commit, exact scope and fresh private evidence. Stop on drift.
  - [ ] GCP-05f Obtain the [READY-10b separate decision](runbooks/FOUNDATION.md#ready-10b-separate-decision) for the exact request. Remain on hold without valid approval.
  - [ ] GCP-05g Only after approval, apply the reviewed seed once, verify both projects and controls, close temporary access and stop before GCP-06 migration or hosting.
- [ ] GCP-06 Protected Terraform state — verify separate encrypted backends, locking, version recovery and least-privilege access. Review alongside GCP-05 before applying the shared bootstrap root.
- [ ] GCP-07 GitHub federation and IAM — verify approved claims, rejected claims, scoped runtime identities and secret access.
- [ ] GCP-08 Networking and private connectivity — confirm how invited devices reach the service and prove unauthorized network paths fail.
  - [ ] Qualify the Worker and gateway with isolated proxy tests, separate IAM identities, internal application routing and outbound Google OAuth access. Keep Tunnel as an unapproved fallback.
- [ ] GCP-09 Cloud SQL — verify private TLS, scoped database access, current migrations, backups and an isolated restore.
- [ ] GCP-10 Better Auth and Google OAuth — confirm consent configuration, exact callback, invitation checks, factors, recovery and revocation against AUTH-36.
- [ ] GCP-11 Cloud Run — verify approved image digests, loopback API, health checks, capacity and rollback with scheduled jobs omitted for initial Personal deployment.
- [ ] GCP-12 Domain, HTTPS and access — verify approved DNS, certificate renewal, private access and anonymous denial. Keep the public apex unchanged.
- [ ] GCP-13 Operational acceptance — require local, hosted and controlled browser journey evidence before invitations. Verify monitoring, alert delivery, recovery, costs and PRE-13 evidence. Require hosted qualification and release approval before inviting friends.
- [ ] GCP-14 First invitations — test one approved member, expiry and withdrawal before extending access.

## Personal deployment readiness

These increments consolidate the open GCP-04 decisions. They grant no creation or activation authority.

- [x] READY-01 Reconcile [PostgreSQL capacity and Terraform validation](runbooks/PRIVATE-SQL.md#capacity-and-validation). Mocked plans enforce 54 without jobs and 60 with jobs.
- [x] READY-02 Complete the [tax-inclusive forecast](runbooks/COSTS.md#ready-02-personal-tax-inclusive-forecast). A$46.90 planning case leaves A$3.10 under the revised Google allocation. Reprice before approval.
- [x] READY-03 Record [ADR 0033](adr/0033-personal-readiness.md). Keep deployment on hold pending capacity evidence and cost verification.
  - [x] Compare [continuous and scheduled Personal costs](runbooks/COSTS.md#personal-cost-reduction-comparison) with unchanged provider caps. Test weaker AUD, longer billing months and NAT.
  - [x] Owner selected continuous service with A$50 Google and A$10 Cloudflare within A$60 monthly. This supersedes prior GCP-02 and GCP-04 allocations. Updated offline alerts and forecasts.
  - [ ] Verify alert delivery, no-NAT OAuth routing and the A$50.13 stress case before approval.
- [x] READY-04 Implement Personal maintenance, connection draining and offline rollback controls. Hosted execution remains blocked.
  - [x] READY-04a Add [maintenance admission](runbooks/PERSONAL-MAINTENANCE.md) before SSR, static assets, callbacks and API guards. Verify fallback and configuration denials.
  - [x] READY-04b Drain requests before database pool teardown and bound shutdown.
  - [x] READY-04c Rehearse digest-bound replacement and rollback with protected access. Verify loopback recovery, existing sessions, revocation and a new write with its receipt.
  - [ ] GCP-11 hosted follow-up after READY-05. Prove independent admission, exclusive change ownership, old revision retirement, deadline handling and approved image rollback under actual traffic.
- [x] READY-05 Implement and test the private Cloudflare Worker and gateway offline.
  - [x] READY-05a Pin the Personal hostname, verify Access assertions and hold traffic independently of the application.
  - [x] READY-05b Implement the two fixed proxy hops and isolated invocation credentials.
  - [x] READY-05c Exercise integrated admission, callback, withdrawal and recovery.
  - [x] READY-05d Check the proposed federation and IAM policy offline and preserve canonical story redirects.
  - [ ] GCP-11 hosted follow-up. Verify actual Access revocation, federation entitlement and claims, denied direct invocation, gateway VPC routing, OAuth egress, cookies and cost against the approved forecast.
- [x] READY-06 Complete independent monitoring, retention, replay limits and alert delivery design.
  - [x] READY-06a Bound replay and retention. Rehearse concurrent claims, pruning, denial and abandoned owners on PostgreSQL 17.
  - [x] READY-06b Isolate snapshot reads and qualify failure and deadline handling.
  - [x] READY-06c Detect missing, failed and stale samples independently of application traffic.
  - [x] READY-06d Exercise alert delivery, partial failure, acknowledgement and recovery offline.
  - [ ] GCP-11 and GCP-13 hosted follow-up. Verify scheduler authentication, restricted grants, pool retirement, independent freshness, external receipts, backup coverage and cost under the [monitoring runbook](runbooks/OBSERVABILITY.md#ready-06b-independent-snapshot).
- [x] READY-07 Resolve ranking freshness without scheduled jobs.
  - [x] READY-07a Compute Personal Discussed scores at read time and preserve batch scoring in other profiles.
  - [x] READY-07b Derive Personal moderator burst flags from current votes and verify influence caps.
  - [x] READY-07c Invalidate reader caches transactionally after discussion changes and verify rollback.
  - [x] READY-07d Rehearse concurrent writers and an independent read-only client with ranking jobs disabled.
  - [ ] GCP-11 hosted follow-up. Verify [Personal ranking](runbooks/PROFILES.md#ready-07-personal-discussion-freshness) under representative load, role grants, reader refresh latency, storage and cost before invitations.
- [x] READY-08 Review execution privileges, protected state migration and recovery safeguards.
  - [x] READY-08a Check execution context, time-limited privilege review and separate writer scopes offline.
  - [x] READY-08b Bind protected seed inputs, locked source and create-only plan to independent review.
  - [x] READY-08c Rehearse empty-target migration and verified bootstrap handoff.
  - [x] READY-08d Verify interrupted seed and generation-safe recovery, including failure paths.
  - [ ] GCP-05/06 live follow-up under separate approval. Verify effective grants and hardening, actual project numbers, encrypted objects, locking, cross-root denial and a [protected recovery rehearsal](runbooks/GCP-BOOTSTRAP.md#ready-08d-recovery-and-interruptions).
- [x] READY-09 Run deployment preflight and mock plans including denial paths.
  - [x] READY-09a Use the Personal launch forecast, provider caps and stress case in the existing release preflight.
  - [x] READY-09b Rehearse combined Personal foundation and private hosting plans with explicit denial cases.
  - [x] READY-09c Validate deployment evidence and launch settings against the candidate and target.
  - [x] READY-09d Run a repeatable offline hold rehearsal and record remaining blockers.
  - [ ] Before hosting approval, resolve the Google stress overrun and rerun preflight with a clean candidate and reviewed private evidence.
- [x] READY-10 Produce the [foundation readiness report and separate approval process](runbooks/FOUNDATION.md).
  - [x] READY-10a Inventory the Personal foundation, exclusions and unresolved risks.
  - [x] READY-10b Bind a separate owner decision to the exact first seed.
  - [x] READY-10c Rehearse HOLD and publish the decision record.
  - [ ] Obtain a separate authenticated owner decision on a clean, reviewed GCP-05/06 seed before any creation. Provisioning remains on hold.
