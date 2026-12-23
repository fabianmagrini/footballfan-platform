# H10 • Versioned editorial proposals

## H10a • Data boundary

The application supplies a bounded evidence packet. The provider receives only story and revision identifiers, permitted text, references, known entity IDs, origin metadata and policy signals. The application owns model and template identifiers and the immutable brief.v1 schema in packages/contracts/src/proposals.ts. Extra properties, tool calls, oversized text and unsupported schema versions are invalid. Usage is recorded in tokens and millionths of a US dollar.

The first adapter is a deterministic local extraction baseline. It reproduces the first supported statement with its reference and requests review. It uses no network, LLM or tokens. Provider selection and rights for any external transfer require separate approval. Domain contract tests cover unknown fields, version drift, input bounds and abstention.

## H10b • Evidence policy

Every referenced claim must match the trusted claim, source revision, locator and permitted text exactly. Statements including headlines must match their claims. V1 intentionally sends paraphrases to review. Corroboration needs two distinct origins. Conflict evidence, unknown IDs, unsupported status and unresolved questions prevent readiness. Sensitive flags, instruction markers and malformed payloads cause withholding. Marker checks are advisory defence in depth. Only bounded structured data crosses the adapter boundary and there is no execution or publishing capability.

Readiness is an assessment for editors. Matching a statement to evidence cannot establish real-world truth or semantic entailment. The tests exercise swapped citations, disputed evidence omitted by the proposal, same-origin repeats, invented entities and headline drift.

## H10c • Storage and editor access

Migration 005 adds source-level allow_ai (false by default), ai_runs and ai_reviews. The editor API requires MFA, a current pending revision and live rights including summary, links and explicit AI use. Production input is limited to checksum-verified ingested headlines with headline permission. Fictional demos can use a fixture headline outside production. Each observation has its own provisional claim. This adapter cannot infer official status or independent corroboration from a publisher name.

With AI_PROPOSALS_ENABLED=true an editor may open AI proposal review on a pending story. Under /api/v1/admin/stories/{id}, POST proposals takes revision and UUID Idempotency-Key, GET proposals/{revision} returns the latest accessible result and POST proposal-reviews records runId, revision, verdict and reason. Agree and reject are private feedback. They never mutate a story, change the publication gate or grant permissions. Use a separate editorial decision after checking the original. Switching off generation leaves review available.

The API hashes a trusted packet, calls the adapter outside a database transaction with a five-second deadline and rechecks revision and policy under locks. A retry key records at most one result per editor. Concurrent calls can compute twice, so any future billed provider needs its own request deduplication. Schema, prompt, model, policy, hashes, evidence references, metrics and assessment are recorded. Only clean validated proposals retain output. Failures store a safe code without provider errors. Rights changes invalidate access to older assessments. The restricted audit tables require a retention and redaction plan before real data.

Tests cover editor-only HTTP access, opt-in, replay, revocation during generation, unavailable adapters, malformed output, visibility after approval, H8 evidence provenance and browser review independent of publication.

## H10d • Regression and release evidence

CI runs the [offline suite](../../evaluations/README.md) after the workspace build. The synthetic dates exercise a split without providing independent evidence of model quality. Adversarial transformations force a ready recommendation and then check that the policy rejects unsafe promotions. Separate metric tests exercise insufficient sample sizes, threshold boundaries, critical failures, duplicate identifiers and overlapping windows. No evaluation changes runtime configuration.
