# Better Auth implementation evidence

## AUTH-19

Baseline cf26601. Inventory with git grep -il auth0 and the [plan](../BETTER-AUTH-PLAN.md). Review API runtime, sessions, guards, web popup and proxy, operator scripts, GCP identity secrets and mock plans, identity contracts, cost model and release receipts. The current provider uses issuer and subject tuples, hashed membership and grants and three scoped cookies. Preserve actor keys through mapping. Inventory live seats, grants, OAuth clients and secrets privately before any switch. Counts are unknown. No credentials inspected.

Run `pnpm test:identity`, API auth tests and `pnpm benchmark:identity`. Baseline bundle 186242 compressed JS bytes, managed connection floors 48, 129 and 582. See [measurements](AUTH-REVIEW.md). Never replace live measurements with fixtures. The first owner needs independent approval, verified invitation and factor setup. Recovery suspends access before re-verification.

## AUTH-20

Run the API social.test.ts fixture. It uses real Better Auth state, callback, passwordless TOTP enrollment and session rotation with simulated Google responses. Bad state, replay and invalid factors are denied. The SDK does not establish FootballFan privileges. Require a separate server step-up and shared replay ledger before granting staff access.
