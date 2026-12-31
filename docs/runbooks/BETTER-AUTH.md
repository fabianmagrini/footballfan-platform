# Better Auth implementation evidence

## AUTH-19

Baseline cf26601. Inventory with git grep -il auth0 and the [plan](../BETTER-AUTH-PLAN.md). Review API runtime, sessions, guards, web popup and proxy, operator scripts, GCP identity secrets and mock plans, identity contracts, cost model and release receipts. The current provider uses issuer and subject tuples, hashed membership and grants and three scoped cookies. Preserve actor keys through mapping. Inventory live seats, grants, OAuth clients and secrets privately before any switch. Counts are unknown. No credentials inspected.

Run `pnpm test:identity`, API auth tests and `pnpm benchmark:identity`. Baseline bundle 186242 compressed JS bytes, historical connection floors 48, 129 and 582. See [measurements](AUTH-REVIEW.md). Never replace live measurements with fixtures. The first owner needs independent approval, verified invitation and factor setup. Recovery suspends access before re-verification.

## AUTH-20

Run the API social.test.ts fixture. It uses real Better Auth state, callback, passwordless TOTP enrollment and session rotation with simulated Google responses. Bad state, replay and invalid factors are denied. The SDK does not establish FootballFan privileges. Require a separate server step-up and shared replay ledger before granting staff access.

## AUTH-21

