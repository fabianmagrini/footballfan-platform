# Verification strategy

Start with the smallest test that fails for the reported behaviour. Add an integration test when data crosses a process, permission or persistence boundary. Run commands from the root after installing dependencies and building.

| Scope                | Check                                                              | Evidence and prerequisites                                                                 |
| -------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Contracts and policy | `pnpm test`                                                        | Workspace unit tests. Database suites may skip without a URL                               |
| Identity             | `pnpm test:identity` and `pnpm --filter @footballfan/api test`     | Synthetic claims, local provider adapters and negative cases                               |
| Storage              | `pnpm test:db`                                                     | Disposable PostgreSQL 17 and TEST_DATABASE_URL required                                    |
| Ingestion and rights | `pnpm test:ingestion`                                              | Isolated database, controlled feed fixtures                                                |
| Reader               | `pnpm test:e2e`                                                    | Installed Playwright engines. Check keyboard navigation and axe results                    |
| Full acceptance      | `pnpm test:acceptance`                                             | Combines database, AI, community, staff and browser scenarios. Reserve ports 3001 and 4173 |
| Hosting              | `pnpm test:profiles`, `pnpm test:hosting`, `pnpm test:portability` | First two offline. Portability also needs disposable storage and built apps                |
| Release              | `pnpm test:security`, `pnpm test:release`, `pnpm test:operations`  | Local evidence validation only                                                             |
| Workspace            | `pnpm check` and `pnpm format:check`                               | Build, types, lint, tests and formatting                                                   |

Run shared browser suites serially. Use [acceptance setup](../runbooks/ACCEPTANCE.md) and check the [workflow](../../.github/workflows/ci.yml) for additional services and artifact checks. Record command, commit, pass and skip counts, environment and residual risks. Never attach authenticated traces, personal data or real tokens. A successful workspace check alone does not establish deployment readiness.
