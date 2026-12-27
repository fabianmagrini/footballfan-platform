# PRE-12 · Spending controls and emergency hold

Named staging budgets combine the verified hosting and state project numbers from the bootstrap output. Set billing.state_number separately from billing.project_number. Check both are billed to the reviewed AUD account. Confirm the monitoring channel by test delivery. Preserve current profile thresholds and add actual and forecast alerts at the full target. The reviewed ceilings and cost models are unchanged. Include DNS, KMS, retained versions, audit logs, email, provider allowances and residual SQL costs in the owner review.

Treat a missing budget, unexplained growth or forecast breach as a deployment hold. At the first warning compare spend by service against the forecast. Escalate projected or actual target breaches immediately to the billing owner. Alerts may be delayed. They cannot enforce a hard cap.

## Emergency procedure

1. Freeze promotion and new traffic, record spend, preserve evidence and page the accountable operator. Revoke optional outbound authorizations. Pause scheduler jobs and cancel running work through the authorized incident path.
2. Review an isolated staging change with spend_hold true. Verify both slots reduce minimum instances to zero, scheduler stays paused and worker pool stays at zero. New requests receive an uncached 503. Batch and mail processes started with FF_SPEND_HOLD=true exit before external work. Stop independently running operator processes too. Confirm old revisions receive no traffic. This is a reversible workload stop, not project deletion.
3. Check database readiness, backups, storage, key availability, monitoring and state access. Do not disable billing, delete data or destroy keys. Residual charges continue. Review any database stop separately with recovery owners. Reconcile late billing data and track remaining cost.
4. Resume only after root cause review, budget acceptance and operator approval. Verify the private reader and rollback path before restoring traffic. Do not restart ingestion, mail or schedules automatically.

Run bash infra/hosting/check.sh and pnpm test:portability after building with disposable PostgreSQL. The rehearsal starts a held server, checks API, page, asset and login rejection and database readiness, and starts each held job without credentials. No billing account or deployed service is touched.
