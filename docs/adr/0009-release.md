# H11 • Operational boundaries

Keep public liveness independent of storage and test reader availability through a separate readiness probe. Collect structured access events and private, aggregate SQL snapshots without exposing an operational dashboard to readers. Deployments choose the collector and alerting system.

Use ephemeral Docker clusters for reproducible capacity and recovery smoke tests. These deliberately avoid operator-supplied database endpoints. Production readiness requires independently reviewed staging evidence bound to the release commit and digest. Neither CI nor the checklist grants deployment permission. See the [runbook](../runbooks/RELEASE.md).
