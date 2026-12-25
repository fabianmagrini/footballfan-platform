# Release automation

## RC-12a • Evidence assembly

Use a clean checkout of the candidate commit, install the frozen lockfile and build. Work in a new restricted directory outside Git. Download the AMD64 candidate artifact including scanned.json and the three CycloneDX inventories. Supply ai-audit.json, operations.json and source-registry.json per the [release procedure](RELEASE.md). Put the exact 17 check entries from infra/release.mjs in checks.json as an object keyed by check name. Never enter approvals on behalf of owners.

Run `pnpm release:assemble /absolute/private` with GitHub CLI attestation access. It checks all records, verifies the signed inventory and image provenance, then creates owner-only evidence.json without overwriting an existing file. Save evidenceSha256 privately. Run `pnpm release:check /absolute/private/evidence.json` to recheck it. On failure resolve the reported blockers and assemble in a fresh directory. These commands cannot grant approval or change traffic.

## RC-12b • Rehearsal and direction

Use a candidate run with a successful previous main candidate run ID as baseline. The candidate workflow attests rehearsal.json only after the isolated baseline, promotion and rollback image tests pass. Require the new signed artifact before using this gate. It binds the current lock and rescanned fallback. The gate accepts Linux AMD64 only. The rehearsal expires after 24 hours and scan freshness still applies.

Prepare private transition.json following packages/contracts/src/transition.ts. Record action, production environment, changeId (new UUID), changeRecord reference, observedAt (UTC), activeDigest (candidate lock digest from the live inventory), schemaCompatible, backupVerified, destinationHealthy and workersPaused. Supply a 1–10 integer canaryPercent and rollbackReady for promote. For rollback supply the incident reference and writesReconciled. Check these statements independently. The 30-minute observation window, canary cap and required rollback evidence are conservative initial operating choices.

## RC-12c • Protected review

A repository administrator must protect main and preconfigure the release-approval GitHub environment with individually named required reviewers, allow owner self-review only in the sole owner configuration, restrict deployment branches to main and disable administrator bypass. Do not add cloud credentials. Check permissions with a non-production exercise before relying on the gate. The workflow cannot establish these settings itself.

The release lead shares the exact private plan and evidence with the reviewer. Dispatch Release approval from protected main using only the action and 64-character fingerprint. The reviewer checks the run title against the private plan, validates owner authority and change scope, and approves or rejects the environment request. Never put private records in workflow inputs. No job holds a deployment credential. Require a fresh dispatch for any revision, direction or evidence change. Reruns, team-only approvals, unapproved self-review, missing review history, changed reviewer assignments and mismatched environment IDs fail closed.

The local command reads GitHub [environment protection rules](https://docs.github.com/en/rest/deployments/environments) and [workflow approval history](https://docs.github.com/en/rest/actions/workflow-runs) using the operator's authenticated GitHub CLI.

## RC-12d • Authorization and handoff

From a clean checkout of protected main, build the workspace, collect the private files above in one directory outside Git and run `pnpm release:plan /absolute/private`. Keep the output private. Confirm the active lock against live inventory and verify both destinations before requesting review. Preserve exact rehearsal and evidence bytes. Promotion requires successful push CI for that commit.

After protected review run `pnpm release:authorize /absolute/private REVIEW_RUN_ID /absolute/shared-ledger`. All operators must use one durable restricted ledger with atomic exclusive creation and protected retention. A receipt reserves its change ID once in that ledger. Losing or replacing the ledger defeats replay protection. Serialize changes and record consumption in the change record. Verify the unexpired receipt, live lock and paused workers again before any manual handoff. These commands never change infrastructure or traffic.

Limit promotion to the approved canary. Watch readiness, latency and error alerts. Stop on regression. Further rollout requires a separate operational decision. For rollback create a new change ID and fresh observations, reconcile writes, verify the baseline and obtain separate rollback approval. Rollback skips forward CI and evidence but requires the same protected main revision and signed rehearsal. If main moved, verification fails or the window expired, stop automation and escalate to incident command for manual recovery.

Run `pnpm test:release` and `pnpm test:security` after building. Offline fixtures exercise both directions, altered inputs, failed trust checks and replay. Before live use rehearse with actual GitHub approvals and a disposable ledger isolated from production.

## RC-13 • Single maintainer

Require pull requests and both up-to-date CI jobs even for administrators. No second code reviewer is required. For the current sole maintainer, only GitHub account 1428227 may dispatch and manually approve its own release. Admin bypass must be disabled. This loses separation of duties. Enable prevent-self-review and add individual reviewers to restore dual control. Never let automation submit a review decision.

## RC-15 • Dry review

After successful candidate CI verify signatures on both rehearsal files for the exact commit. Compute SHA-256 over the concatenated bytes of the AMD64 and then ARM64 rehearsal files. Dispatch Release approval with rehearse and this digest. Review both signed files before approving. Check approval history and the successful run. The title cannot match promote or rollback and no transition or ledger entry is created.
