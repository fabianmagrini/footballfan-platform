# Threat model

## Assets and trust boundaries

Protect source licences, editorial integrity, account ownership, confidential reports, signing material, availability and cost. Treat browser, feed, provider and model input as untrusted. Separate private web ingress, API, database roles, job identities and release authority. The local fixture configuration grants no hosted assurance. Anyone with local access can request a fictional role, including administrator. Keep demo ports private. The demo launcher accepts only an isolated loopback cluster, rejects hosted settings and uses exact localhost origin checks. Its simulated provider and role assignment are confined to scripts excluded from release images. Never use real identities, credentials or private content in this database.

| Threat                                           | Boundary and implemented control                                                                         | Offline evidence                                        | Residual exposure and responsible role                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Stolen session or forged request                 | Exact origin on browser mutations, secure host cookies, separate proof for action sessions, short expiry | `pnpm test:community`                                   | XSS can act through an open tab. Security reviews CSP and hosted cookies                 |
| Cross-client replay                              | Origin, parent binding and separate action proofs. No mobile clients approved                            | [API tests](../apps/api/src/auth/managed.test.ts)       | Identity operator rehearses key overlap and outage                                       |
| Privilege escalation                             | Verified email, recent MFA and local approval predating the factor. Recheck grants and closure           | [HTTP suite](../apps/api/scripts/community-test.mjs)    | Identity operator checks live timestamp and recovery behaviour                           |
| Private content disclosure                       | Admission and active seat checks protect hosted reader. Loopback sidecar isolates API                    | `pnpm test:portability`                                 | Platform owner tests direct origin and proxy bypass denial                               |
| Probe exposes private data                       | Direct Personal GET /api/v1/health returns process status only. Preserve exact readiness access          | [Guard tests](../apps/api/src/sidecar.test.ts)          | Platform owner verifies internal ingress and reviews readiness callers                   |
| Capacity error disclosure or duplicate writes    | Personal tracks completed transactions. Panel retries reuse keys only on receipt-backed routes           | [Capacity tests](../apps/api/src/db/capacity.test.ts)   | Rehearse restricted operator checks for factor and device changes                        |
| Vote replay, harassment and ownership violations | Actor keys, idempotent votes, owner checks, restricted reports and action history                        | `pnpm test:community:browser`                           | Moderation lead reviews coordinated abuse and response times                             |
| SSRF and malicious feed                          | Approved HTTPS destination, pinned public address, redirect refusal and bounded parsing                  | [Transport tests](../apps/worker/src/transport.test.ts) | Platform owner verifies egress isolation                                                 |
| Rights loss or stale correction                  | Publication checks, reader version rotation and withdrawal                                               | `pnpm test:incidents`                                   | Editorial lead handles offline copies and licence changes                                |
| Prompt injection or invented claims              | Evidence IDs, deterministic checks, private proposals and manual publication                             | `pnpm test:ai`                                          | Editorial lead qualifies any external provider separately                                |
| Database disclosure or loss                      | Scoped access, TLS requirements and isolated restore exercises                                           | `pnpm test:recovery`                                    | Database operator proves live least privilege and recovery                               |
| Build or credential compromise                   | Pinned dependencies, scans, immutable candidates, federation claim checks and approval binding           | `pnpm test:security` and `pnpm test:release`            | Release owner verifies live trust rules. Sole-owner approval limits separation of duties |
| Telemetry leakage and excess cost                | Restricted signals, profile budgets and reversible spending hold                                         | `pnpm test:observability` and `pnpm test:profiles`      | Operations checks destination access and residual charges                                |

## Incident handling

Use [operations](runbooks/OPERATIONS.md) to contain, verify and record events. Revoke affected local grants, invalidate sessions and block compromised provider identities. A membership withdrawal alone does not revoke an editorial grant. For publication incidents withdraw the revision, check aliases and verify the new reader version. Preserve restricted evidence outside Git.

Update this register when trust boundaries, identity claims, storage, external processing or promotion controls change. Link each new mitigation to a denial test and assign the hosted verification to a role.

## Better Auth transition

Treat a Google callback as untrusted until the fixed client, state, redirect, verified recipient and one-time invitation are checked. Isolate OAuth cookies from ordinary API routes. Deny actor binding by email, factor replay, enrollment as privilege, and stale child sessions after primary logout. Test simultaneous redemptions and factor challenges against PostgreSQL. Security owns recovery evidence. No native clients, public signup or automatic fallback. See [ADR 0032](adr/0032-better-auth.md).

