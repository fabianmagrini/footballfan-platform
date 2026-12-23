# Local development

Follow the [quick start](../../README.md) for the in-memory reader or the PostgreSQL commands in the same document for durable mode. Export DATABASE_URL in the shell running pnpm dev. The API reads environment variables directly. Rebuild before running the migration and optional synthetic seed commands. Use a separate disposable database via TEST_DATABASE_URL for pnpm test:db. Never seed production. See [H5](../adr/0005-reader-storage.md).

## Changing the PostgreSQL runtime

The new Compose project configuration uses footballfan-postgres-alpine17. Keep the original footballfan-postgres volume and previous image for rollback. Never mount the Debian data directory into Alpine or run `docker compose down -v` on the project.

1. Run `bash infra/verify-postgres.sh` to build and check the replacement. Alternatively run `pnpm db:image`, `pnpm security:db` and `pnpm test:postgres` with local Trivy. Stop application writers and workers. Verify the existing running container uses the original volume and record its image ID and volume name. If stopped, start the old service with its previous configuration first.
2. From the project directory, back up the original single-role local database. Store the archive securely outside the checkout. Stop on any failed command. Custom roles require separate provisioning.

```sh
umask 077
backup=$(mktemp "$HOME/footballfan.XXXXXXXX")
docker compose exec -T postgres pg_dump -Fc -U footballfan footballfan > "$backup"
docker compose exec -T postgres pg_restore --list < "$backup"
```

3. Rehearse on a fresh project with a unique name and no published ports. Wait for healthy status before restoring. Compare row counts, ordering of accented text, vector distances and index validity with the source.

```sh
docker compose -p ff-rehearsal run -d --no-deps --name ff-transfer postgres
docker inspect -f '{{.State.Health.Status}}' ff-transfer
docker exec -i ff-transfer pg_restore --single-transaction --exit-on-error -U footballfan -d footballfan < "$backup"
```

4. After verification, stop and remove only the rehearsal container and its private volume. Stop the original database. Confirm the destination volume is new. Restore before running migrations or seed commands.

```sh
docker compose stop postgres
docker compose up --no-build -d --wait postgres
docker compose exec -T postgres pg_restore --single-transaction --exit-on-error -U footballfan -d footballfan < "$backup"
```

5. Repeat the comparisons and check API readiness before enabling writers. On failure stop the new service, restore the previous Compose configuration and start the recorded image with its original volume. Reconcile any writes made after cutover before resuming traffic.

A disposable Debian-to-Alpine rehearsal preserved São Paulo and Zürich records, expected distances and a valid HNSW index after restart. This covers synthetic data only.
