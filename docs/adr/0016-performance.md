# 0016 • Reader performance budgets

Accepted for CI.

Use a dedicated single-worker Chromium run against the built reader preview. Inject web-vitals only into lab contexts. Keep measurements outside production telemetry to avoid collecting browsing histories. Split results by page and profile and use deterministic workload counts and nearest-rank percentiles. Continue using the disposable PostgreSQL drill for mixed reads during editorial delivery.

Apply the specification's absolute timing limits across machines. Use a checked-in compressed asset baseline for relative regressions because browser timing depends on runner contention. Include lazy chunks to detect growth anywhere in the client build. The 10% allowance and CLS ceiling of 0.1 are engineering choices. Small samples provide a smoke test. Staging and real-device evidence remain necessary. See the [runbook](../runbooks/PERFORMANCE.md).
