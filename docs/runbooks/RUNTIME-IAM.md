# PRE-07 · Runtime identities and rotation

The GCP hosting root accepts a rotation object for named staging profiles. Null preserves externally managed legacy IAM. Before using the managed option, import existing ff accounts and inspect effective inherited access. Keep deployment, database migrations, bootstrap, state writers and GitHub probes outside runtime roles. No secrets or keys are created. Check the scoped_rotation mock in staging.tftest.hcl with bash infra/hosting/check.sh.

The application account reads ff-runtime-db and, with Better Auth, the four scoped database URLs plus ff-google-secret and ff-identity-secret. Web and API share one Cloud Run service identity. Inject secret values only into API and treat both containers as one trust boundary. Each poll, delivery and ranking identity reads only its own URL. Scheduler receives job-specific invocation only. Keep schedules paused. Review Secret Manager access at secret scope because numeric pins alone do not prevent access to other enabled versions.

## Rotate

1. Inventory all active and rollback revisions. Issue a replacement credential with matching restricted database privileges out of band. Store a new secret version. Never put values into Terraform or logs.
2. Set the numeric db_secret_version, identity version or rotation.job_versions entry independently. Supply oldest_issued_at in UTC for the oldest still-active credential. Plans reject future or 90-day-old credentials. Alert the operator at day 75. The timestamp is an operator attestation and needs verification against provider records.
3. Review a saved plan and test a private revision with read, mutation denial and job isolation checks. Roll back to the previous numeric pin if checks fail. For suspected compromise revoke immediately and issue another clean credential.
4. Drain old connections and revisions, disable superseded versions and revoke old database credentials. Record version numbers, owner, verification and next due date without values. Confirm no residual grants before removal. Live rotation and denial drills remain pending.
