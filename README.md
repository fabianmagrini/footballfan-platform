# Football Fan

Football Fan is a story-first football intelligence platform for [footballfan.com.au](https://footballfan.com.au). It groups reporting about the same event, makes evidence and uncertainty visible, and supports informed fan discussion. The product specification is in [football-intelligence-platform-spec.md](./football-intelligence-platform-spec.md).

Start with the [documentation home](docs/README.md) and [current deployment status](docs/STATUS.md). Hosted activation remains on hold.

The platform includes editorial review, identity and membership controls, community moderation, private AI proposals, operating profiles, release rehearsals and a responsive reader experience, contract-validated NestJS API, permission-gated ingestion worker, pure domain policies, fictional fixtures, and automated quality gates. The API reads PostgreSQL when DATABASE_URL is set. Development without a database uses the in-memory fixture.

## Operating profiles

Development defaults to local. After building, use `pnpm profile:compare personal beta` or `pnpm profile:test` to review capacity, cost and unresolved gates offline. See the [operating profiles runbook](docs/runbooks/PROFILES.md) for local, personal, beta and production. Check the [Sydney pricing worksheet](docs/runbooks/COSTS.md) for model assumptions and cost risks.

## Authentication

See the [Better Auth runbook](docs/runbooks/IDENTITY.md) and [ADR 0032](docs/adr/0032-better-auth.md). Local uses fixtures. Google sign-in for invited members is implemented offline. Hosted activation is on hold.

## Quick start

Use Node.js 22.22.2 or newer on the 22 line, Corepack and Docker for infrastructure and drills. Install Trivy for local security checks.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`; the API health endpoint is `http://localhost:3001/api/v1/health`.

For the richer offline experience install PostgreSQL 17 binaries, then choose **one** startup command. If PostgreSQL is outside PATH, set PG_BIN to its bin directory. Use an empty local environment with no database URLs or hosted credentials.

| Command       | Experience                                                                                |
| ------------- | ----------------------------------------------------------------------------------------- |
| pnpm dev      | Watch mode with a single in-memory fixture by default                                     |
| pnpm dev:db   | Watch mode with durable demo content and the local fixture guards                         |
| pnpm dev:demo | Built private reader, simulated Google accounts, real Better Auth sessions and staff TOTP |

For the guided demo visit [localhost:3000/demo](http://localhost:3000/demo) in Chromium. Choose Contributor, request a local invitation, then sign in offline. Use Leave private site before switching roles. Follow the [local runbook](docs/runbooks/LOCAL_DEVELOPMENT.md) for staff setup, verification and shutdown.

Run the workspace checks

```bash
pnpm check
pnpm format:check
```

**Existing PostgreSQL users** should [back up and transfer their data](docs/runbooks/LOCAL_DEVELOPMENT.md#changing-the-postgresql-runtime) before starting Compose. The new runtime uses a fresh volume.

For a new database, build and verify the image before starting PostgreSQL.

```bash
bash infra/verify-postgres.sh
docker compose up --no-build -d --wait postgres
export DATABASE_URL=postgresql://footballfan:footballfan@localhost:5432/footballfan
pnpm build
pnpm db:migrate
pnpm db:seed
pnpm dev
```

See [hardening and database tests](docs/adr/0003-public-reads-and-job-delivery.md) for the separate PostgreSQL gate. Export runtime variables in the shell when overriding defaults.

The reader uses [TanStack Start and Query](docs/adr/0004-tanstack-start.md). Use the Node version in Quick start. The compiled SSR smoke test needs the API running on port 3001.

See [reader persistence](docs/adr/0005-reader-storage.md) for deployment, tests and rollback.

See the [responsive shell guide](docs/FE-06.md) for Chromium setup and `pnpm test:shell`.

See the [story experience guide](docs/FE-07.md) for the timeline contract and correction tests.

See [SEO infrastructure](docs/FE-08.md) for metadata, crawler defaults and release checks.

Run `pnpm test:e2e` for Chromium, Firefox and WebKit or `pnpm test:a11y` for accessibility checks. See the [browser guide](docs/FE-09.md) for installation and reports.

## Editorial review

See [H7 operations](docs/H7.md) for the `/editorial` console, identity setup, database migration and `pnpm test:editorial` browser journey.

## Design system

Run `pnpm storybook` for the [component catalogue](docs/FE-05.md) on port 6006. Run `pnpm storybook:build` for static verification.

## Repository map

- `apps/web` — TanStack Start reader, contributor, moderator and editorial application.
- `apps/api` — REST/BFF boundary. Repositories are replaceable application ports.
- `apps/worker` — PostgreSQL job runner and [source ingestion](docs/adr/0006-ingestion.md).
- `packages/contracts` — canonical Zod schemas and shared API types.
- `packages/domain` — pure lifecycle, ranking, and safety policy.
- `packages/observability` — shared metrics and tracing.
- `packages/config` — validated runtime configuration and safe defaults.
- `docs` — architecture, ADRs, security, operations, and delivery guidance.
- `evaluations` — versioned, rights-cleared AI evaluation fixtures and policy gates.

## Development principles

Work in thin vertical slices that leave the main branch releasable. Put business rules in `packages/domain`, validate all untrusted boundaries with canonical contracts, and keep database/provider details behind interfaces. No UI or AI worker may write directly to another module's tables. Automated publication remains off until the documented evaluation and editorial gates are met.

See [CONTRIBUTING.md](./CONTRIBUTING.md), [AGENTS.md](./AGENTS.md), and [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) before changing the system.

Feature-specific migration numbers below identify when a feature was introduced. Apply the complete [migration inventory](docs/architecture/DATABASE.md) in order.

## Source ingestion

Run `pnpm build` and apply `pnpm db:migrate` before starting the API or workers. With TEST_DATABASE_URL pointing to a disposable PostgreSQL instance, `pnpm test:ingestion` runs the synthetic ingestion and editorial integration suite without publisher access.

Ingestion defaults off. Once operators approve sources, configure DATABASE_URL and schedule `pnpm ingest:poll` with INGESTION_ENABLED=true for one due source per invocation. Schedule `pnpm ingest:deliver` separately for up to 100 pending observations per invocation. These commands do not run under dev. See the [ingestion ADR](docs/adr/0006-ingestion.md) for supported formats, retry and recovery.

## Community

[H9](docs/adr/0007-community.md) adds PostgreSQL discussion, revocable votes, private reports and a moderator workspace to story pages. Apply migration 004 with `pnpm db:migrate` after building. The fixture-only server has no community storage. See .env.example for issuer configuration. Link suggestions default off.

For a self-contained test with generated identities, set TEST_DATABASE_URL to a disposable PostgreSQL database and run `pnpm test:community` followed by `pnpm test:community:browser`.

## Editorial AI proposals

Apply migration 005 after building. Generation defaults off and requires AI_PROPOSALS_ENABLED=true plus explicit source rights. In the editorial workspace, select a pending story and open AI proposal review. The local adapter extracts permitted headline text for private evaluation. Feedback and publication use separate actions. No external model credentials are needed.

Run `pnpm test:ai` after building. Release verification also requires a private, candidate-bound assessment using `pnpm ai:audit /absolute/private/ai-audit.json`. See [proposal architecture](docs/adr/0008-ai-proposals.md) and the [evaluation guide](evaluations/README.md) for constraints and release criteria.

## Release operations

See [operational readiness](docs/runbooks/OPERATIONS.md) for isolated incident rehearsals, retention schedules, publisher permissions and candidate sign-offs.

Use the [acceptance matrix](docs/runbooks/ACCEPTANCE.md) to run `pnpm test:acceptance` with a disposable database and review the remaining launch gates.

See the [performance runbook](docs/runbooks/PERFORMANCE.md) for Web Vitals, mixed catalogue load testing and regression budgets.

See the [observability runbook](docs/runbooks/OBSERVABILITY.md) for structured logs, OTLP configuration, Grafana dashboards and the local alert drill.

Run `pnpm test:security` for offline policies and `pnpm security:upstream` for live upstream checks. See [release security](docs/runbooks/SECURITY.md) for signed inventory verification.

See the [release runbook](docs/runbooks/RELEASE.md) for security scans, readiness probes, telemetry, drills, evidence and rollback. After building the app and verifying the database image, run `pnpm test:load` and `pnpm test:recovery` with local Docker. They create isolated synthetic clusters. Use the [candidate procedure](docs/runbooks/RELEASE.md#application-candidate-procedure) to lock and scan all three application images. Review the [promotion and rollback gates](docs/runbooks/PROMOTION.md). Run `pnpm test:release` to verify the evidence checker. Running `pnpm release:check` without a completed private evidence file intentionally fails.

## Cross-client reader updates

Run `pnpm build` and `pnpm db:migrate` before starting the updated API. Migration 006 adds the reader version used by foreground tabs to reconcile publication, correction, withdrawal and source rights changes. Follow the [FE-10 rollout notes](docs/adr/0010-reader-invalidation.md) for proxy configuration, cache purging and verification.

See [community and reader extensions](docs/adr/0021-community-reader.md) for identity configuration, account controls, moderation, ranking and discovery.

See [GCP bootstrap and protected state](docs/runbooks/GCP-BOOTSTRAP.md) for isolated projects, offline backend checks and recovery. The [GitHub federation probe](docs/runbooks/GITHUB-FEDERATION.md) is disabled by default. Keep hosted environments disabled pending approval.

See [Portable staging](docs/runbooks/PORTABILITY.md) for the AWS and Google Cloud adapters, Cloudflare rules, cost model, local rehearsal and outstanding hosted checks. Run `bash infra/hosting/check.sh` for mock Terraform plans and `pnpm test:hosting` for the provider controls.

## Deployment preflight

After building on a clean checkout, run `pnpm --silent preflight personal demo42` for an offline [prerequisite report](docs/runbooks/PREFLIGHT.md). Exit 2 means deployment remains on hold. No provisioning or live verification is performed.
