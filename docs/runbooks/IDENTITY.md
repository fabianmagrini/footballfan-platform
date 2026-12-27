# Authentication

## PRE-03a • Provider selection

See [ADR 0025](../adr/0025-authentication.md). Auth0 is optional and disabled by default. Use the standard regional Auth0 tenant issuer including the final slash and a single public SPA client. The provider must issue RS256 JWT access tokens for footballfan-community and footballfan-editorial separately. Set both API lifetimes to 900 seconds. Register the exact HTTPS reader origin and /sign-in popup callback. Use authorization code with PKCE, disable public sign-up and never distribute a client secret.

Review infra/identity/post-login.cjs before any deployment. Enable API RBAC, assign exactly one role per requested surface, and enforce MFA before the claim action for moderators, editors and administrators. The [post-login event](https://auth0.com/docs/actions/reference/post-login/post-login-event-object) must contain a completed MFA method with a parseable timestamp in the last 15 minutes. Deploy the updated Action before allowing traffic. The API rejects privileged tokens without the namespaced mfa_at timestamp and limits the session from factor completion. Approval must predate the factor. The action refuses missing evidence and ignores user metadata. Test with pnpm test:identity after building contracts. No tenant is required.

## PRE-03b • API and sessions

Apply additive migrations through 018 with the migration identity. SESSION_DATABASE_URL needs only SELECT, INSERT and DELETE on browser_sessions and SELECT on identity_grants and SELECT(subject_hash) on closed_accounts. Privileged roles require a matching local grant before token issuance. See [grant procedures](AUTH-REVIEW.md). WEB_ORIGIN must be the exact HTTPS origin without a trailing slash. Set FF_AUTH0_ISSUER and FF_AUTH0_CLIENT_ID together. The API derives the tenant JWKS endpoint and never accepts a caller-selected key URL. Publish overlapping signing keys before retiring old keys and allow for the five-minute key cache.

A verified bearer can call its own API or POST /api/v1/auth/community or /api/v1/auth/editorial from the configured origin. The response issues a Secure HttpOnly SameSite=Strict host cookie and a separate proof for X-FF-Session. PostgreSQL stores only their joint digest, identity, role, scope and expiry. Each session ends by token expiration or 15 minutes from issue, whichever comes first. Community and editorial cookie requests always need the matching proof and mutations require the configured Origin. DELETE the same endpoint to revoke. Community access rechecks closure, grants and seat limits on each request. Role changes at the provider may take up to 15 minutes to propagate. For immediate suspension revoke the grant and delete affected sessions, and block affected provider access until existing bearer tokens expire. Expired rows are purged on issuance. Schedule deletion of expired rows during inactive periods under the retention policy.

The existing community actor remains JSON.stringify([issuer, sub]). Managed editorial audit entries use this tuple too. Do not silently match previous subject-only records or migrate accounts by email. Unconfigured cloud profiles refuse protected requests. Use pnpm test:community against disposable PostgreSQL and pnpm test:hosting for proxy isolation.

## PRE-03c • Browser integration

Community discussions and Following request the community audience. Editorial requests its separate audience. Each screen reads public configuration from GET /api/v1/auth/config. Only local mode shows fixture token inputs. Never place secrets in VITE variables. The popup returns to /sign-in. The client exchanges its access token once, clears the temporary OIDC user and keeps the returned proof only in component memory. Reauthenticate after reloading or leaving the screen. Opening another session for the same surface replaces that browser cookie. Sign out revokes the active FootballFan session only. Provider SSO and other devices remain separate.

[Private reading](PRIVATE-ACCESS.md) has a dedicated cookie and requires an invitation before these action flows. For community and editorial actions the same-origin sidecar forwards the Origin header and only the two allowlisted session cookies on requests with the proof header. Session cookies are accepted only on their own successful login and logout responses. Never cache private endpoints, log callback parameters or capture authenticated browser traces. The public client must be able to fetch discovery and token endpoints from the exact reader origin.

## PRE-03d • Qualification and rollback

### Offline checks

1. Run `pnpm check` and `pnpm test:identity` for the Action, signed JWT fixtures, tenant and client validation, MFA denial and browser exchange tests.
2. Set TEST_DATABASE_URL to disposable loopback PostgreSQL 17. Run `pnpm test:db`, `pnpm test:community`, `pnpm test:community:browser` and `pnpm test:editorial`. The API suite intercepts JWKS retrieval, verifies local RS256 signatures and uses real PostgreSQL sessions. Browser tests intercept provider discovery, redirects, token exchange and session endpoints. They exercise the actual PKCE client on Chromium, Firefox and WebKit. Browser and API tests are separate. Neither authenticates against a live tenant.
3. Run `pnpm test:hosting` and `bash infra/hosting/check.sh`. The optional GCP auth0 input in infra/hosting/gcp/identity.tf defaults to null. The mock uses a public issuer and client ID plus numbered secret versions for ff-session-db, ff-community-db and ff-editor-db. No private values belong in state. Only the API receives these settings. No tenant, credentials or ingress are created by the integration.

### Before any hosted rehearsal

- Obtain separate approval for tenant, cost, residency and infrastructure. Use a non-local FF_PROFILE, isolated database and private access path. Confirm precise WEB_ORIGIN, /sign-in callback, allowed web origins, CORS and connection policies. For GCP the configured reader origin is https://staging.footballfan.com.au. Preview hosts are excluded.
- Require separate least-privilege SESSION_DATABASE_URL, COMMUNITY_DATABASE_URL and EDITOR_DATABASE_URL connections to the same migrated database. Verify TLS and budget two extra connections per API instance. Restrict public configuration to issuer and client ID. Check secret redaction and prevent proxy or identity logs from retaining credentials.
- Use the default Auth0 access token dialect with azp bound to the approved SPA client. Mobile client IDs are not enabled by this increment. Verify both API identifiers, RS256, local grant hashes, custom claims and actual MFA evidence. Check expiry, revoked membership, blocked sign-up, cookie stripping, logout, issuer outage, signing-key overlap and account closure. Record results without tokens, cookie values or user identifiers.
- Confirm an unapproved reader cannot gain access through direct API calls. PRE-04 controls private site ingress independently of sign-in. Leave hosted use blocked until this evidence and the grant, billing and recovery reviews are complete.

### Rollback

Restrict ingress and stop issuing sessions. Remove the optional provider settings together while retaining the named cloud profile. Hosted protected endpoints then fail closed. Invalidate outstanding sessions for the affected issuer and profile under operator approval before re-enabling. Keep migration 015 and existing audit identities. Preserve public read paths and verify denial before reopening. Never restore fixture authentication on a hosted project.

See [the offline comparison](IDENTITY-EVALUATION.md) and [ADR 0030](../adr/0030-identity-selection.md) before changing providers.
