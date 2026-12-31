# Operating profiles

## OP-01 • Separate operating capacity from deployment environment

Build the workspace before using the commands below. The versioned definitions live in packages/contracts/src/profiles.ts. FF_PROFILE selects runtime limits, defaulting to local for development. A profile never selects credentials, provisions resources, starts polling, publishes content or grants public access. The production profile can be tested only as capacity in an isolated staging project here.

## OP-02 • Validate inherited profile contracts

Run pnpm profile:validate for all profiles or pass one name. Strict Zod schemas reject extra fields, incompatible access and topology, invalid intervals, unordered alerts and unsafe flags. Personal inherits shared defaults, beta inherits personal, production inherits beta and local overrides cloud settings. Test changes with pnpm test:profiles.

## OP-03 • Forecast and compare AUD costs

For the approved Workers Free baseline compare the independent routes in `pnpm profile:estimate personal scenarios-free` under `launchNetwork`. For the paid Worker sensitivity use `pnpm profile:estimate personal scenarios` or the `personalScenarios` field of the plan. The original `forecast` and `pnpm profile:estimate personal` retain the scheduled Google baseline without the gateway for historical regression gates. Compare profiles with `pnpm profile:compare personal beta`. The [Sydney pricing worksheet](COSTS.md) lists the source rates, assumptions and exclusions. Both available and exhausted allowance cases are estimates. Negative remaining amounts indicate overruns. Alerts do not cap spending.

## OP-04 • Personal GCP capacity

Use `profile = "personal"` with only the blue digest bundle in an isolated staging project. The private service scales from zero to two instances. Storage is fixed at 10 GB. Check disk headroom before use. No load balancer or public route is created. Omit profile only for legacy staging. For a separately authorized registry check, append the profile name after the GCP project in the [verified preparation command](PORTABILITY.md). It verifies both baseline and current bundles, then assigns the current candidate to blue for single-slot profiles. Production keeps both bundles. Retain the previous verified bundle for single-slot recovery.

## OP-05 • Scheduled processing

Leave job_slot unset for Personal launch. The optional scheduled scenario below models future work. Set job_slot to a configured slot to model paused UTC schedules. Personal polls at minutes 00 and 30 UTC, delivers at 04, 19, 34 and 49, and ranks at 10 and 40. Each delivery drains up to 90 events. Each ranking run drains up to two batches of 50. See [cost and freshness trade-offs](COSTS.md). Explicit cloud profiles suppress embedded ranking. Ingestion still requires independent rights and enablement.

## OP-06 • Resource protection

Migration 013 adds UTC usage counters. Grant poll workers SELECT, INSERT and UPDATE on poll_usage. Failed requests count. Quota exhaustion rolls back the lease. Exceeding the approved source ceiling stops polling. Scheduled work shares advisory lock slots and bounded batches with a soft deadline and a Cloud Run task timeout. Allow at least two database connections per concurrent job and budget each API pool independently. Local retains the five-attempt fixture tests.

## OP-07 • Membership admission

Migration 014 scopes grants to the exact profile and SHA-256 hex of UTF-8 JSON.stringify([issuer, subject]). After identity verification, an operator records a personal invitation or beta approval by inserting profile, subject_hash and approved_by. Production also requires an explicit grant pending public registration review. Grant the community role SELECT plus UPDATE on activated_at and revoked_at only. The first authenticated request takes a seat atomically. Set revoked_at to revoke and release a seat. Closure revokes across profiles. Named hosted profiles require both private ingress and [reader admission](PRIVATE-ACCESS.md). Never route a hosted project to local fixture mode.

## OP-08 • Logging, trace sampling and spend alerts

Keep structured redacted request logs. Trace export requires a separately reviewed endpoint. FF_TRACE_RATIO sets deterministic trace sampling at 1%, 5% or 10%. Hosted profiles target the Sydney `_Default` bucket for 14, 30 or 90 days. Legacy staging with a null profile manages no bucket. Stop on an existing global bucket or any replacement plan. The retention resource has a destruction guard and cannot move logs. Confirm location, import existing configuration and obtain retention approval before changes, especially reductions. This excludes required audit logs. For Personal, supply the bootstrap alert email and confirm both routes before hosting. Other hosted profiles use the hosting billing input and a tested channel. Thresholds are AUD amounts divided by the monthly target. Missing billing input leaves alerts absent and blocks qualification.

## OP-09 • Temporary beta staging

Supply a fixed UTC expires_at within 168 hours in a separate project and state. The service carries an expiry label. Record an owner and retirement reminder before activation. Expired inputs block subsequent regular plans. At expiry pause jobs, restrict ingress and review export, retention and teardown with the owner. There is no automatic deletion or billing stop. Preserve deletion protection through recovery checks.

## OP-10 • Production capacity rehearsal

