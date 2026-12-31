# PRE-13 · Deployment preflight

**Current disposition is HOLD.** No cloud deployment, mail activation, external ingestion or live release is authorized. Local remains the default. Production refers to staging capacity only.

## Reproduce the offline report

Use a clean checkout and run pnpm build. Run `pnpm --silent preflight personal abcd1234` and repeat with beta and production. The suffix is synthetic. Use the approved project suffix during later review. An optional third argument is an absolute protected evidence directory outside Git. The fourth argument supplies the separate Personal plan directory described below. Exit 2 means hold, 1 means the check could not run and 0 permits further review only. No input can provision resources or promote a release.

Supply evidence.json from the [release assembly](PROMOTION.md) and prerequisites.json matching [preflightEvidence](../../packages/contracts/src/bootstrap.ts). Bind profile, project, commit and candidate digest. Use reviews indexed by PRE-01 through PRE-12 with approved, owner, at (UTC) and evidence (restricted HTTPS reference). Reconfirm within seven days. A different target invalidates all receipts. The command redacts receipt details. It cannot authenticate reviewers or inspect live infrastructure. Verify signatures, provenance and actual records independently with the protected release controls.

## Offline results and outstanding approvals

| Item   | Offline coverage                           | Evidence still required                                                    |
| ------ | ------------------------------------------ | -------------------------------------------------------------------------- |
| PRE-01 | Sydney rate and profile projections        | Billing owner confirms rates, FX, allowances and unpriced services         |
| PRE-02 | Finite batch and overflow tests            | Operations verifies real latency and costs                                 |
| PRE-03 | Better Auth, Google fixtures and TOTP      | Verify consent, live callback, key rotation, recovery and privacy          |
| PRE-04 | Invitation, denial and withdrawal tests    | Private browser access and authorized probes                               |
| PRE-05 | Mock project, state and copy checks        | Project owner approves parent, billing, locking, isolation and restoration |
| PRE-06 | Restricted claim fixtures                  | Protected environment, live token denial and suspension                    |
| PRE-07 | Scoped account and rotation plans          | Effective IAM review, credential replacement and revocation                |
| PRE-08 | Local TLS negotiation and pool limits      | Private connectivity, certificate, saturation and failover                 |
| PRE-09 | Private DNS and injected rollback          | Approved VIP, certificate renewal, private resolution and recovery         |
| PRE-10 | Simulated delivery and suppression         | Privacy approval, sender verification and controlled mailbox test          |
| PRE-11 | Disabled source inventory and policy tests | Publisher grants, retention and editorial approval                         |
| PRE-12 | Budget filters and isolated hold           | Billing channel, residual costs and incident owner approval                |

### Initial offline qualification

The clean PRE-13 implementation checkout returned exit 2 for all three demo42 reports. All 12 prerequisite receipts and all 19 candidate evidence checks (commit, digest and 17 release entries) remain outstanding without private inputs. The model returned AUD 29.92 against 30 for Personal, 196.80 against 100 for Beta and 789.25 against 500 for paired production capacity. These are existing model outputs with exclusions, not quotes or spending authorization. Both larger profiles exceed their targets. See [cost assumptions](COSTS.md).

Personal still has allowance and month-length risk. Beta exceeds the reviewed forecast ceiling. No approved upstream feeds or private candidate evidence were supplied for any profile. Do not turn synthetic data into approval records. Repeat the checks on the exact candidate after changes. See [the backlog](../BACKLOG.md) for remaining holds.

## READY-09a Personal cost gate

Personal now uses the [continuous launch forecast](COSTS.md#ready-02-personal-tax-inclusive-forecast). The earlier scheduled Google estimates above remain historical. Report the combined A$60 target and separate caps of A$50 Google and A$10 Cloudflare. Evaluate the base and 744-hour month at US$0.60 per AUD independently. Both must fit each cap. A$46.90 fits the base case. The A$50.13 Google stress result leaves a 13-cent shortfall even though the combined allocation has room. Keep this hold until a reviewed forecast or explicit budget decision resolves it. A receipt cannot waive a cap. Beta and Production retain their profile estimates.

## READY-09b Mock plans

With local provider binaries already initialized, run CHECKPOINT_DISABLE=1 terraform test in infra/hosting/bootstrap and infra/hosting/gcp separately. Use only the repository mock providers and plan-only runs. Do not initialize a remote backend, import objects or supply credentials. The synthetic organisation foundation rejects missing independent email and malformed parent inputs. The [combined hosting fixture](../../infra/hosting/gcp/personal.tftest.hcl) keeps the application in maintenance with one private slot, a 54-connection planning limit, pinned identity versions, private networking and no schedules. It rejects foreign images, floating secrets, unexpected worker grants, private key material and budget evidence from another project. Actual grants, billing receipts, certificate validity and capacity remain unverified.

## READY-09c First Personal hosting plan

The optional fourth preflight argument is a separate protected export directory. Without the plan, Personal stays on hold. Use only a reviewed clean commit and the approved eight-character lowercase hexadecimal suffix. Keep both directories outside the checkout, owner-only, on encrypted storage. The release evidence directory contains evidence.json and prerequisites.json. The plan export contains exactly hosting.tfplan, hosting.tfplan.json and metadata.json from the initialized hosting backend. Keep all three files private and independently review the binary and its rendering. Never use synthetic receipts for deployment.

```sh
pnpm --silent preflight personal "$SUFFIX" "$EVIDENCE_DIR" "$PLAN_DIR"
```

Bind the lowercase SHA-256 of each file to prerequisites.json under personalPlan.binary, personalPlan.rendering and personalPlan.backend respectively. Require a current PRE-08 review, matching target and commit, valid candidate scans and the exact Sydney registry image digests. Use the [input contract](../../packages/contracts/src/bootstrap.ts) and [first deployment checks](../../infra/release/personal-plan.mjs). A successful check clears this one hold only. It does not prove that the JSON came from the binary, verify a live mirror or authorize deployment.

The first plan is create-only with 15 managed resources. Verify a held private service, no schedules, pinned API secrets, same-origin loopback, private SQL, Sydney backup location, the application project’s Sydney `_Default` log bucket with 14-day retention, point-in-time recovery and the 54-connection floor. Missing or additional resources, plan drift, replacement, changed evidence or wrong backend block review. Unknown provider-computed fields require independent verification. Do not reuse this initial plan for updates or disaster recovery. Keep release promotion and actual traffic switching under their separate controls.

## READY-09d Offline hold rehearsal

Run `pnpm build` followed by `pnpm --silent preflight --rehearse`. Expect exit 2 and three HOLD decisions. This mode accepts a dirty checkout, uses synthetic suffix `abcd1234`, records a null commit and refuses private inputs. The candidate command rejected the same dirty checkout with exit 1 as expected.

| Profile    | Monthly estimate | Budget |
| ---------- | ---------------: | -----: |
| Personal   |          A$46.90 |   A$60 |
| Beta       |         A$196.80 |  A$100 |
| Production |         A$789.25 |  A$500 |

Personal exceeds Google's A$50 allocation by A$0.13 under stress (744 hours and US$0.60 per Australian dollar). Resolve that overrun before hosting approval. The rehearsal lacks a reviewed hosting plan and approved external feeds. Each profile has 12 outstanding prerequisites and 19 outstanding release checks without private evidence.

All 81 Terraform mock tests passed across bootstrap (24), GCP (48), AWS (7) and edge (2). Repeat with `CHECKPOINT_DISABLE=1 terraform test -no-color` in each initialized root. These tests cannot verify live access, placement or recovery. Rerun candidate review from a clean commit with independently reviewed evidence before any hosting decision.
