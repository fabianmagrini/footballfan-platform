# Release security

## RC-06a • Dependency maintenance

Dependabot checks pnpm workspace dependencies, actions, both Docker contexts and Terraform weekly. Review pull requests, release notes, lockfile changes and CI before merging. Schedule PostgreSQL major versions separately with a migration and rollback rehearsal. Keep digest updates enabled on the supported major and review the patch baseline with every database change. Never auto-merge a security patch. Confirm vulnerability alerts and security updates separately in repository settings. Refresh Linux AMD64 and macOS ARM64 Terraform hashes together. Run `pnpm test:security` and `pnpm security:deps`. The frozen install and audit remain independent gates.

## RC-06b • Upstream checks

Run `pnpm security:upstream` daily and before publication. The monitor compares [PostgreSQL 17 fixes](https://www.postgresql.org/support/security/17/) with the tested patch version and checks [pgvector tags](https://github.com/pgvector/pgvector/tags) and [published advisories](https://github.com/pgvector/pgvector/security/advisories). At implementation the check read 97 PostgreSQL rows through 17.12, pgvector v1.0.0 and no published repository advisories. This does not cover private disclosures or every distribution.

Treat failed requests, changed upstream formats, new tags or advisories as blocking review. Inspect applicability, update both Dockerfile pins and runtime tests as appropriate, then rebuild and rescan both architectures. Keep published advisories blocking until an explicit reviewed applicability rule is added. Ensure an owner subscribes to scheduled Actions failures.

## RC-06c • Workflow boundaries

Pin external actions to full commits and disable checkout credential persistence. CI, advisory monitoring and scheduled image checks have read-only repository access. Only the manually dispatched main-branch candidate job in this repository can publish packages and attestations. Review workflow changes as privileged code. Keep runner credentials ephemeral. Require independent repository protections for main. `pnpm test:security` exercises workflow policies and negative cases. Run actionlint when changing workflow syntax.

## RC-06d • Signed application inventories

Download the successful **Release candidates** artifact for each platform into separate directories. Preserve scanned.json byte-for-byte alongside web.cdx.json, api.cdx.json and worker.cdx.json. Trivy inventories the registry manifests by digest in CycloneDX format. The signed summary binds their SHA-256 checksums, component counts and npm coverage to the same images and platform as the vulnerability scans.

With read-only access to GHCR and GitHub attestations, run `node infra/security/sbom.mjs verify /absolute/candidate-directory`. This verifies GitHub provenance for the summary and all three images against the candidate workflow on main, a GitHub-hosted runner and the source commit. Check the successful run and commit independently. The staging and release commands repeat these checks and enforce freshness. A local scan or legacy artifact without these files cannot approve a release. Obtain a new attested set before proceeding. Archive artifacts in restricted storage before their seven-day expiry.

The security tests inject a verifier to exercise successful and failed verification without credentials. The real GitHub signing path requires an authorised workflow run. No local fixture qualifies for promotion.
