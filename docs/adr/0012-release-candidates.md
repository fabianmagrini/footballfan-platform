# Release candidate identity

## RC-01 • Immutable deployment set

The managed database is outside the three application roles (spec §15.1). Use one lock per Linux platform. Hash compact UTF-8 JSON in commit, platform, images order with web, api, worker keys in that order. This SHA-256 identifies the set for approvals. Deploy each role by its own fully qualified repository and manifest digest. Keep unchanged roles pinned when updating one service. Reissue evidence whenever the set changes. The lock does not prove provenance.

## RC-02 • Registry verification

Hash the remote single-platform manifest and compare its config digest with Trivy's image ID and platform. Reject indexes, scanner failures, absent package results, detected end-of-life systems and any HIGH or CRITICAL findings. Require scans within 24 hours and vulnerability data within 48 hours at review. These are initial local policy choices. Refresh the scan and its approval before expiry. A summary is review evidence, not a signature. Review package coverage and verify the build provenance independently.

## RC-03 • Rehearsal

The manual workflow records successful summaries against the selected checkout. Local CLI tests in an isolated Git repository used a public Wolfi static image in all three slots to exercise the success path. A stock Alpine image failed all three scans. A dirty checkout failed lock creation and a clean scan without approvals failed release review. These fixtures supply no application release evidence.

## RC-04a • Runtime

Build on native Linux runners with pnpm 10.12.1 after frozen installation and compilation. Run `bash infra/build-images.sh`. The temporary context contains filtered production dependencies installed offline without lifecycle scripts, package manifests, compiled code and migrations. The pinned Wolfi Node 26.15.1 base runs as UID 65532. The web entrypoint serves TanStack Start and client assets on 3000. Route /api to Nest on 3001 at the edge and set API_ORIGIN for SSR. The worker defaults to a configuration probe. Schedule dist/ingest.js only after explicit operational approval. No deployment is triggered by building.

## RC-04b • Synthetic rehearsal

After building the database and application images run `bash infra/test-images.sh`. It creates a disposable internal network, migrates and seeds a fresh synthetic cluster, checks production readiness, SSR, CSS, cache policy, 404s, fixture suppression and the worker ingestion guard. The same script accepts three registry references in API, web, worker order. No application ports are published.

## RC-04c and RC-04d • Provenance and rollback

[The initial publication](https://github.com/fabianmagrini/footballfan-platform/actions/runs/51454693899) verified all six GHCR subjects against the workflow and commit 2bfb132. Both native runners reported zero HIGH or CRITICAL findings for web, API and worker. These timestamped results expire. Review the per-platform scanned.json and verified files before promotion.

Use a dedicated internal Docker network on each hosted runner as disposable staging. The previous lock must describe the same platform and registry, a different successful main revision and a changed image set. Keep the database across switches to test backwards compatibility. Re-run the smoke suite and check that the seeded story survives each phase. The [runbook](../runbooks/RELEASE.md#disposable-staging) distinguishes this test from infrastructure and edge verification.