Both protected slots stay warm so a traffic switch changes only the URL map. Require a regional PostgreSQL restore rehearsal, PITR evidence, readiness on each digest, a recorded previous slot and an independently checked rollback. The continuous ranking pool is parked at zero and replaces scheduled ranking. Model one running worker after separate activation. This module rejects non-staging project names. No production project or DNS change is authorized.

## OP-11 • Upgrade and downgrade plans

Run `pnpm profile:plan beta` and `pnpm profile:transition production personal`. Optionally pass a third argument containing a JSON file path with non-negative integer sources, members and usedGiB rounded up. Missing inventory leaves a warning. Treat every risk as unresolved until reviewed. Keep separate state and the old database through the rollback window. Never change a live profile in place. A report does not authorize cutover.

## OP-12 • CI and agent controls

Run pnpm profile:generate after rebuilding contracts. CI compares the checked-in projection, proposed targets and static forecast ceilings and checks profile commands for unexpected execution paths. These regression checks supplement code review and isolation from credentials. Baselines are review thresholds only. All hosted profiles remain blocked. Personal depends on available allowances and exceeds target in a 31-day month. Keep Terraform backend disabled and use only mock providers.

## OP-13 • Offline qualification

| Profile    | Slots × instances per slot | Database                    | Access                     | Scheduled polling / delivery / ranking in minutes | AUD target | Scenario AUD |
| ---------- | -------------------------- | --------------------------- | -------------------------- | ------------------------------------------------- | ---------: | -----------: |
| local      | Developer processes        | Local PostgreSQL or fixture | Fixtures                   | Manual, embedded ranking                          |          0 |            0 |
| personal   | 1 × 0–2                    | Micro 10 GB                 | 25 invited                 | 30 / 15 / 30                                      |         40 |        31.92 |
| beta       | 1 × 0–5                    | Small 20 GB                 | 1,000 approved             | 10 / 1 / 5                                        |        100 |       196.80 |
| production | 2 × 1–10                   | Regional 50 GB              | 10,000 verified with grant | 5 / 1 / continuous                                |        500 |       789.25 |

The scenarios cover 730 hours of operation with the modelled free allowances available. See [pricing and stress cases](COSTS.md) for exclusions and exhausted allowances. They are independent of the seven-day limit on beta staging rehearsals. Cloud estimates assume activated jobs. Actual usage depends on batch duration and demand.

1. Run `pnpm check`, `pnpm format:check`, `pnpm test:profiles` and `pnpm profile:test`. Pass a profile name to the last command to examine its offline results and unresolved gates.
2. Run `bash infra/hosting/check.sh` for provider validation and mock-only plans. Check sample values in staging.tftest.hcl. No cloud account is required. Use a verified digest bundle per slot and a distinct state for each rehearsal.
3. With a disposable loopback PostgreSQL 17 TEST_DATABASE_URL run `pnpm test:db`, `pnpm test:ingestion`, `pnpm test:community`, `pnpm test:incidents` and `pnpm test:portability`. These exercise migrations, concurrent seats, revocation, quota exhaustion, both ranking modes and rollback. Never use a hosted database.
4. Record the revision, cost assumptions, test output and outstanding decisions. Keep all hosted activation on hold. Private connectivity, secrets, grants, provider eligibility, real retention, budget delivery, failover, measured load and recovery evidence require separately authorized hosted verification.

## READY-07 Personal discussion freshness

Keep FF_PROFILE set to personal on every API replica and leave job_slot unset. No worker, timer, separate connection pool or new polling interval is required. Local embedded or external delivery, Beta scheduled delivery and Production continuous delivery keep their batch semantics.

1. On disposable PostgreSQL 17, run pnpm build, pnpm test:db, pnpm test:community and pnpm test:ingestion. The [Personal tests](../../apps/api/src/community/personal-ranking.test.ts) cover stale projections, concurrent writes, moderation, source withdrawal and ownership changes. Never aim these tests at hosted data.
2. In an authorised rehearsal, open Discussed in a second browser. Add and remove a vote, post a comment, hide and restore it, then verify account closure removes its influence. Check the two-second visible-tab reader probe and focus recovery. Confirm the moderator workspace refreshes burst flags on request. The order reflects activity and decay when the feed was fetched. Time alone does not refresh an idle tab.
3. Check statement plans against the discussion and vote_arrival indexes. Measure Discussed and moderator reads, token contention, cross-client refresh traffic, storage and billed request time at representative volume. The moderator result limit bounds output only. Retain the existing cost gates. Do not subtract scheduled hours again.
4. Migration 011 still coalesces rank_events by story. Pending age is expected on Personal. Track row count and storage, and never discard rows to clear an alarm. Before moving to a cached profile or reverting to a cached reader, hold traffic, rebuild and verify projections from current activity including merged stories, reconcile outstanding events and confirm the reader token changes. Keep traffic held if that verification fails. Do not enable a background schedule as a fallback.
