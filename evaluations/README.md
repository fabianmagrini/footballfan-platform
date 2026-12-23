# Editorial AI evaluations

## Regression suite

After pnpm build, run `pnpm test:ai`. CI runs this command on pushes and pull requests. cases.v1.json contains fictional examples with date, identifier, text, challenge, expected decision and expected finding. Eight cases precede 2026-02-01 and sixteen follow or fall on that date. These dates are simulated. The second group is a regression set visible to developers. Treat it as synthetic even when all checks pass.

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
