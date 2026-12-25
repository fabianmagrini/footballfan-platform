# RC-05 • Staging operations

This runbook covers AWS. See [portable staging](PORTABILITY.md) for the Google Cloud evaluation, edge policy and provider-neutral qualification steps.

Status: proposed AWS Sydney environment. No billable resources or public access are required for tests. Live provisioning requires an approved dedicated account, operator role and budget. Two internal load balancers and RDS incur charges even with no tasks running. See [architecture](../adr/0013-staging.md).

## Prepare

Run `pnpm test:hosting`, `pnpm test:release` and `pnpm test:recovery` after building the app and database image. Run the Terraform mock checks in the ADR. None of these authorises deployment.

For a real environment use a private runner in the staging VPC. Use short-lived credentials and encrypted, locked remote state. Configure the backend separately before applying. Keep plans, JSON outputs and secret values outside Git. Verify the AWS identity and region before each operation.

Supply these Terraform variables in a protected auto.tfvars file under infra/hosting/aws.

- staging_account, vpc and subnets identify the dedicated account and private subnets across at least two zones. operator_sg permits the runner to reach the private HTTPS endpoints and recovery instance. Provide an approved managed prefix list as https_destinations for registry, blob downloads, logging and Secrets Manager. Verify private routing and egress filtering.
- zone identifies the staging private hosted zone. certificate covers staging.footballfan.com.au and *.staging.footballfan.com.au. monitoring_key is the regional KMS key ARN with CloudWatch Logs and performance monitoring permissions.
- execution_role is the Fargate task execution role ARN with scoped log and secret access. registry_secret is the ARN of a read-only GHCR credentials secret. database_secret references a separate least-privilege PostgreSQL URL with verified TLS. Never inject the administrator login. Validate RDS CA trust from the actual runtime before use.
- enabled_slots starts empty. active_slot starts null. The worker has a task definition only. No scheduler or ingestion permission is granted.

## Deploy

1. Download and review the two approved AMD64 [signed inventory sets](SECURITY.md#rc-06d--signed-application-inventories) from successful [candidate runs](RELEASE.md). Check independent approvals and compare commits with the intended baseline and candidate. With read-only registry and attestation access run `node infra/hosting/prepare.mjs blue/scanned.json green/scanned.json > infra/hosting/aws/images.auto.tfvars.json`. Stop on any failure. Review the generated image map. This command verifies signatures and checks summaries. Authenticate the original workflow artifacts separately.
2. In infra/hosting/aws use `terraform plan -out=review.tfplan`. Review the exact changes and costs before applying the saved plan. Provision privately with both services idle. Bootstrap separate database roles and run additive migrations once from the verified API image with an isolated migration identity and database access. Verify backups and restore capability before enabling a slot.
3. Enable blue, wait for service stability and verify its preview through the operator network. For the first deployment only, set active_slot to blue and review a separate initial DNS plan. Before subsequent promotions update only the inactive image set, enable both slots and retain the old tasks. Reject changes to the live tasks, database or active route during candidate deployment.
4. From the repo root run `node infra/hosting/switch.mjs blue green --apply-staging` during an exclusive change window. The script probes both previews, accepts a saved plan changing only the expected staging alias, waits 90 seconds, checks that local DNS resolves exclusively to the intended preview addresses and probes the shared origin. On a failed post-switch probe it attempts the reverse change and checks again. Keep both slots healthy while caches expire. Verify DNS and target request logs independently. A failed Terraform operation may leave an uncertain state. Freeze subsequent changes, inspect Route 53 and Terraform state, then reconcile. Update active_slot in the protected variables to match the verified destination before the next plan.
5. Drill manual reversal with the opposite arguments. Record digests, timestamps, routing observations, availability, request latency and reader version behaviour. Do not use this procedure for production.

## Managed restore

1. Stop synthetic writers. Capture the last committed marker, table fingerprints, workflow invariants, latest backup status and approved UTC restore point. Allow the point to enter the RDS restorable window. Record the simulated incident time independently.
2. Run `node infra/hosting/restore.mjs UTC_POINT --plan` with an ISO timestamp ending in Z. This reads Terraform outputs and AWS metadata. Review the source identity, subnet group, operator-only security group, encryption, quotas and cost. After approval use the same point with `--restore-staging` once. The command initiates a [new RDS instance](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html) outside Terraform. Record its ID immediately. Do not blindly retry a timeout.
3. Wait for availability. Check encryption, private access, endpoint identity and TLS. From the isolated runner compare the restored marker and fingerprints, migrations, audit, vector indexes, permissions and pending work. Exercise a separate application copy against the restored endpoint with writes and outbound jobs disabled. Never redirect the live database secret during a drill.
4. Record incident, lastVerifiedWrite confirmed in the restore and verifiedService as UTC instants. Call `measure` in infra/hosting/recovery.mjs. Require recovery within four hours and confirmed data loss window at most 24 hours. Missing evidence blocks approval. Escalate any failure. Retain redacted evidence, arrange separately approved cleanup of the protected drill instance and confirm charges cease.