Run pool.test.ts against disposable PostgreSQL. Use a dedicated pg pool with explicit search path, validated endpoint and bounded checkout. Allocate one identity connection and one application session connection per instance from the existing two, within the [current connection floors](PRIVATE-SQL.md#capacity-and-validation). Verify throughput and restricted grants before activation. Better Auth generated six tables with database rate limiting. Only the migration operator may create tables.

## AUTH-22

Migration 019 installs the reviewed Better Auth 1.7.32 tables under ff_identity for public and a suffixed schema for isolated fixtures. Apply as the database migration owner only. Keep actor_links unique in both directions. Verify repeat migration and collision rejection with links.test.ts. Never regenerate SQL at runtime.

## AUTH-23

The operator-only invite function creates a pending seat and returns a 24-hour random secret once. Deliver privately outside logs. Store a token digest and salted recipient digest. Pass only the digest in server-generated OAuth state. Check verified recipient before creation and revalidate atomically after creation. Concurrent redemption, recipient mismatch and expiry are exercised by links.test.ts. An interrupted callback with no link grants no access. Reconcile orphaned identities under operator review.

## AUTH-24

Before bootstrapping, independently identify the owner and invite them as an ordinary member. A restricted operator then approves the exact actor digest and one role per staff surface. Never choose an administrator by signup order. Multiple editorial grants deny access. Reader login stays unprivileged. links.test.ts exercises all roles, conflicting roles, closure and revocation.

## AUTH-25

The managed service is staged behind an unregistered API boundary until cutover. It builds OAuth state from a server-only invitation digest, denies unverified creation, drops stored Google credentials and disables automatic linking. Use managed.test.ts against PostgreSQL for signup denial, verified invitation, session creation and credential inspection. Supply all four identity settings or none. Keep private TLS and production secrets server-side.

## AUTH-26

Operator-only ticketFor issues five-minute factor setup authority for an independently verified user. Enroll during a fresh session, confirm once and use the next authenticator code for staff login. Never share a seed. Limit attempts to five per five minutes. Record keyed replay proofs for three minutes and purge obsolete entries. On loss suspend first, revoke all parent sessions and remove the lost factor under dual verification. Check the user is still authorized before restoring the link, require fresh enrollment and approve each role again. No email recovery bypass. Run managed.test.ts for rotation, replay and suspension.

## AUTH-27

The new Scope service checks the active parent on every request, rechecks local admission and exact role, rejects duplicate cookies and legacy bearer headers and limits privilege to fresh factor evidence. Leaving a surface removes only its receipt. Leaving private reading signs out the parent, while revokeAll invalidates every session. PostgreSQL managed.test.ts verifies rotation, origin, bearer denial, scope and logout.

## AUTH-28

The sidecar permits only exact identity routes. Redirects are manual for the Google callback only and restricted to two local outcomes. Relay host-only secure Better Auth cookies separately. No new general-purpose plugin proxy. Run pnpm test:hosting. Vite continues to use its existing API proxy for local fixtures. Hosted clients require private HTTPS.

## AUTH-29

Staged browser components provide invite entry, Google redirect allowlisting, account setup, authenticator challenges and all-device logout. Review Identity in Storybook. The managed client tests exercise denied redirects and same-origin proof exchange. Connect these components to the existing routes at AUTH-34 so intermediate builds keep one login path.

## AUTH-30

GCP mock plans check API-only injection, restricted IAM and rejection of floating secret versions. Replace auth0 input with identity at cutover. Keep disabled until runtime switch. Use separate DB credentials and pinned Secret Manager versions for identity, Google and the signing secret.

## AUTH-31

Exercise resetFactor in the disposable managed test. Verify the owner independently, freeze login, suspend first and clear all factors and sessions. Failure leaves the actor suspended. Check the audit record before explicit reinstatement, new ticket and fresh grants. After restore purge sessions, pending invitations and setup tickets before reopening. Rotate Google credentials with a pinned revision. Signing key loss requires factor reset before reactivation. Never export QR secrets or log callback queries. Budget operator time separately.

## AUTH-32

The controller exposes only Google start and callback, account status, enrollment, confirmation and revocation. Check fixed redirect destinations and status in the disposable suite. Never mount the general SDK handler. Registration waits for AUTH-34.

## AUTH-33

Run rehearse on an isolated restored copy with an independently verified legacy issuer, subject and Better Auth user ID per binding. Never match on email. Compare returned counts to the source snapshot and require all active seats accounted for. Full-row fingerprints check ownership and history inside a serializable transaction which always rolls back. Repeated, empty and conflicting inputs are covered. Purge sessions and reapprove grants separately at cutover.

## AUTH-34

The managed API now uses only Better Auth. Old tenant variables cannot enable login. Google is simulated in managed.test.ts, which drives the actual controller and database. Run pnpm check, docs:check, test:identity, test:db, test:community, test:community:browser, test:editorial and test:portability. The latter signs a disposable parent, exchanges it through the real sidecar and rejects the child alone. Three browser engines cover reader, story, following and staff access. A failed switch requires traffic hold, invalidation and a previously verified paired revision. Do not reopen local authentication.

## AUTH-35

Use pnpm docs:check for routes, configuration, migration inventory, costs, links and formatting. Run pnpm --silent preflight with each hosted profile and demo42 from the clean built checkout. Require exit 2 without protected inputs. AUTH-36 is a separate approval for hosted evidence and activation. No live Google, infrastructure or delivery action is included.

## Recovering interrupted sign-in

1. Wait for database readiness. Open the clean sign-in page and start a new Google flow. Never refresh a callback or reuse its code, state or URL. Keep these values out of incident reports.
2. Use the invited account. If registration already completed, leave the invitation blank. If registration never started, use the original valid invitation. Ask the operator to verify membership and invitation status if uncertain.
3. Confirm fresh reader access. A failed redirect alone cannot prove rollback. Check authoritative session records if a session might have committed. Follow the existing revocation process if access is in doubt. Do not repeat factor or revocation operations until their outcome is confirmed.

The callback converts a native 53300 into the existing private 303 failure redirect without forwarding cookies or provider details. Other exceptions retain normal handling. The browser removes either outcome marker before exchanging a successful login. Reload of the cleaned URL cannot repeat that exchange. This does not invalidate old links or prove initial-login refusal.

Run `pnpm test:db` with disposable loopback PostgreSQL and permission to create temporary roles. The managed fixture uses simulated Google responses, a zero-connection role before code exchange and an injected driver error after a real session commit. Verify zero then one stored session, no returned cookies on either failure and successful fresh sign-in. Run `pnpm test:community:browser` for the failed redirect and reload after a simulated reader 503 in Chromium, Firefox and WebKit. Live Google, server-wide saturation and hosted recovery remain separate evidence.

## Interrupted authenticator or device changes

Open **Account security** and select **Check authenticator status**. This reads the current account's enabled flag. It cannot verify ticket consumption, factor consistency or other devices. After an uncertain outcome, avoid resubmitting codes and tickets. The same tab retains a generic review flag across reloads when session storage works. This flag can survive a change of account. Closing the tab can lose it. No seed, code, ticket or account identifier is stored by this safeguard. Device revocation remains available in an emergency.

### Operator check

Independently identify the affected user and profile. Pause new sign-ins during device reconciliation. From an approved operator session use the [recovery module](../../apps/api/src/auth/recovery.ts) with a read-only Postgres.js client pinned to the application schema in the affected database. Use the internal Better Auth user ID from the verified link. Never accept a caller-supplied email as proof of ownership.

```ts
const state = await securitySnapshot(db, profile, userId);
```

The query reads both schemas in one statement. It requires existing operator read access to actor_links, factor_setup, browser_sessions and the identity user, twoFactor and session tables. Do not expand runtime permissions. Missing links, unavailable records and failed checks leave the outcome unknown. Record only the incident reference, observation time and necessary findings in restricted evidence.

| Observation                                                             | Response                                                                                                                                                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Absent factor with claimed ticket                                       | Setup may have stopped before seed creation. Check for in-flight work and independently approve a replacement ticket.                                                     |
| Pending factor                                                          | A seed exists but confirmation is outstanding. If the original setup context or seed is lost, use the verified suspension and reset procedure. Never retrieve the secret. |
| Enabled factor with absent ticket                                       | Both factor records agree. Sign in afresh and verify access with a new authenticator code. Never replay the confirmation code.                                            |
| Inconsistent factor, unexpected ticket, expired setup or suspended link | Stop and investigate. Keep suspended accounts blocked. Use dual verification for reset and explicit approvals for reinstatement.                                          |
| Either session count positive                                           | Rows remain, including possible expired records. Verify timing and activity. Follow authorized revocation or incident suspension procedures, then check again.            |
| Both counts zero                                                        | No primary or matching profile sessions remain at observation time. Verify prior access is denied before reopening.                                                       |

A snapshot establishes current state only. It cannot attribute a change to one request or prevent new logins. Dismiss the warning after operator review. Dismissal changes no server records.

Run `pnpm test:db` against disposable loopback PostgreSQL for ticket consumption, factor verification, wrong-profile denial, interrupted revocation, fresh authorized cleanup and suspension. Run `pnpm test:community:browser` for simulated confirmation and revocation failures across reloads. Hosted grants and live operator rehearsals remain outstanding.
