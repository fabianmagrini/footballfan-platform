# Release candidate identity

## RC-01 • Immutable deployment set

The managed database is outside the three application roles (spec §15.1). Use one lock per Linux platform. Hash compact UTF-8 JSON in commit, platform, images order with web, api, worker keys in that order. This SHA-256 identifies the set for approvals. Deploy each role by its own fully qualified repository and manifest digest. Keep unchanged roles pinned when updating one service. Reissue evidence whenever the set changes. The lock does not prove provenance.

## RC-02 • Registry verification

Hash the remote single-platform manifest and compare its config digest with Trivy's image ID and platform. Reject indexes, scanner failures, absent package results, detected end-of-life systems and any HIGH or CRITICAL findings. Require scans within 24 hours and vulnerability data within 48 hours at review. These are initial local policy choices. Refresh the scan and its approval before expiry. A summary is review evidence, not a signature. Review package coverage and verify the build provenance independently.

## RC-03 • Rehearsal

The manual workflow records successful summaries against the selected checkout. Local CLI tests in an isolated Git repository used a public Wolfi static image in all three slots to exercise the success path. A stock Alpine image failed all three scans. A dirty checkout failed lock creation and a clean scan without approvals failed release review. These fixtures supply no application release evidence.
