# PostgreSQL 17 runtime

## DB-01 • Runtime selection

The development pgvector 1.0.0 PG17 Trixie image produced 122 high and 2 critical findings. The postgres:17 CI image produced 114 high and 2 critical findings. These are package findings, including repeated CVEs. Both included critical libxml2 and Go standard library findings in the installed image.

Use the digest-pinned Alpine PostgreSQL 17 base. Upgrade the affected BusyBox packages from Alpine's signed repository and replace the bundled Go privilege helper with su-exec. The upstream scripts must have no remaining gosu calls. The default user is postgres. An isolated ARM64 probe verified PostgreSQL 17.12 startup, UID 70 and zero high or critical findings in the patched runtime. No scanner suppressions are used.

## DB-02 • Extension and existing data

A separate build stage verifies the pgvector 1.0.0 archive against SHA-256 and installs only the extension library, SQL, control files and license into the runtime. The ARM64 smoke test exposed an illegal instruction during a halfvec distance calculation with the initial build. Use portable conversion and disable CPU-specific dispatch on both architectures. Rebenchmark before relying on vector performance. The test checks network-isolated startup, non-root identity, extension version, halfvec distance and HNSW lookup on ARM64 and emulated AMD64.

Compose uses a separate footballfan-postgres-alpine17 volume. Alpine uses a different system user and C library. Do not reuse the Debian data directory. Use logical backup and restore for existing data. The previous named volume remains untouched.

## DB-03 • Shared verification

CI builds and scans the local image before database tests. Weekly jobs repeat this on ARM64 and AMD64. Load and recovery refuse implicit pulls. Run `bash infra/verify-postgres.sh` before the drills. The pinned scanner receives a read-only archive. Signed package updates can change the result of a fresh build, so record the exact promoted digest separately.

Local Trivy 0.76.2 (database updated 2026-12-23 19:14 UTC) reported zero high and zero critical findings on ARM64 and emulated AMD64. The scanner detected 46 Alpine packages and warned about missing Alpine 3.25 end-of-life metadata. Source-built PostgreSQL and pgvector lack independent package coverage. Review upstream advisories and base support before promotion.

The database suite passed 57 tests plus ingestion, community and browser checks. At 10,000 observations and 2,000 reads, feed and story p95 measured 6.77 and 6.76 ms. Recovery compared 21 tables and verified vector data and index restoration in a local 1.84-second drill.
