# GCP project bootstrap and Terraform state

[ADR 0027](../adr/0027-gcp-bootstrap.md) defines the project and permission boundaries. **Offline preparation only.** No project, billing link, API, bucket, IAM grant or remote backend is active from running the tests. No cloud credentials are required. Terraform initialization may download locked provider packages.

## PRE-05a · Project inventory

Use Terraform 1.17.2. The new root is `infra/hosting/bootstrap`. Application infrastructure stays in `infra/hosting/gcp`. Use one isolated checkout and default workspace per root and environment. Never rename a live profile or suffix in place.

| Input           | Review before any later creation                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| profile         | personal, beta or production capacity in staging only. Local has no project.                                                            |
| suffix          | Unique 6–8 lowercase letters or digits. Verify global project and bucket availability.                                                  |
| parent          | Explicit standalone, organizations/NUMBER or folders/NUMBER. Verify effective parent and inherited permissions with the chosen account. |
| billing_account | Approved billing identifier supplied through a protected input. Treat the plan and state as sensitive.                                  |

For personal and demo42 the application project is `ff-staging-personal-demo42` and the state project is `ff-state-personal-demo42`. These are examples. Check quota for two projects, owner recovery, billing attachment, approved spend, organization policy and bootstrap identity permissions. Confirm the existing administration context can use Resource Manager, Billing and Service Usage. Review the provider's default network removal behavior and any automatic IAM grants. Require a verified absence of default networks and broad inherited roles before handoff.

Review the service inventory in main.tf. Enabling APIs does not start jobs. Record the resulting hosting project ID and number securely for the hosting and budget inputs. Review billing for both projects, including active KMS versions, key operations, all-service audit logging, version history and soft deletion. Existing cost forecasts exclude this new state overhead. Do not activate a profile until cost and policy reviews pass.

## PRE-05b · State isolation

Separate buckets use the state project ID plus `-bootstrap` or `-hosting`. Each writer service account has object administration on its own bucket only in this configuration. It has no provider deployment role. Check inherited permissions separately. Review all-service admin read, data read and data write auditing for both projects before use. Never add service account keys. Keep state impersonation and provider roles separate from the optional [GitHub authentication probe](GITHUB-FEDERATION.md).

