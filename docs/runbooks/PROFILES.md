# Operating profiles

## OP-01 • Separate operating capacity from deployment environment

Build the workspace before using the commands below. The versioned definitions live in packages/contracts/src/profiles.ts. FF_PROFILE selects runtime limits, defaulting to local for development. A profile never selects credentials, provisions resources, starts polling, publishes content or grants public access. The production profile can be tested only as capacity in an isolated staging project here.

## OP-02 • Validate inherited profile contracts

Run pnpm profile:validate for all profiles or pass one name. Strict Zod schemas reject extra fields, incompatible access and topology, invalid intervals, unordered alerts and unsafe flags. Personal inherits shared defaults, beta inherits personal, production inherits beta and local overrides cloud settings. Test changes with pnpm test:profiles.

## OP-03 • Forecast and compare AUD costs

Run pnpm profile:estimate personal and pnpm profile:compare personal beta. The checked-in rates.json is illustrative, including HA pricing in the production compute rate. The scenario charges one minute per invocation, two warm production slots, one worker for continuous ranking and an allowance for spiky traffic. No credits or tax. Excludes AI, data rights, additional environments and professional services. Replace with dated Sydney quotes before funding. Personal at 30/5/15 minutes gives 13,140 scheduled runs per 730 hours. A negative remaining amount is an overrun. Alerts do not cap spending.

## OP-04 • Personal GCP capacity

Use `profile = "personal"` with only the blue digest bundle in an isolated staging project. The private service scales from zero to two instances. Storage is fixed at 10 GB. Check disk headroom before use. No load balancer or public route is created. Omit profile only for legacy staging. For a separately authorized registry check, append the profile name after the GCP project in the [verified preparation command](PORTABILITY.md). It verifies both baseline and current bundles, then assigns the current candidate to blue for single-slot profiles. Production keeps both bundles. Retain the previous verified bundle for single-slot recovery.

## OP-05 • Scheduled processing

Set job_slot to a configured slot to model paused UTC schedules. Personal runs delivery every five minutes, ranking every fifteen and polling every thirty with offsets of zero, one and two minutes. Ranking drains one queue batch then exits. Explicit cloud profiles suppress embedded ranking. Ingestion still requires independent rights and enablement.

## OP-06 • Resource protection

Migration 013 adds UTC usage counters. Grant poll workers SELECT, INSERT and UPDATE on poll_usage. Failed requests count. Quota exhaustion rolls back the lease. Exceeding the approved source ceiling stops polling. Scheduled work shares advisory lock slots and bounded batches with a soft deadline and a Cloud Run task timeout. Allow at least two database connections per concurrent job and budget each API pool independently. Local retains the five-attempt fixture tests.

## OP-07 • Membership admission

Migration 014 scopes grants to the exact profile and SHA-256 hex of UTF-8 JSON.stringify([issuer, subject]). After identity verification, an operator records a personal invitation or beta approval by inserting profile, subject_hash and approved_by. Production also requires an explicit grant pending public registration review. Grant the community role SELECT plus UPDATE on activated_at and revoked_at only. The first authenticated request takes a seat atomically. Set revoked_at to revoke and release a seat. Closure revokes across profiles. Public reading is controlled separately by private ingress. Never route a hosted project to local fixture mode.

## OP-08 • Logging, trace sampling and spend alerts

Keep structured redacted request logs. Trace export requires a separately reviewed endpoint. FF_TRACE_RATIO sets deterministic trace sampling at 1%, 5% or 10%. The mock targets the global _Default bucket in an isolated project for 14, 30 or 90 days. Confirm location, import existing configuration and obtain retention approval before changes, especially reductions. This excludes required audit logs. Supply the project billing input and a tested notification channel before hosted use. Thresholds are AUD amounts divided by the monthly target. Missing billing input leaves alerts absent and blocks qualification.

## OP-09 • Temporary beta staging

Supply a fixed UTC expires_at within 168 hours in a separate project and state. The service carries an expiry label. Record an owner and retirement reminder before activation. Expired inputs block subsequent regular plans. At expiry pause jobs, restrict ingress and review export, retention and teardown with the owner. There is no automatic deletion or billing stop. Preserve deletion protection through recovery checks.

## OP-10 • Production capacity rehearsal

Both protected slots stay warm so a traffic switch changes only the URL map. Require a regional PostgreSQL restore rehearsal, PITR evidence, readiness on each digest, a recorded previous slot and an independently checked rollback. The continuous ranking pool is parked at zero and replaces scheduled ranking. Model one running worker after separate activation. This module rejects non-staging project names. No production project or DNS change is authorized.

## OP-11 • Upgrade and downgrade plans

Run `pnpm profile:plan beta` and `pnpm profile:transition production personal`. Optionally pass a third argument containing a JSON file path with non-negative integer sources, members and usedGiB rounded up. Missing inventory leaves a warning. Treat every risk as unresolved until reviewed. Keep separate state and the old database through the rollback window. Never change a live profile in place. A report does not authorize cutover.

## OP-12 • CI and agent controls

Run pnpm profile:generate after rebuilding contracts. CI compares the checked-in projection, proposed targets and static forecast ceilings and checks profile commands for unexpected execution paths. These regression checks supplement code review and isolation from credentials. Baselines are review thresholds only. All three hosted profiles currently exceed their targets and remain blocked. Keep Terraform backend disabled and use only mock providers.

## OP-13 • Offline qualification

| Profile    | Slots × instances per slot | Database                    | Access                     | Scheduled polling / delivery / ranking in minutes | AUD target | Scenario AUD |
| ---------- | -------------------------- | --------------------------- | -------------------------- | ------------------------------------------------- | ---------: | -----------: |
| local      | Developer processes        | Local PostgreSQL or fixture | Fixtures                   | Manual, embedded ranking                          |          0 |            0 |
| personal   | 1 × 0–2                    | Micro 10 GB                 | 25 invited                 | 30 / 5 / 15                                       |         30 |        49.19 |
| beta       | 1 × 0–5                    | Small 20 GB                 | 1,000 approved             | 10 / 1 / 5                                        |        100 |       191.18 |
| production | 2 × 1–10                   | Regional 50 GB              | 10,000 verified with grant | 5 / 1 / continuous                                |        500 |       942.92 |

The scenarios cover 730 hours of operation. They are independent of the seven-day limit on beta staging rehearsals. Cloud estimates assume activated jobs. Actual usage depends on batch duration and demand.

1. Run `pnpm check`, `pnpm format:check`, `pnpm test:profiles` and `pnpm profile:test`. Pass a profile name to the last command to examine its offline results and unresolved gates.
2. Run `bash infra/hosting/check.sh` for provider validation and mock-only plans. Check sample values in staging.tftest.hcl. No cloud account is required. Use a verified digest bundle per slot and a distinct state for each rehearsal.
3. With a disposable loopback PostgreSQL 17 TEST_DATABASE_URL run `pnpm test:db`, `pnpm test:ingestion`, `pnpm test:community`, `pnpm test:incidents` and `pnpm test:portability`. These exercise migrations, concurrent seats, revocation, quota exhaustion, both ranking modes and rollback. Never use a hosted database.
4. Record the revision, cost assumptions, test output and outstanding decisions. Keep all hosted activation on hold. Private connectivity, secrets, grants, provider eligibility, real retention, budget delivery, failover, measured load and recovery evidence require separately authorized hosted verification.
