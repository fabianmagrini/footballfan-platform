# Personal foundation readiness

## READY-10a Scope

**HOLD.** GCP-05 and GCP-06 share one bootstrap root. The [offline inventory](../../infra/hosting/foundation.mjs) lists 34 creates. Two new isolated projects, two audit configurations, 17 service activations, one budget, one email channel, one key ring and two sets of five state controls. Each set has a key, storage agent grant, versioned bucket, writer identity and bucket grant. Enabling APIs does not deploy services. Preserve My First Project and leave organisation policy, federation, DNS, edge, workloads, data and invitations untouched.

The account-wide A$50 Google budget alerts at A$15, A$30, A$40 and A$50 plus forecast at A$50. Confirm a single owner and check for an existing budget before seed. Alerts cannot cap charges. Storage, key versions and operations can incur charges from creation. The [Personal estimate](COSTS.md) of A$46.90 covers the proposed hosted system. It is not a standalone foundation quote. Google stress reaches A$50.13. Keep the A$10 edge allocation separate. Resolve stress and outbound routing before hosting.

## READY-10b Separate decision

Prepare the [protected seed](GCP-BOOTSTRAP.md#ready-08b-protected-seed) only after separate permission for any provider access. Independently verify the rendered plan against the saved binary, both project IDs, parent, billing links, services, alert recipient, key bindings and deletion protections. Stop for any unexpected grants or unknown critical settings. Confirm the Sydney logging defaults before creation, temporary Project Creator access, billing and budget permissions, recovery access and removal of broad creation rights under separate authority.

Keep a second protected directory with only review.json matching [foundationReview](../../packages/contracts/src/bootstrap.ts). The seed field contains the READY-08 reviewedSeed object. The previous boolean alone is insufficient. Keep regionalDefaultsVerified and add a private loggingDefault object with parent equal to seed.execution.parent, storageLocation equal to `australia-southeast1` and observedAt set to the UTC timestamp of the authorised read within the execution review window. Obtain the observation before requesting a decision. The request digest binds these fields. Verify the original response independently because offline checks cannot authenticate a claim. Never substitute the desired location for a missing observation. Identify the owner from an independently authenticated channel. The owner may also be the operator. Keep both directories outside Git, owner-only, with regular private files. Do not post evidence or identifiers in chat.

The request digest covers the clean commit, suffix, normalized review including the operator, owner, review window and artifact hashes, and the scope and report. Privately compare all of these with the owner. Ask separately, “Do you approve one first seed of the 34 Personal GCP-05/06 resources for this exact request and review window, stopping before state migration and hosting?” Silence, a prior approval or a scope change means HOLD.

Record the owner's response separately using foundationDecision. Set scope to personal-gcp-05-06-first-seed-only, request to the emitted digest, owner to the verified user principal, decided to UTC ISO time and decision to approve or decline. Preserve the authenticated original outside Git. A matching receipt checks consistency only. Anyone with the evidence could fabricate JSON. Verify the latest decision and any revocation independently immediately before action. Stop on expiration, changed evidence or any prior attempt. The offline checker has no execution authority or persistent replay ledger.

## READY-10c Decision record

**Owner decision pending. No provisioning requested or authorized.** The offline inventory returned HOLD (exit 2). READY-08 rehearsed seed, migration and recovery controls. [READY-09](PREFLIGHT.md) passed 81 Terraform mocks and held all hosted profiles. The working tree contains uncommitted changes. No clean candidate, independently reviewed live plan, verified effective cloud permissions or authenticated approval was supplied. Do not infer live readiness from the mock results.

After `pnpm build`, run `pnpm --silent foundation:offline report` locally. It needs no project identifiers. For later private review only, use absolute paths and the selected eight-character lowercase hexadecimal suffix.

```sh
pnpm --silent foundation:offline request "$suffix" "$seed_dir" "$review_dir"
pnpm --silent foundation:offline compare "$suffix" "$seed_dir" "$review_dir" < "$decision_file"
```

Both commands recheck the seed. A valid report always exits 2, even if an approval record matches. Invalid input exits 1. Keep output private. There is no apply command.

After any separately authorized first seed, freeze writes and preserve encrypted state immediately. Verify actual IDs and numbers, billing, inherited access, removal of temporary privileges, APIs, budget coverage and alert delivery. Stop for [migration review](GCP-BOOTSTRAP.md#ready-08c-bootstrap-handoff) before moving state. Verify encryption, locking, cross-root denial and generation recovery before closing GCP-06. On interruption follow [recovery](GCP-BOOTSTRAP.md#ready-08d-recovery-and-interruptions). Keep hosting and AUTH-36 gated independently.

## GCP-05a Read-only verification

Keep the dated operator record outside the public repository. Record only decisions and acceptance criteria here. A read failure, incomplete inventory or unexpected identity blocks review. Do not enable APIs, change grants or modify billing to complete a read-only check.

### GCP-05a.1–3 Identity and naming

1. Confirm CLI isolation, absence of unintended project or impersonation overrides and alignment between the authenticated operator and Application Default Credentials. Inspect identity privately without printing credentials.
2. Reuse the protected eight-character lowercase hexadecimal suffix with both [bootstrap templates](../../infra/hosting/bootstrap/main.tf). Retain `ff-staging-personal-<suffix>` for hosting and `ff-state-personal-<suffix>` for state. Check distinct bootstrap and hosting backend names and prefixes.
3. Verify the organisation and direct parent. Enumerate all pages of visible projects and folders, including pending deletions. Compare exact project IDs and case-insensitive display names. Keep existing unrelated projects outside Terraform. A clear inventory does not reserve globally unique names.

### GCP-05a.4 Billing and budget

Verify the intended open billing account, currency, project associations and existing budgets. Avoid duplicate ownership. For Personal, bootstrap owns one monthly A$50 budget with actual thresholds of A$15, A$30, A$40 and A$50 and a forecast threshold of A$50. Confirm delivery to both destinations before hosting. Mock thresholds do not prove delivery.

### GCP-05a.5 Foundation preconditions

Check effective project capacity for both projects, applicable organisation policies and execution permissions. Recheck inherited controls on each project after authorised creation. Independently verify expiry and removal of temporary permissions. Record only redacted outcomes.

#### GCP-05a.5b.3d Logging placement

Require a fresh authorised observation of the organisation logging default in Sydney before creating either project. Follow [READY-10b](#ready-10b-separate-decision) for evidence timing and parent binding. Stop for an absent setting, a different parent, a different region or a stale observation. Recheck after any change to the review inputs.

After separately authorised creation, verify both system buckets in each project. The hosting plan must target the application project's Sydney `_Default` bucket with the selected profile retention. Reject replacement or relocation. An inherited default cannot move an existing bucket. Review [the decision](../adr/0033-personal-readiness.md) before changing retention.

#### GCP-05a.5f Recovery and monitoring

Review device loss, administrator lockout and operator unavailability separately. Assess directory recovery, organisation IAM restoration, billing access and payments profile ownership independently. Keep identity, device, routing and role inventories private.

Before relying on emergency access, separately authorise setup and rehearse a fresh sign-in and independent fallback while retaining the original session. Use read-only directory checks and walk through IAM and billing recovery without changing permissions. Repeat every six months and after significant changes.

Review sign-ins and role changes weekly and after emergency use. Check ordinary successful sign-ins separately from suspicious activity. Verify delivery against actual notifications without inducing security incidents. Record unresolved gaps privately and revisit after changes to access, policy or routing.

### GCP-05a.6 Foundation review handoff

The documentation review is complete. The offline report returned HOLD for the 34-resource Personal foundation scope. Name availability, live delivery and recovery require separate evidence.

Obtain separate approval before provider access. Refresh private evidence and review the protected plan from a clean commit within the execution window. Only a separate [READY-10b decision](#ready-10b-separate-decision) on the exact request can authorise the first seed. State migration and hosting remain outside that decision.
