# Private reading for invited friends

[ADR 0026](../adr/0026-private-reader.md) records the decision. This is an offline implementation. No infrastructure, tenant, membership or DNS changes are authorized here.

## PRE-04a · Invite and withdraw

1. After approval, use the [identity runbook](IDENTITY.md) and all migrations through 018, including membership (014), sessions (015) and privileged grants (018). Disable public registration. Verify the intended person and their exact Auth0 tenant issuer and immutable subject through a trusted channel. Give a friend only the contributor role. Operators also need a community role and seat to enter the site. Editorial work requires separate authorization.
2. With a restricted operator identity, bind the selected profile, SHA-256 lowercase hex of the UTF-8 bytes of `JSON.stringify([issuer, subject])` and an accountable approver reference as parameters to the first statement. Preserve the issuer's final slash. Never match on email or use an invitation URL as a credential. Keep identifiers and tokens out of logs. An existing row requires review.
3. Share the approved private HTTPS origin only after network access has been arranged. The first successful login activates a seat under the [profile cap](PROFILES.md). Personal allows 25 active members. Neither a pending grant nor a full profile grants access by itself.

```sql
INSERT INTO profile_members(profile, subject_hash, approved_by)
VALUES ($1, $2, $3) RETURNING approved_at;

-- Withdrawal, executed separately with profile and subject hash.
UPDATE profile_members SET revoked_at = now()
WHERE profile = $1 AND subject_hash = $2 AND revoked_at IS NULL
RETURNING revoked_at;
```

For staff suspension also revoke every applicable identity_grants row. See [authorization boundaries](../architecture/AUTHENTICATION.md). For withdrawal confirm exactly one affected row. Delete affected browser sessions with the session operator identity using the exact issuer, subject and profile. Block the identity at the provider for suspension. Verify the next request fails. Already delivered material cannot be recalled. Before granting access again, remove old sessions, wait for previous bearer tokens to expire, review closure and record fresh approval with activation reset. Never give the runtime permission to approve grants.

## PRE-04b · Protect the origin

Use the production web entrypoint with matching explicit FF_PROFILE values on web and API (personal, beta or production), FF_LOCAL_API=true and API_ORIGIN=http://127.0.0.1:3001. Keep the API isolated in the same network namespace. Only the exact GET readiness probe is allowed from outside loopback. Keep private ingress and IAM restrictions. Do not expose development servers, preview, a direct API route or an alternate origin. Missing profile selects local fixtures and is unsafe for hosting.

Only built JS and CSS, GET /sign-in, GET /api/v1/auth/config and POST or DELETE /api/v1/auth/reader bootstrap access. Every other dynamic request requires a successful loopback reader check. Missing or revoked sessions redirect page requests to /sign-in and deny API calls with 401 or 403. Backend errors fail closed. Never cache dynamic responses or allow a proxy to supply trusted identity headers. Disable indexing at the edge too.

## PRE-04c · Reader journey

Select **Sign in to read** and complete the Auth0 popup. The browser exchanges a community token with PKCE and receives a Secure HttpOnly SameSite=Strict host cookie. Access lasts up to 15 minutes from token issuance. Participation and editorial actions still need their own login and proof. **Leave private site** revokes this reader session. Provider SSO and other sessions remain independent. On shared devices sign out of all surfaces and the provider, then close the browser. A visible tab checks access on reader refresh, focus and periodic version requests. Denial returns it to sign-in.

## PRE-04d · Verification and rollback

Run `pnpm check`, `pnpm test:identity` and `pnpm test:hosting`. With disposable loopback PostgreSQL run `pnpm test:db`, `pnpm test:community`, `pnpm test:community:browser` and `pnpm test:portability`. The last exercise uses a synthetic session against the built server, checks an authenticated release probe and repeats denial after revocation. Browser tests use a mock issuer. Run `pnpm test:e2e` for local fixture regression.

Before hosted use verify private network reachability, real provider claims, TLS, popup callback, Secure cookie handling, denial from a fresh browser, expiry and emergency revocation. Supply a short-lived invited session through a protected request adapter for private release probes. Default anonymous probes must fail. Keep promotion blocked until that integration is qualified. Never print cookies or put them in URLs. If access fails, stop traffic, revoke sessions and restore a previously qualified private build. Never switch to local mode to recover.
