# 0023 • Operating profiles

Use four code-reviewed capacity policies shared by runtime and offline tools. Keep environment identity, state, secrets and approval separate. Local remains the default. Personal and beta share a single application slot with request-bound CPU. Production uses the existing paired slots and independent ranking worker. Derive a checked Terraform projection from the contracts package. Never execute infrastructure changes from the profile CLI. Retain the existing GCP staging layout for callers without a profile.

See [operations](../runbooks/PROFILES.md) for constraints, estimates and promotion evidence.

Personal uses the API process health endpoint for Cloud Run startup so database congestion can be handled independently. Preserve database readiness for traffic checks. Keep all other startup targets unchanged. See the [Personal assessment](../runbooks/GCP-BOOTSTRAP.md#lean-personal-deployment-assessment).

Personal separates capacity errors from mutation outcomes. Commit evidence is request-scoped. The shared web panels rely on the existing actor-bound database receipts when a user repeats a supported community, reader, moderation or editorial write after a same-tab reload. See [mutation recovery](../runbooks/GCP-BOOTSTRAP.md#confirming-mutation-outcomes) for limits and verification.
