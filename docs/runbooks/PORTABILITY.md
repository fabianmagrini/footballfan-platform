# Infrastructure portability

## INF-01 • Define the staging contract

Sydney, isolated staging account or project, private encrypted PostgreSQL 17, 14 daily backups and PITR, two independently addressable AMD64 slots, one shared HTTPS origin and no production credentials. Keep one verified web/API pair per slot. Require restricted outbound access, scoped identities and operator-only previews. No public DNS or upstream feed changes. Target 99.5% monthly public read availability, RPO ≤24 hours and RTO ≤4 hours. Measure restored application invariants before declaring recovery. Database backups and PITR log retention are separate settings.

Use pnpm test:hosting and mock Terraform plans described below. An offline pass permits evaluation only.

## INF-02 • Separate provider traffic checks

The existing AWS switch command retains Route 53 validation under aws/traffic.mjs. GCP uses a regional URL map with two permanent preview hosts. Its adapter checks the staging project and both backends and rejects unrelated changes. Use an isolated traffic plan only. The common switchTraffic function tests both previews and reverses a failed post-switch check. Failed apply or failed reversal requires manual reconciliation. Run pnpm test:hosting and the existing AWS mock suite.

## INF-03 • Stage a Cloudflare cache policy

The edge root owns a zone-level cache phase. Inspect and import or reconcile existing rules before any application. Never replace a shared phase blindly. Only proxy the apex after authenticated origin access and Full (strict) TLS validation. Keep private staging DNS separate. Preserve no-store, X-Reader-Version and request IDs. Test withdrawal across the edge, private sessions, search and query-bearing assets. Mock tests validate configuration only. See [Cloudflare Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/).

## INF-04 • Model Sydney staging

Use [GCP bootstrap and protected state](GCP-BOOTSTRAP.md) for new projects and state migration. The gcp Terraform root expects a dedicated ff-staging-* project. Use [private SQL](PRIVATE-SQL.md) for the VPC, subnet and peering or reconcile pre-existing infrastructure. Supply restricted egress, proxy-only subnet, APIs, IAM, versioned Secret Manager connection URLs with verified TLS, and the footballfan Artifact Registry repository. Cloud SQL Enterprise retains 14 daily backups and seven days of transaction logs. Keep admin, migration, runtime and job credentials separate. Staging logs connections, disconnections, lock waits, checkpoints and all temporary files. Restrict log access and review retention and ingestion cost before activation. Bootstrap the database roles, extensions and schema before starting services. Connect the URL map to an operator-only HTTPS frontend with internal DNS and authorized Cloud Run invocation. Never grant public invoker. These dependencies are outside this module.

Two Cloud Run services each pair the web ingress with its API on port 3001. FF_LOCAL_API=true enables only the fixed loopback proxy. Forwarding client IPs is deliberately disabled. Qualify per-instance IP throttling and trusted client identification before public traffic. Cloud Run ingress and provider-specific restrictions need hosted validation.

## INF-05 • Separate continuous ranking from scheduled jobs

