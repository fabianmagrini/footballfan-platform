# Private reading for invited friends

[ADR 0026](../adr/0026-private-reader.md) records the decision. This is an offline implementation. No infrastructure, tenant, membership or DNS changes are authorized here.

## PRE-04a · Invite and withdraw

1. Follow the [identity runbook](IDENTITY.md) through migration 020. Use the operator invitation procedure and share the private origin and code through trusted channels. Pending invitations expire after 24 hours. Personal allows 25 active seats.
2. Confirm the exact assigned issuer and subject in actor_links. Bind the selected profile and SHA-256 of the UTF-8 JSON actor tuple as parameters for withdrawal.

```sql
-- Withdrawal, executed separately with profile and subject hash.
UPDATE profile_members SET revoked_at = now()
WHERE profile = $1 AND subject_hash = $2 AND revoked_at IS NULL
RETURNING revoked_at;
```

Confirm one affected row. Suspend the link and clear active sessions and staff grants under operator control. Verify denial immediately. Already delivered material cannot be recalled.

## PRE-04b · Protect the origin

Use the production web entrypoint with matching explicit FF_PROFILE values on web and API (personal, beta or production), FF_LOCAL_API=true and API_ORIGIN=http://127.0.0.1:3001. Keep the API isolated in the same network namespace. Only the exact GET readiness probe is allowed from outside loopback. Keep private ingress and IAM restrictions. Do not expose development servers, preview, a direct API route or an alternate origin. Missing profile selects local fixtures and is unsafe for hosting.

Only identity start, Google callback, device revocation, built JS and CSS, GET /sign-in, GET /api/v1/auth/config and POST or DELETE /api/v1/auth/reader bootstrap access. Every other dynamic request requires a successful loopback reader check. Missing or revoked sessions redirect page requests to /sign-in and deny API calls with 401 or 403. Backend errors fail closed. Never cache dynamic responses or allow a proxy to supply trusted identity headers. Disable indexing at the edge too.

## PRE-04c · Reader journey

Select **Continue with Google**. Provide the invitation on first use. The reader requires a secure parent and a separate reader cookie for up to 15 minutes. Participation and editorial actions require separate proofs. **Leave private site** invalidates the current parent. **Sign out all devices** revokes all parents. On shared devices also sign out of Google and close the browser.

## PRE-04d · Verification and rollback

Run `pnpm check`, `pnpm test:identity` and `pnpm test:hosting`. With disposable loopback PostgreSQL run `pnpm test:db`, `pnpm test:community`, `pnpm test:community:browser` and `pnpm test:portability`. The last exercise uses a synthetic session against the built server, checks an authenticated release probe and repeats denial after revocation. Browser tests use a mock issuer. Run `pnpm test:e2e` for local fixture regression.

Before hosted use verify private network reachability, real provider claims, TLS, Google callback, Secure cookie handling, denial from a fresh browser, expiry and emergency revocation. Supply a short-lived invited session through a protected request adapter for private release probes. Default anonymous probes must fail. Keep promotion blocked until that integration is qualified. Never print cookies or put them in URLs. If access fails, stop traffic, revoke sessions and restore a previously qualified private build. Never switch to local mode to recover.
