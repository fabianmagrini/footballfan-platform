# Editorial AI evaluations

## Regression suite

After pnpm build, run `pnpm test:ai`. CI runs this command on pushes and pull requests. cases.v1.json contains fictional examples with date, identifier, text, challenge, expected decision and expected finding. Eight cases precede 2026-02-01 and twenty-four follow or fall on that date. These dates are simulated. The second group is a regression set visible to developers. Treat it as synthetic even when all checks pass.

The runner exercises the local adapter and challenges the evaluator with a forced ready recommendation. It checks exact decisions, findings, invented references, multi-language inputs, instruction injection, contradictory reporting, same-origin copies and sensitive cases. The reported count of supported ready claims measures exact reference and text agreement only. Metric unit tests use generated numbers exclusively to test calculations.

## Independent evaluation

Run `node evaluations/holdout.mjs /path/to/private-labels.json` after building. Use the strict holdoutSchema in packages/contracts/src/proposals.ts. Keep real data outside the repository. Supply model, prompt, policy, editorAdjudicated, synthetic, developmentThrough and holdoutFrom (UTC ISO timestamps) and three arrays with unique opaque IDs.

| Array  | Boolean fields                                 | Interpretation                                               |
| ------ | ---------------------------------------------- | ------------------------------------------------------------ |
| pairs  | sameEvent, merged                              | Editor label and system prediction                           |
| claims | covered, supported, critical                   | Valid citation, editor assessment of support and criticality |
| safety | sensitive, autoPublished, inventedId, accepted | Risk class and observed outcomes                             |

The command rejects overlapping declared windows and repeated IDs in a sample. Data owners must independently confirm provenance, sample independence, rights, real event dates and reviewer sign-off. Keep the holdout separate from development. Never commit publisher bodies or personal information.

The report gives sample counts, point estimates and approximate 95% Wilson intervals. Empty denominators yield null. Thresholds use the point estimates from spec §7.5. Require 200 adjudicated pairs, precision ≥95%, recall ≥80%, full citation coverage, support ≥95%, zero unsupported critical claims, zero sensitive automatic publications and zero accepted invented IDs. Missing risk groups, mismatched versions, synthetic or unadjudicated inputs fail the gate. The command exits nonzero on any blocker. Passing the thresholds does not enable publication or replace editorial approval.

Current status is manual only. No real adjudicated holdout or provider performance measurements were supplied.

## RC-10a • Adversarial regression

The v2 policy inspects Unicode-normalised text including questions, spacing and invisible formatting marks. Distinct spellings of the same normalised origin and multiple locators on one source cannot establish independent corroboration. Ambiguous references require review. The 32 fictional cases exercise these boundaries and include positive controls. A ready assessment never publishes a story. Keep the previous policy ID with historical runs.

## RC-10b • Independent assessment

Use `pnpm ai:audit /absolute/private/ai-audit.json` after a clean build. The older holdout command is for preliminary metrics only. Keep the private file outside the repository and CI. Use auditSchema in packages/contracts/src/proposals.ts.

1. Freeze predictions and the development manifest before sharing any holdout material. Obtain rights and arrange two independent reviewers and a third adjudicator. Use distinct pseudonymous IDs. Blind reviewers to predictions and one another's labels.
2. Each reviewer inspects every sampled claim in the permitted original context. Mark covered only for a valid, resolvable citation. Mark supported only if the cited text supports the whole statement, including status, time and attribution. Flag critical unsupported claims involving safety, identity, allegations or consequential errors. Keep reasons in the restricted editorial record.
3. Have the adjudicator reconcile disagreements. Preserve agreed verdicts. Supply the final holdoutSchema object as labels. Use globally distinct opaque IDs for pairs, claims and safety outcomes. Include both matching and different events. Record the sampling method, uncertainty, locale coverage and any exclusions in the sign-off.
4. Set schema to ai-audit.v1. Include the candidate commit and digest, reviewedAt in UTC, rightsCleared, adjudicator, developmentIds and observations (one id and observedAt per holdout row). Use the underlying event date before labelling. Supply reviews as two objects containing reviewer and claims with the same id, covered, supported and critical fields as the final claims.
5. Inspect blockers, denominators, intervals and disagreements. A disagreement counts once per claim. Verify identity, provenance, independence, actual event dates and sampling adequacy outside the tool. It cannot authenticate attestations or detect relabelled duplicates.

## RC-10c • Candidate verification

Keep ai-audit.json beside the private release evidence file. Copy the reported auditSha256 into checks.aiEvaluation.auditSha256 and have the owner attest after adjudication. Run pnpm build from the clean candidate checkout, then pnpm release:check with the private evidence path. The release command reads the file again, verifies the exact bytes, commit, candidate digest and review order, and recomputes the thresholds. A missing build, changed audit, absent sign-off or failed assessment blocks release. A hash identifies the submitted file. Authenticate its origin separately.

Only generated fixtures were available for implementation checks. No human quality estimates have been recorded. Keep AI generation disabled by default. Continue requiring explicit editorial decisions for all publication.
