# Staging isolation

RC-05a targets a dedicated Australian staging account in Sydney provisionally. No account is selected by default. Require private subnets in two availability zones, controlled outbound HTTPS and an operator security group. Managed PostgreSQL 17 uses encrypted storage, a managed administrator secret, deletion protection and 14-day automated backups. The API never receives the administrator secret.

Run Terraform 1.9+ in infra/hosting/aws with `terraform init -backend=false`, `terraform validate` and `terraform test`. The tests use the mock provider. They cannot establish account permissions, network reachability or recovery performance.

RC-05b uses one Linux AMD64 Fargate task per enabled slot. The web and API containers share loopback for SSR. An internal HTTPS load balancer per slot routes /api to Nest and other paths to TanStack Start. The private preview names keep both versions addressable. Digest locks, signed provenance, scoped secrets and controlled egress are prerequisites.

RC-05c switches one private DNS alias so API and web routes move together. DNS caches may temporarily retain the prior endpoint. Keep schema changes backwards compatible and keep both services running. No change to public DNS is included.

RC-05d uses a new protected PostgreSQL instance in a separate security group for recovery. A local logical restore exercises application invariants. Only a timed cloud rehearsal can establish actual recovery objectives. See the [operating procedure](../runbooks/STAGING.md).
