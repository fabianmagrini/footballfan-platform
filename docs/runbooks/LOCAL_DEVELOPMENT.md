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

## LOCAL-01

Run pnpm dev on Node 22 with dependencies installed. The API uses the build tsconfig and restarts its loopback process on successful recompilation. A failed build leaves the previous good server available. Check http://localhost:3000/api/v1/health and edit an API source to exercise restart. No database is needed.

## LOCAL-02

On macOS or Linux install PostgreSQL 17 binaries on PATH or set PG_BIN to their absolute bin directory. Run pnpm dev:db in place of pnpm dev. pnpm local:db only prepares the database. Ctrl+C stops the app. Use pnpm local:stop to stop PostgreSQL. Data and the generated SCRAM password persist under ~/.footballfan/local-17 with owner-only permissions. Port 55478 is loopback only. Never reuse the demo database or password elsewhere. Test with node --test apps/api/scripts/local/persistence.check.mjs while the app is stopped. The test restarts only the dedicated cluster.

## LOCAL-03

In dev:db or dev:demo search for Harbour, compare Latest with Discussed and follow Coast United. Six public fixtures include a correction, a signing, a disputed vote and a loan rumour. Valley Athletic begins in the private review queue. Repeat startup preserves edits and decisions. The stories.check.mjs test verifies search, evidence, repeat seeding and production exclusion.

## LOCAL-04

The five demo identities have fixed synthetic email addresses and distinct actor IDs. Reader has read-only access. Contributor participates. Moderator requires a fresh code to moderate. Editor and administrator need a fresh code for editorial review. Run roles.check.mjs for the grant and denial matrix. These fixtures belong only to the isolated demo process.

## LOCAL-05

Run pnpm dev:demo from a clean local shell with the same PostgreSQL prerequisites as LOCAL-02. The command builds a snapshot. Restart to see code changes. Use Chromium and http://localhost:3000/demo on a trusted single-user computer. Do not expose ports 3000, 3001 or 55478. The server allows fictional accounts only. Staff roles are selectable by anyone using the machine. No Google client, email, cloud project or live publisher is needed.

1. Select contributor and request a local invitation. The form fills the single-use code. Sign in offline. Returning accounts can leave the field empty.
2. Open a story, choose Start participating to obtain a community proof. Try voting, then open Following to save preferences. Reader can browse but cannot participate.
3. Use Leave private site before changing roles. Select editor and request an invitation. On first login add the displayed test key to an authenticator app, confirm setup and keep the test entry for future logins. Use a fresh code after the 30-second rollover to sign in at /editorial. Review the Valley Athletic item. Administrator uses the same editorial surface. Moderator uses the community surface.
4. Use Account security to sign out all devices. A new session requires a fresh sign-in. Keep the demo key and data private. Stopping the server preserves them.

With the app stopped, run pnpm local:stop if the cluster is running. Install the Chromium test browser with pnpm --filter @footballfan/web exec playwright install chromium --only-shell if needed. Run pnpm test:local. It uses a temporary home and a separate cluster on the same port, tests the watch server, persistence and role matrix, then drives Chromium through invitations, denied requests, staff enrollment, replay, fresh codes, editorial access, logout and revocation. Allow up to three code rollovers. Regular pnpm check does not start a database.

## LOCAL-06 and LOCAL-07

When the demo detects a replaced build it returns 503. Stop the demo and run pnpm dev:demo again. A server started before the guard was added also needs a restart.

WebKit may reject Secure cookies on localhost HTTP. For local HTTPS set FF_DEMO_CERT and FF_DEMO_KEY to the absolute paths of a locally trusted localhost certificate and key outside this checkout. Start the demo as usual, then open https://localhost:3000/demo. Do not change cookie attributes, trust unknown certificates or mix origins. For pnpm test:local set FF_DEMO_BROWSER to chromium, firefox or webkit. For HTTPS the Node readiness check also needs the local issuing CA in NODE_EXTRA_CA_CERTS. See the [reader verification notes](../product/FAN-EXPERIENCE.md).
