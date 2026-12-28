# Threat model

## Assets and trust boundaries

Protect source licences, editorial integrity, account ownership, confidential reports, signing material, availability and cost. Treat browser, feed, provider and model input as untrusted. Separate private web ingress, API, database roles, job identities and release authority. The local fixture configuration grants no hosted assurance.

| Threat                                           | Boundary and implemented control                                                                         | Offline evidence                                        | Residual exposure and responsible role                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Stolen session or forged request                 | Exact origin on browser mutations, secure host cookies, separate proof for action sessions, short expiry | `pnpm test:community`                                   | XSS can act through an open tab. Security reviews CSP and hosted cookies                 |
| Cross-client replay                              | Issuer, audience, client and signature checks. No mobile clients approved                                | [API tests](../apps/api/src/auth/managed.test.ts)       | Identity operator rehearses key overlap and outage                                       |
| Privilege escalation                             | Verified email, recent MFA and local approval predating the factor. Recheck grants and closure           | [HTTP suite](../apps/api/scripts/community-test.mjs)    | Identity operator checks live timestamp and recovery behaviour                           |
| Private content disclosure                       | Admission and active seat checks protect hosted reader. Loopback sidecar isolates API                    | `pnpm test:portability`                                 | Platform owner tests direct origin and proxy bypass denial                               |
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
