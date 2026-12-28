# Native client integration

FootballFan-Android and FootballFan-iOS are prospective consumers of the [HTTP boundary](API.md). No native client ID is approved. The browser client, Google callback, host cookies and action proof are web-specific. Never copy an SPA client identity or ship a client secret in a mobile app.

| Review                   | Android                                                  | iOS                                                                |
| ------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------ |
| Proposed sign-in handoff | System browser and verified App Links                    | System authentication session and Universal Links                  |
| Credential handling      | Keystore-backed protection                               | Keychain protection                                                |
| Negative tests           | Wrong package, redirect, issuer, audience or stale state | Wrong associated domain, redirect, issuer, audience or stale state |

Before enabling either platform review a dedicated public client with PKCE, explicit API client allowlist, membership revocation and device logout. Require a design for private reader admission and staff MFA before granting equivalent scopes. Do not automatically join identities by email.

Test interrupted callbacks, replay, offline expiry, account closure and version reconciliation on devices. Ensure unavailable stories disappear after reconnect. [Current denial tests](../../apps/api/src/auth/managed.test.ts) verify unapproved client IDs fail. See [candidate assessment](../runbooks/AUTH-REVIEW.md) for open provider questions.
