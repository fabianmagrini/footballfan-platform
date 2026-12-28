# Authentication evaluation

Historical comparison only. [Better Auth operations](IDENTITY.md) supersede the earlier recommendation and benchmark configuration.

## AUTH-01 • Personal economics

For 25 distinct monthly users signing in with Google, all three fit the published base allowances. Count separate tenant identities separately. These are planning thresholds, excluding taxes, messaging, support and paid security features. Recheck terms before purchase.

| Candidate                                                               | Base usage                                                            | Privileged users                                                                                   |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [Auth0](https://auth0.com/faq)                                          | Free up to 25,000 MAU. B2C Essentials starts at US$35/month.          | Confirm actual MFA, Actions and RBAC entitlements before budgeting.                                |
| [Firebase Authentication](https://firebase.google.com/docs/auth)        | Standard social sign-in at no charge subject to quotas                | Requires upgrade for managed TOTP and tenant isolation.                                            |
| [Identity Platform](https://cloud.google.com/identity-platform/pricing) | First 50,000 Tier 1 MAU free on Blaze. Next 50,000 at US$0.0055 each. | [TOTP](https://firebase.google.com/docs/auth/web/totp-mfa) requires verified email and enrollment. |

Use the built-in Google provider. Generic OIDC, SAML and SMS have different rates. Upgraded Spark has a daily limit of 3,000 active users. Run `pnpm test:identity` to check the planning assumptions. No calculated figure authorizes spending.

Build contracts first on a fresh checkout. The test checks the Personal cap against the published allowances, not vendor billing.

## AUTH-02 • Verification boundary

The runtime factory exposes only public settings to the browser. Each adapter verifies its own credential and supplies an issuer namespace and session binding. Shared policy validates the role, verified status and MFA. Sessions reject direct bearer use unless enabled by the adapter. Admission and ownership stay in FootballFan. Run `pnpm --filter @footballfan/api test` for the signed Auth0 regression suite.

## AUTH-03 • Isolated Google prototype

Use `infra/identity/google-login.mjs` with a dedicated modular Firebase Auth instance, the SDK namespace, expected project ID, code prompt and an isolated exchange callback. The popup uses memory persistence and signs out on exit. Only enrolled TOTP is supported for challenges. Never send these tokens to the deployed Auth0 endpoint.

The API prototype takes two distinct project IDs and their respective Admin Auth objects. Select the surface server-side, mapping reader to community. Admin [ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens) with revocation checking precedes checks of project, issuer, Google connection, verified email and server-assigned footballfan_role. Reject tenant tokens. Limit sessions to 15 minutes from [auth_time](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.decodedidtoken), including after refresh. The session client field records the project namespace only.

Run `pnpm test:identity` and `pnpm --filter @footballfan/api test`. SDK doubles and local RSA fixtures exercise both sides. No SDK dependency, live popup, enrollment or production route is installed.

## AUTH-04 • Parity results

| Control                   | Auth0                                       | Google prototype                                                                           |
| ------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Issuer, signature, expiry | Local JWKS and signed access tokens         | Local RSA fixture and simulated Admin revocation                                           |
| Surface isolation         | Two API audiences and approved azp          | Two projects, no equivalent client proof                                                   |
| Roles                     | RBAC Action, verified email, privileged MFA | Server role, verified email, assumed TOTP claim for moderators, editors and administrators |
| Private access            | HTTP and database regression suite          | Shared exchange denies uninvited users, activates grants and checks revoked readers        |
| Sessions                  | Scoped cookies and optional API bearer      | Same origin, proof, logout and expiry tests. Exchange only                                 |

Run `pnpm test:db` against an isolated TEST_DATABASE_URL after building. Run `pnpm test:community`, `pnpm test:community:browser` and `pnpm test:editorial` for the existing runtime. The synthetic tests cannot confirm actual factor claim values, provider outage behavior or enrollment. Provider revocation at exchange does not invalidate an existing local session immediately. Reader membership is checked on each read.

## AUTH-05 • Runtime decision

[ADR 0030](../adr/0030-identity-selection.md) retains Auth0. The runtime test verifies that a Google project alone cannot enable hosted access and that only public Auth0 settings reach the browser. After `pnpm check`, verify that apps/api/dist/auth/prototype/google.js is absent.
