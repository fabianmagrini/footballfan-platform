# PRE-13 · Deployment preflight

**Current disposition is HOLD.** No cloud deployment, mail activation, external ingestion or live release is authorized. Local remains the default. Production refers to staging capacity only.

## Reproduce the offline report

Use a clean checkout and run pnpm build. Run `pnpm --silent preflight personal demo42` and repeat with beta and production. The suffix is synthetic. Use the approved project suffix during later review. An optional third argument is an absolute protected evidence directory outside Git. Exit 2 means hold, 1 means the check could not run and 0 permits further review only. No input can provision resources or promote a release.

Supply evidence.json from the [release assembly](PROMOTION.md) and prerequisites.json matching [preflightEvidence](../../packages/contracts/src/bootstrap.ts). Bind profile, project, commit and candidate digest. Use reviews indexed by PRE-01 through PRE-12 with approved, owner, at (UTC) and evidence (restricted HTTPS reference). Reconfirm within seven days. A different target invalidates all receipts. The command redacts receipt details. It cannot authenticate reviewers or inspect live infrastructure. Verify signatures, provenance and actual records independently with the protected release controls.

## Offline results and outstanding approvals

| Item   | Offline coverage                           | Evidence still required                                                    |
| ------ | ------------------------------------------ | -------------------------------------------------------------------------- |
| PRE-01 | Sydney rate and profile projections        | Billing owner confirms rates, FX, allowances and unpriced services         |
| PRE-02 | Finite batch and overflow tests            | Operations verifies real latency and costs                                 |
| PRE-03 | Synthetic Auth0 claims                     | Identity owner verifies tenant, MFA, key rollover and privacy              |
| PRE-04 | Invitation, denial and withdrawal tests    | Private browser access and authorized probes                               |
| PRE-05 | Mock project, state and copy checks        | Project owner approves parent, billing, locking, isolation and restoration |
| PRE-06 | Restricted claim fixtures                  | Protected environment, live token denial and suspension                    |
| PRE-07 | Scoped account and rotation plans          | Effective IAM review, credential replacement and revocation                |
| PRE-08 | Local TLS negotiation and pool limits      | Private connectivity, certificate, saturation and failover                 |
| PRE-09 | Private DNS and injected rollback          | Approved VIP, certificate renewal, private resolution and recovery         |
| PRE-10 | Simulated delivery and suppression         | Privacy approval, sender verification and controlled mailbox test          |
| PRE-11 | Disabled source inventory and policy tests | Publisher grants, retention and editorial approval                         |
| PRE-12 | Budget filters and isolated hold           | Billing channel, residual costs and incident owner approval                |

Personal still has allowance and month-length risk. Beta exceeds the reviewed forecast ceiling. No approved upstream feeds or private candidate evidence were supplied for any profile. Do not turn synthetic data into approval records. Repeat the checks on the exact candidate after changes. See [the backlog](../BACKLOG.md) for remaining holds.
