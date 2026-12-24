# RC-06 • Release security

Protect the existing per-platform lock without inventing a second image identity. Actions attest the precise scan report containing each CycloneDX file digest. Verification uses the existing GitHub trust root for both images and reports. This makes substitutions detectable even if an operator edits the private release checklist. Manual evidence stays separate and requires human review.

Dependabot proposes changes for review. A separate daily upstream check covers PostgreSQL and pgvector outside normal package inventory. Unknown results stop publication. Action pinning and credential checks run even on pull requests. See the [security runbook](../runbooks/SECURITY.md) for checks and remaining operational controls.