## Personal rollout pressure

A saturated database can interrupt authorization, revocation and monitoring. Keep protected access independent, fail closed during uncertain writes and block invitations until [capacity and recovery gates](adr/0033-personal-readiness.md) pass. A configured ceiling or a successful local drill alone provides insufficient evidence.

## Stale revisions and rollback

An older revision can reconnect or accept a late callback after traffic shifts. Hold admission outside the revision, never accept a maintenance override from a client and require independent session retirement evidence. Fail closed on missing monitoring, unconfirmed writes, stale release scans or mismatched change IDs. Follow the [maintenance runbook](runbooks/PERSONAL-MAINTENANCE.md) for recovery. Hosted fencing remains open.

## Personal proxy boundary

Treat every forwarded host, bearer credential, Access email, cookie and redirect as untrusted. The [Worker and gateway](runbooks/PERSONAL-MAINTENANCE.md#ready-05a-worker-admission) validate Access at the edge, rebuild headers, restrict destinations and avoid dynamic caching. Signed tokens may remain valid until expiry. Enforce revocation at Access and independently check the reader on every protected request. A compromised Worker or extra IAM invoker can bypass edge policy. Require independent negative tests of IAM, internal ingress and application authorization before hosting.

## Independent monitor

A spoofed scheduler request can reserve a minute and suppress monitoring. Authenticate outside the handler, bind the reviewed job and audience and enforce time again under the database guard. Use distinct non-owner identities for reading, coordination and reconciliation. A leaked coordinator must have no table writes, cleanup privileges or operational data grants. Never log owner tokens. Inspect effective grants including inherited access. Deny an untrusted search path.

The [observer](runbooks/OBSERVABILITY.md#ready-06c-independent-freshness) must remain available through app, database and export outages. Reject future timestamps and mismatched delivery receipts. Treat monitor failure, a missing destination or absent acknowledgement as unresolved. Keep personal data, queries, incident text and credentials out of notifications.

## Personal discussion freshness

Treat coordinated votes as an abuse signal for moderator review. Never expose actor IDs, burst flags or internal scores in feed payloads. Count distinct contributors only across visible comments. Live aggregation still requires story approval, evidence and source permissions. The Personal reader needs the comment author key for distinct counting and activity timestamps for scoring. Review column access and the community writer's ability to update the reader token under READY-08. Exclude comment text, reports and unrelated identity records from new grants. An aggregation failure must surface as unavailable. Never substitute a stale projection.

## Personal Terraform execution

A substituted saved plan, credential override, shared state writer or stale recovery receipt can redirect changes or erase state history. Keep inputs, binary plans, JSON renderings, backend metadata and state outside the checkout. Verify independently protected receipts, operator identity and effective permission scope. Do not log provider responses or private evidence. Treat operator attestations as claims until checked against trusted records.

The [offline gate](runbooks/GCP-BOOTSTRAP.md#offline-review-command) checks local artifacts at one instant. Keep the working directory exclusive and recheck unchanged inputs immediately before any separately approved action. Only the storage service can enforce conditional writes. Object administration permits destructive changes. Preserve independent encrypted copies and recovery access to every required key version. Emergency restoration never grants authority to apply a resource plan.

## READY-09 Deployment preflight

Treat rehearsal output as untrusted for deployment. Reject mismatched candidate or backend evidence, drift and unknown required control values. Artifact hashes detect mismatches but cannot authenticate a replacement bundle. Independently verify signatures, plan provenance and the JSON export against the saved plan before approval. See the [preflight runbook](runbooks/PREFLIGHT.md).

### Personal offline evidence

A fabricated snapshot, missing inventory or stale access receipt can misrepresent readiness. The [prerequisite checker](runbooks/FOUNDATION.md#gcp-05d-prerequisite-checks) accepts strict local records, suppresses private values and always holds. The operator must authenticate originals, verify coverage and independently confirm removal. Keep synthetic report inputs private. Even aggregate metrics can identify individuals in small groups. The [incident simulator](runbooks/FOUNDATION.md#gcp-05d-offline-rehearsals) has no delivery, IAM or approval authority. Existing release controls remain mandatory.
