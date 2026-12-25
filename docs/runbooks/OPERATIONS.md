# Operational readiness

## RC-11a • Local incident exercises

After pnpm build, set TEST_DATABASE_URL to a disposable PostgreSQL 17 database on loopback and run `pnpm test:incidents`. The harness uses a fresh random schema for each exercise and removes its own schemas. It needs no external endpoints or operational credentials. Expect four incident.verified events. The elapsed times cover local assertions only.

| Scenario   | Detection and containment                                         | Verification                                                                   |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| safety     | Safety alert and moderator queue, hide the synthetic comment      | Public placeholder, private action history, alert cleared                      |
| withdrawal | Unsafe story reported to editorial, withdraw the current revision | Reader version changes, feed and old URL lose the story, decision retained     |
| source     | Terms revoked, disable the fixture publisher                      | Reader version changes, published content disappears, source history survives  |
| ai         | Simulated model incident, turn generation off                     | Service rejects proposals, creates no run and leaves approved content readable |

For a staffed rehearsal assign an incident lead, backup and scribe. Inject the scenario, record detection and acknowledgement in UTC, contain it, verify the public and private outcomes, capture a restricted timeline and close corrective actions. Rehearse database recovery and traffic reversal using [release procedures](RELEASE.md) in an authorised isolated environment. Local simulations cannot establish staffing, notification delivery or measured recovery.

## RC-11b • Retention and publisher permissions

Keep the records in a restricted directory outside this repository. The data owner supplies a schedule for source, accounts, community, moderation, editorial, ai, telemetry and backups. For each record owner, purpose, trigger, positive integer days, disposition (delete, redact, anonymise or expire), procedure and testEvidence. Use restricted document references. The owner selects periods under the applicable agreements. This checker never deletes records.

- Source covers permitted observations, caches and revisions. The common source schedule must meet the shortest active grant.
- Accounts and community cover identity references, suggestions, votes and comments. Test export and removal with a synthetic subject.
- Moderation and editorial include reported originals, private reasons and immutable history. Demonstrate restricted redaction or tombstoning while preserving necessary non-personal attribution.
- AI covers inputs, outputs, evaluations and reviews. Telemetry covers logs, traces, alerts and metrics. Include processor copies and archives.
- Backups require expiry and a restore drill proving prior deletions are reconciled before serving traffic. Document holdProcedure, restoreReconciliation, exportTest and deletionTest. Privately verify holds, scope and release authority. Block approval where deletion or redaction capability is missing.

After building, an authorised operator with a read-only OPS_DATABASE_URL runs `pnpm ops:rights /absolute/private/source-registry.json`. Use a new file for each capture. This reads enabled source metadata only. Empty or fixture inventories fail. Verify the database identity independently. Freeze changes for review and recapture on any change to enabled sources or policies.

For every enabled source, record id, domain, terms and version from the snapshot and independently check approvedUses (links, fetch, headline, summary, ai), expiresAt, retentionDays and revocationTest against the agreement. Never infer permission from accessibility or copy enabled uses as proof. A mismatch requires disabling the affected path, reviewing existing content and obtaining fresh evidence.

## RC-11c • Staffed rehearsal and sign-off

Use the strict [operations contract](../../packages/contracts/src/operations.ts). Store operations.json beside source-registry.json in the private release directory. Use opaque references to restricted records. Never put access tokens, incident narratives, user text or publisher material in CI.

1. Use schema operations.v1, environment staging, the exact commit and candidate digest, and registrySha256 from the export. Put the schedule and grants under governance.retention and governance.grants.
2. Record exercises for safety, withdrawal, source, ai, rollback and recovery. Each needs a lead, restricted evidence reference and ordered detected, acknowledged, contained and verified UTC timestamps. Record openBlockers as zero only after resolution. Rehearsals and the registry capture must be within seven days. Record recoveryPoint as the last recovered good transaction time. Verify no more than 24 hours of data loss at detection and no more than four hours from detection through verified recovery.
3. Record coverage for operations, moderationCoverage and editorialCoverage. Each duty needs distinct primary and backup identities, active from and through timestamps, escalation route and handoff record. Check the entire launch window, shift transitions and out-of-hours response with the responsible leads. The checker validates coverage at the time it runs.
4. Moderation supplies restricted references for safetyEscalation, appeals, abuseControls and privateReports. Rehearse a report with a hidden parent, escalation, reversal and privacy check. Editorial supplies publicationGate, corrections, withdrawals and manualFallback. Rehearse unsupported claims, MFA denial, correction visibility, removal from open clients and operation with AI disabled. Suspend the affected feature if no qualified owner is available.
5. Collect approvals for retention, sourceRights, moderationCoverage, editorialCoverage and operations. For each include owner, at in UTC, approved and an HTTPS evidence URL. Approval must follow all exercises and registry capture. Obtain genuine approval from the responsible owner. The release lead verifies authority, signatures, coverage and linked results independently.
6. Run `pnpm ops:check /absolute/private`. Resolve any reported failures. Copy operationsSha256 into each matching checks entry in evidence.json and use exactly the same owner, at and evidence. Keep passed, commit and digest as required by the [release runbook](RELEASE.md). Recheck from the clean built candidate with `pnpm release:check /absolute/private/evidence.json`. Recollect approvals after any material change.

For local verification run pnpm test:operations and pnpm test:ingestion in addition to the incident exercises. The latter uses the same disposable TEST_DATABASE_URL. The fixtures exercise both acceptance and rejection paths. They confer no approval.

## RC-11d • Release command regression

Run `pnpm test:operations` after building. The suite creates a disposable Git checkout and invokes the release command with synthetic records. Matching evidence clears only the five operational checks. Substituting the editorial owner blocks editorial coverage. Altering the registry or removing operations.json blocks all five checks. The overall release stays blocked throughout because other release evidence is absent.
