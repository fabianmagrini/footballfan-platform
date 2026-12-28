# First local session

Use a clean terminal without inherited provider credentials, deployment settings or database URLs. Install Node 22.22.2 or a later 22.x release and Corepack. Check the package manager pin in [package.json](../../package.json). Work from the repository root.

```sh
node --version
corepack enable
pnpm --version
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

Open http://localhost:3000 and follow a story to its evidence. In a second terminal run `curl -fsS http://localhost:3001/api/v1/health`. Expect a JSON status of ok. The fixture reader needs no PostgreSQL, tenant or cloud account. Stop the development process with Ctrl+C.

## Choose a workflow

- For components, run `pnpm storybook` and open the printed URL. Check narrow and wide states plus keyboard focus.
- For persistent workflows, follow [database setup](../../README.md#quick-start) with Docker and Trivy. Build before migrating. Export DATABASE_URL in the process shell. Use synthetic data only.
- For integration tests, create a separate disposable local PostgreSQL 17 database. Point TEST_DATABASE_URL only at that database. Never reuse an application database for test cleanup. Prefer a fresh disposable schema or database over deleting a Docker volume. Follow [backup instructions](../runbooks/LOCAL_DEVELOPMENT.md) for existing data.
- For browser tests, follow [acceptance setup](../runbooks/ACCEPTANCE.md). Stop dev servers first. Shared ports require serial execution.

## Find the change

Start at [web routes](../../apps/web/src/routes), [API controllers](../../apps/api/src) or [worker entry points](../../apps/worker/src). Compare the input contract and domain test before changing a handler. Debug a missing story by comparing its API response and reader version with the rendered route, then inspect visibility and source permissions. Avoid printing cookies or signed headers. Finish with `pnpm check` and `pnpm format:check`.