Use the [Terraform GCS backend](https://developer.hashicorp.com/terraform/language/backend/gcs) with native state locking. Keep the default workspace and prefix `footballfan/staging/PROFILE/ROOT`. Preserve versioning, seven-day [soft deletion](https://cloud.google.com/storage/docs/soft-delete) and archival cleanup after both 30 noncurrent days and at least five newer versions. Avoid immutable holds on lock files. Each bucket defaults to its own customer-managed Sydney key. Confirm encryption on actual object generations, Storage service agent access, 90-day rotation and the 30-day scheduled destruction window. Never disable or destroy a version required by a current, archived, soft-deleted or backup copy. Preserve an independently protected recovery inventory of key IDs and versions. Verify recovery permissions outside the affected state backend. Include key availability and loss of impersonation access in recovery drills.

## PRE-05c · Offline validation and later migration

From the repository root, run the following offline checks. The renderer prints only backend settings. It cannot initialize Terraform or write state.

```sh
pnpm --filter @footballfan/contracts build
pnpm --silent state:offline render personal demo42 bootstrap
pnpm --silent state:offline render personal demo42 hosting
pnpm test:hosting
pnpm test:security
pnpm test:profiles
bash infra/hosting/check.sh
```

CI disables backend initialization and uses locked provider versions and mock plans. Never run tests inside a checkout carrying live backend metadata. Keep state, saved plans, crash logs, generated backend files and JSON exports outside Git, build contexts, chat and CI artifacts.

### First use after separate approval

1. Freeze competing writers. Verify the selected project pair, billing safeguards, credential source, account recovery and a clean environment without Terraform CLI overrides, workspace overrides or custom storage endpoints. Use an encrypted, access-controlled temporary directory with umask 077. Retain a secure recovery copy throughout migration.
2. Only for a brand-new bootstrap with no existing state, copy main.tf, versions.tf, keys.tf, state.tf, federation.tf, github-claims.json and the provider lock file into that directory. Omit backend.tf for this seed only. Initialize with the read-only lock file. Review the saved plan, protected inputs and costs. After explicit authorization, the seed creates the project pair and buckets. Never repeat the seed after a partial operation. Recover its original state and reconcile first.
3. Compare the bootstrap output `backends` against the renderer. Confirm the actual bucket project numbers, location, IAM, audit settings and version history. Require approved writer impersonation before continuing. Store renderer output as protected per-root .tfbackend files. Keep credentials out of backend configuration.
4. Record the source state lineage, serial, resource inventory and exact byte digest privately. Check that the destination has no existing state or lock. Restore the reviewed backend.tf to the seed directory. For an authorized migration use Terraform init with `-migrate-state`, the exact backend configuration and interactive review. Never force a copy. Existing state requires its original working backend and a separately reviewed migration. Do not use reconfiguration to bypass migration.
5. Initialize a clean bootstrap checkout against the selected remote backend. Verify a new remote generation, lineage, resources, expected serial and an empty change plan before retiring the seed. A migration may reserialize state. Keep separate receipts for different byte streams. Confirm a second writer cannot acquire the lock and the other root cannot read this state. Preserve the encrypted backup under the reviewed retention schedule.
6. For a new hosting root initialize directly against its own empty remote backend. Use the exact output project and matching profile. Stop on a nonempty destination, unexpected changes, mismatched metadata or a failed permission check. Keep application rollout blocked pending networking, TLS, budget and access qualification.

For either root, supply local Terraform backend metadata and the protected JSON representation of a saved plan separately on standard input. Use the same reviewed arguments for both checks. Example paths below are placeholders outside the checkout.

```sh
pnpm --silent state:offline verify personal demo42 hosting < "$PRIVATE_DIR/.terraform/terraform.tfstate"
pnpm --silent state:offline plan personal demo42 hosting < "$PRIVATE_DIR/review.tfplan.json"
```

The first checks backend type, bucket, prefix, identity and unexpected config fields. The second checks plan input identity only. Neither proves remote ownership, actual permissions, lock status or plan safety. Review the full plan independently. Legacy projects without generated names require explicit migration review.

## PRE-05d · Recovery rehearsal

The hosting tests use synthetic state for both roots and simulate wrong lineage, serial, digest, profile and root. No live generation is read or restored. For later authorized recovery:

1. Freeze pipelines and operators. Confirm all lock owners have stopped. Preserve the current generation and audit records. Never bypass locking or force-unlock an active writer.
2. Select a known-good generation using an independent protected receipt containing bucket, object, generation, lineage, serial and SHA-256 of the exact bytes. Verify the selected object path and generation independently. Download to encrypted storage. Do not derive the expected digest from the candidate being checked.
3. Check the copy locally. The verifier expects Terraform v4 state with the project and bucket resources for bootstrap or the staging SQL instance for hosting. Incomplete states require manual reconciliation.

```sh
pnpm --silent state:offline copy personal demo42 hosting "$LINEAGE" "$SERIAL" "$SHA256" < "$PRIVATE_DIR/recovered.tfstate"
```

4. Rehearse on an isolated copy. Compare against the live resource inventory without modifying resources. Require owner approval for restoring a prior generation. Use a current-generation precondition to prevent overwriting a concurrent change. Preserve the displaced generation. Stop on lineage conflicts, unexpected serial changes or planned replacement. Never force-push state.
5. Recheck permissions, lock contention, state inventory and drift before reopening writes. Record redacted evidence, elapsed recovery time and any gaps. If reconciliation fails, keep writes frozen and recover the preserved generation under the same controls.

Hosted migration, real IAM denial, lock contention, billing and restoration drills remain outstanding.
