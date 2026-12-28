# Identity provider review

Historical comparison only. [Better Auth operations](IDENTITY.md) supersede the earlier recommendation and benchmark configuration.

## AUTH-06 • Monthly planning in USD

Run `pnpm test:identity` and `node infra/identity/cost.mjs`. Model one active identity per seat and privileged MFA. The output is a floor. Add quoted usage, hosting, support, email, optional domains and maintenance time at your own hourly rate. Unknown charges are not assumed covered.

[Better Auth](https://www.better-auth.com/pricing) has no framework fee. [WorkOS](https://workos.com/pricing) includes AuthKit through one million active users with optional $99 domain. [Clerk](https://clerk.com/pricing) Pro starts at $20 monthly on annual billing. [Auth0](https://auth0.com/pricing) Essentials starts at $35 with MFA and scales with usage. [Identity Platform](https://cloud.google.com/identity-platform/pricing) includes 50,000 Tier 1 MAU. Standard Firebase lacks the required TOTP. Local uses fixtures. Reprice before adoption.

The cost regression checks personal, beta and production floors, local isolation, domain add-ons and operator time.

## AUTH-07 • Application grants

Migration 018 adds an empty privileged grant ledger. The session principal needs SELECT only on identity_grants. A separate operator records profile, SHA-256 of UTF-8 JSON.stringify([issuer, subject]), exact role and an accountable approved_by reference. Use the database default approval time. Never import provider roles automatically. Obtain a fresh token after approval. Revoke by setting revoked_at, retain the record and insert a new approval for reinstatement.

The API checks the intersection of the signed role and the current grant on exchange, bearer and cookie requests. Pre-approval tokens and legacy privileged cookies fail closed. Contributors still require profile admission. Run `pnpm test:db` and `pnpm test:community` with an isolated database after building.

## AUTH-08 • Better Auth

Run the API prototype tests with Vitest. The development-only Better Auth fixture uses a random ephemeral secret, memory database and disabled telemetry. It tests real email signup, session retrieval, sign-out and Google authorization URL generation. No callback or email is delivered. The [2FA plugin](https://www.better-auth.com/docs/plugins/2fa) needs explicit social-flow enforcement. Do not treat enrollment as a completed challenge.

## AUTH-09 • WorkOS

The [AuthKit session](https://workos.com/docs/authkit/sessions) verifier pins the issuer, client and a required custom per-surface audience. The fixture injects an RSA public key. The [MFA procedure](https://workos.com/docs/authkit/mfa) requires independent backend verification linked to the same session. Synthetic records model that result. Hosted JWT templates and challenge delivery remain unverified.

## AUTH-10 • Clerk

The [session token](https://clerk.com/docs/guides/sessions/session-tokens) prototype requires active status, exact azp origin, an explicit surface audience and fresh verification ages. Ages use the oldest second of each minute bucket. Missing second factor fails privileged access. Origin is weaker than a pinned OAuth client ID. Validate the custom token configuration before any adoption.

## AUTH-11 • Shared conformance

Run `pnpm --filter @footballfan/api exec vitest run src/auth` after building contracts. Tests exercise the three candidates with valid and mismatched approvals. Better Auth uses a seeded verified session, Clerk and WorkOS use locally signed credentials. The server lookup is simulated and must be keyed by issuer, subject, session and surface. No candidate is registered with the runtime.

## AUTH-12 • Social login, MFA and recovery

`pnpm test:identity` rejects federated-only and recovery-only privileged sign-ins. Better Auth tests capture an in-memory reset token, consume it once, reject replay and verify session revocation. The prototype challenge ceiling is five minutes. AUTH-18 additionally requires timestamped MFA evidence from the Action. Validate the actual provider’s recovery flow and MFA evidence before activation.

On suspected compromise revoke local grants and admission first. Invalidate provider sessions, rotate compromised factors, verify the owner independently and wait out the maximum 15-minute token window before any fresh approval. Never grant access solely from a recovered email.

## AUTH-13 • Native readiness

| Candidate                                                                                                                  | Android and iOS evaluation                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Auth0](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce)        | Separate native public clients with authorization code and PKCE. Current API intentionally refuses both.                    |
| WorkOS [Android](https://workos.com/docs/sdks/android) and [iOS](https://workos.com/blog/ios-sdk-authkit-sign-in-tutorial) | Evaluate separate client IDs plus server challenge binding.                                                                 |
| [Clerk](https://clerk.com/docs/reference/native-mobile/clerk)                                                              | Native SDK support needs a separate binding design because a web origin cannot establish app identity.                      |
| [Better Auth](https://better-auth.com/docs/integrations/expo)                                                              | Expo integration is insufficient evidence for native Swift and Kotlin. Validate deep links and session transfer separately. |
| [Firebase](https://firebase.google.com/docs/auth)                                                                          | Project-bound credentials still lack the required client isolation.                                                         |

Follow [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252). Use system browsers, verified app links, isolated redirects and platform secure storage. The signed iOS and Android negative tests run in auth0.test.ts. No mobile app was changed. Require device testing of callback mismatch, logout and recovery before adding any client ID.

## AUTH-14 • Data lifecycle

The ledger stores a stable pseudonymous digest, approval reference, role, profile and timestamps. The digest is linkable personal data. Never log raw subjects, email addresses, secrets, recovery codes or tokens. Keep the existing session retention and separately review grant history retention with the operator.

| Option      | Data and exit requirements                                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Better Auth | Control database and backup locations. Inventory external social providers, mail, MFA secrets and backups. Export only approved identity mappings. |
| Auth0       | Confirm actual tenant region, support and backup boundaries. Validate export and deletion with the tenant operator.                                |
| WorkOS      | Obtain AuthKit processing locations, subprocessor and deletion evidence, including organization memberships.                                       |
| Clerk       | Obtain user and session location, export and deletion evidence, including linked accounts.                                                         |
| Google      | Confirm identity storage separately from the database region and reconcile both project identities.                                                |

Residency remains unverified for every hosted service. Before migration require an audited old-to-new subject mapping and fresh approvals. Never copy password hashes, MFA seeds or grants by default. Before closure revoke sessions and grants, close local membership, request provider deletion and track backup expiry. Verify the closure tombstone remains effective after restore. `pnpm test:community` checks closed editorial users lose cookie, bearer and new exchange access even with a grant. Hosted deletion and export are still pending.

## AUTH-15 • Operations

For Better Auth the platform operator owns patching, mail abuse controls, secret rotation, database recovery and MFA recovery. For Auth0, Clerk, WorkOS and Google the operator still owns SDK updates, callback settings, key rotation drills, account support and provider escalation. Review dependency alerts on each update and run `pnpm security:deps` plus `pnpm test:security`.

The Auth0 outage test refuses an uncached key when discovery fails. During a disruption keep private access closed to new unverified logins, monitor aggregate failures without credentials, allow no local fallback, and check existing sessions against local revocations. Overlap keys for the cache window, verify with a synthetic login and run the denial suite before reopening. Escalate prolonged dependency outages through the incident process.

## AUTH-16 • Local measurements

Run `pnpm benchmark:identity` (Node 22). One local run, 25 warmups and 500 sequential contributor verifications per adapter, produced these observations.

| Fixture                         | p50 µs | p95 µs | CPU ms total | Heap change KiB |
| ------------------------------- | -----: | -----: | -----------: | --------------: |
| Better Auth memory session      |     86 |    162 |         99.2 |           -8194 |
| WorkOS RSA                      |     37 |     54 |         25.3 |            1016 |
| Clerk RSA                       |     37 |     49 |         24.1 |             893 |
| Google RSA with simulated Admin |     36 |     49 |         28.7 |            -526 |
| Auth0 cached JWKS               |     35 |     52 |         34.2 |             594 |

Heap deltas include garbage collection. These are different code paths with no network, database, password hashing, user interaction or hosted MFA. Use as a reproducibility check only. No inference about hosted latency, throughput or resident memory is warranted.

## AUTH-17 • Decision

[ADR 0031](../adr/0031-identity-reassessment.md) retains Auth0 conditionally. Runtime tests ensure other vendor environment variables cannot enable sign-in and partial Auth0 settings fail closed.

## AUTH-18 • Managed runtime cutover

Keep Auth0. No provider switch or identity migration is required. The old privileged path accepting a role and boolean MFA alone is retired. The post-login Action now emits a separate MFA completion timestamp. The API caps privilege at the earlier of token expiry or 15 minutes after the factor and checks local approval against that timestamp. Pre-migration privileged cookies have no authentication time and are refused. The approved SPA client, audiences and existing ownership keys are unchanged.

After `pnpm check`, CI verifies the compiled API contains the runtime and excludes the prototype directory. Better Auth is development-only. Run `pnpm test:identity`, `pnpm test:community`, `pnpm test:community:browser`, `pnpm test:editorial` and `pnpm test:portability` serially using an isolated test database. Exercise incorrect role and profile, revoked moderator, legacy administrator session, closed editor, stale and missing MFA. See [rollout and rollback](../adr/0031-identity-reassessment.md).
