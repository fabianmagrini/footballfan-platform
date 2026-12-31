# Personal foundation readiness

## READY-10a Scope

**HOLD.** GCP-05 and GCP-06 share one bootstrap root. The [offline inventory](../../infra/hosting/foundation.mjs) lists 34 creates. Two new isolated projects, two audit configurations, 17 service activations, one budget, one email channel, one key ring and two sets of five state controls. Each set has a key, storage agent grant, versioned bucket, writer identity and bucket grant. Enabling APIs does not deploy services. Preserve My First Project and leave organisation policy, federation, DNS, edge, workloads, data and invitations untouched.

The account-wide A$50 Google budget alerts at A$15, A$30, A$40 and A$50 plus forecast at A$50. Confirm a single owner and check for an existing budget before seed. Alerts cannot cap charges. Storage, key versions and operations can incur charges from creation. The [Personal estimate](COSTS.md) of A$46.90 covers the proposed hosted system. It is not a standalone foundation quote. Google stress reaches A$50.13. Keep the A$10 edge allocation separate. Resolve stress and outbound routing before hosting.

## READY-10b Separate decision

Prepare the [protected seed](GCP-BOOTSTRAP.md#ready-08b-protected-seed) only after separate permission for any provider access. Independently verify the rendered plan against the saved binary, both project IDs, parent, billing links, services, alert recipient, key bindings and deletion protections. Stop for any unexpected grants or unknown critical settings. Confirm the Sydney logging defaults before creation, temporary Project Creator access, billing and budget permissions, recovery access and removal of broad creation rights under separate authority.

Keep a second protected directory with only review.json matching [foundationReview](../../packages/contracts/src/bootstrap.ts). The seed field contains the READY-08 reviewedSeed object. Identify the owner from an independently authenticated channel. The owner may also be the operator. Keep both directories outside Git, owner-only, with regular private files. Do not post evidence or identifiers in chat.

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