Local and AWS retain embedded ranking. Cloud Run sets FF_RANKING_MODE=external. Run pnpm ranking:run with COMMUNITY_DATABASE_URL in a dedicated long-lived process. It serializes five-second batches, retries after failures and drains on termination. Job slot selection is independent of traffic. With job_slot unset there are no workers. Setting it plans zero ranking replicas and paused Scheduler definitions targeting finite poll and delivery commands. Ingestion remains explicitly disabled. Provision scoped ff-poll, ff-delivery, ff-scheduler and ff-ranking identities and secrets separately before activation. Validate worker pool availability, networking, scheduler invocation permissions and feed capacity in Sydney first. See [Cloud Run jobs](https://docs.cloud.google.com/run/docs/create-jobs).

## INF-06 • Qualify managed PostgreSQL

Build the API first. On an authorized staging network supply QUALIFICATION_DATABASE_URL for the ff_staging database, with no URL options and a non-superuser qualification role. Provide QUALIFICATION_CA for private trust roots. Run pnpm db:qualify --staging. It requires verified TLS, PostgreSQL 17, complete migration history, simple full-text matching, vector, halfvec distance and a temporary HNSW index. It never installs extensions. Capture the actual version and validate supported extension policy separately. Existing container tests retain the exact local version pin. The DB regression suite now rejects missing migration rows including 011 and 012.

## INF-07 • Verify immutable registry copies and staging switches

Keep GHCR as provenance authority. After separate approval, mirror each role by source digest using a manifest-preserving copier into australia-southeast1-docker.pkg.dev/PROJECT/footballfan/ROLE. No registry writes are performed by preparation. With gh and crane authenticated read-only run `node infra/hosting/prepare.mjs blue/scanned.json green/scanned.json --gcp ff-staging-example` outside CI. Require successful exit before installing the output as private Terraform variables. Supply complete signed AMD64 inventories and the green candidate's signed rehearsal against blue. Check the verified commits against the intended release. The adapter hashes returned manifest bytes and rejects a changed digest, wrong registry or stale rehearsal. For the original AWS map omit the last two arguments.

For authorized private staging only, inspect a saved plan and confirm workers are paused. With exclusive change control, current approved inputs and healthy slots the existing switch command takes an optional final gcp argument. It verifies the live slot header, validates a single URL-map change, then checks slot identity and reader freshness. Keep the shared URL and both preview hosts behind the authenticated operator gateway. Never use the staging switch for production. The [release approval and ledger requirements](PROMOTION.md) still apply.

## INF-08 • Model expenditure and alert thresholds

Run `node infra/hosting/cost.mjs infra/hosting/example-cost.json`. The example is a sensitivity test in AUD, not a quote. Replace the rates with the same currency and Sydney SKUs for a regional 2 vCPU / 7.5 GiB database, paired service CPU and memory, allocated database storage, ranking uptime, two batch jobs and requests. Supply separate monthly allowances for networking (including load balancer, private egress and edge), backups, registry and logs. Reconcile against invoices and include support and tax separately. The worked example totals AUD 452.05 and triggers all thresholds against an illustrative AUD 400 allowance.

The optional billing input requires a verified billing account, matching numeric project ID, account currency, monthly amount and Monitoring email channel. Alerts at 50%, 90% and 100% do not cap spend. At 50% check the forecast, at 90% freeze optional work and at 100% escalate to the budget owner. Require delivery confirmation before launch. Review [Cloud SQL pricing](https://cloud.google.com/sql/pricing), [Cloud Run pricing](https://cloud.google.com/run/pricing) and [billing controls](https://docs.cloud.google.com/docs/get-started/learn-about-billing).

## INF-09 • Rehearse local staging and rollback

Run `bash infra/hosting/check.sh` from the root with Terraform 1.17.2. It initializes locked providers without a backend and runs mock tests in all four roots. Run `pnpm build`, `pnpm test:hosting`, then `pnpm test:portability` with TEST_DATABASE_URL pointing at disposable loopback PostgreSQL 17. Reserve ports 3001, 14173, 14174, 14175 and 14176. The test creates an isolated schema and starts two web processes, a shared API and external ranking consumer. It exercises real HTTP requests, simulates routing, injects a failed feed and checks rollback. It closes its processes and removes its test schema. The CI recovery drill exercises a logical restore into another container with vector support.

### Before hosted acceptance

1. Approve provider, project ID and number, private network, cost inputs, trusted issuer, secret scopes, restricted roles and retention. Verify worker pool availability in Sydney. Confirm alert delivery with the on-call owner.
2. Check a real saved Terraform plan for provider normalization, replacements and IAM drift. Require separate authorization for any infrastructure application. Keep both synthetic preview slots private. Verify proxy throttling, signed registry copies and source rights. No ingestion, public DNS or production access is implied by a local pass.
3. Verify both previews and the live header, then test promotion and controlled rollback. Capture reader version forwarding, withdrawal latency, blocked private responses and sustained load. Confirm background delivery recovery without duplicate processing.
4. Record an identified synthetic write, then a simulated incident. Restore to a new isolated private instance with no outbound access or job credentials. Never overwrite the source. Validate database capabilities, migration history, rights, audit history, queue state, votes and reader endpoints against the expected snapshot. Record the last recovered write, incident timestamp and verified service timestamp. Use measure in infra/hosting/recovery.mjs to reject results outside the recovery objectives. Keep hosted evidence private and separate from local results.
