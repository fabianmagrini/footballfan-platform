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

## GCP-05b Emergency administrator setup

The goal is a dedicated recovery identity for directory administration. Keep the existing administrator signed in. Do not use the emergency identity for routine administration, CLI credentials, Terraform or automation. Record only checkpoint outcomes in the public backlog. Keep identifiers, recovery details and evidence private.

### GCP-05b.1 Free capacity

The owner confirmed Cloud Identity Free is active with room for another user. Recheck if subscriptions or usage change.

In the [Admin console](https://admin.google.com/), verify the intended organisation, then open Billing → Subscriptions → Cloud Identity. Check the edition, subscription status and whether at least one user remains under the [free edition cap](https://docs.cloud.google.com/identity/docs/how-to/how-licensing-works-for-cloud-identity). If unavailable, exhausted or unclear, pause here. Do not add users, request capacity, start a trial or change subscriptions. Free capacity alone does not establish which other licences a new user would receive.

### GCP-05b.2 Read-only preflight

**GCP-05b.2a Licensing.** The owner confirmed Cloud Identity Free was the sole entry in Billing → Subscriptions. No paid licence assignment was identified. Recheck if the subscription list changes. For any paid or trial service, inspect Billing → [License settings](https://knowledge.workspace.google.com/admin/billing/assign-remove-and-reassign-licenses) for automatic assignment to the intended organisational unit. Record only whether paid assignment is possible, absent or unclear. A missing control alone cannot establish that assignment is off.

**GCP-05b.2b.1 Identity.** The owner selected an address privately and reported no visible conflicts. Use [Admin console search](https://knowledge.workspace.google.com/admin/getting-started/search-in-the-admin-console) with the full proposed address and review Users and Groups, including aliases. Record only whether a conflict is visible. An empty search does not reserve the address or guarantee availability. Leave existing entries unchanged.

**GCP-05b.2b.2a Group inventory.** The owner confirmed the unfiltered Directory → Groups list was empty. No group membership path was identified. Revisit automatic and nested membership if groups appear.

**GCP-05b.2b.2b Organisation access.** The owner reported no domain-wide principal visible in organisation IAM. In [IAM](https://console.cloud.google.com/iam-admin/iam), select the organisation and review principals for a grant to the entire domain. Distinguish the bare domain from individual email addresses. Record only whether a domain grant exists or visibility is uncertain. Do not edit access.

**GCP-05b.2b.2c.1 Project access.** The owner reported no domain-wide principal visible on My First Project. In the [IAM console](https://console.cloud.google.com/iam-admin/iam), select My First Project and view principals without filters. Check for the domain itself and distinguish direct from inherited roles. Record only the scope and outcome. If more projects appear, reconcile the inventory before closing this check.

**GCP-05b.2b.2c.2 Billing access.** The owner reported no domain-wide principal visible on the existing billing account. Select the existing Cloud Billing account and open [Account management](https://docs.cloud.google.com/billing/docs/how-to/find-billing-account-administrator). Choose Show info panel if needed. Under Permissions, clear filters and expand every role. Look for the domain itself, distinct from individual email addresses. Record whether a domain grant is visible or the result is unclear. Organisation and project results cannot rule out direct billing grants. Leave permissions unchanged and resolve any uncertainty before account creation.

**GCP-05b.2c.1 Enrolment.** In Security → Authentication → [2-Step Verification](https://knowledge.workspace.google.com/admin/security/deploy-2-step-verification), select the intended organisational unit and inspect “Allow users to turn on 2-Step Verification”. This controls enrolment before elevation. The owner confirmed this setting is checked. Actual enrolment will be verified in GCP-05b.4. Leave settings unchanged.

**GCP-05b.2c.2a Initial recovery.** Under Security → Authentication → Account recovery, inspect [User account recovery](https://knowledge.workspace.google.com/admin/users/set-up-password-recovery-for-users) for the intended unit. The owner confirmed “Allow users and non-super admins to recover their account” is unchecked. Keep the primary administrator available for password resets before elevation. Leave the policy unchanged. A backup second factor does not replace a forgotten password. Flag third-party SSO or Password Sync if applicable. Do not initiate a reset.

**GCP-05b.2c.2b After elevation.** Before creating the user, recheck [Super admin account recovery](https://knowledge.workspace.google.com/admin/users/allow-super-administrators-to-recover-their-password) for the intended unit. The owner confirmed “Allow super admins to recover their account” remains checked with no configuration group overrides. This completes preflight without testing a password reset. Resolve unintended access, policy conflicts or cost uncertainty before creation. Do not change domain-wide settings during inspection.

### GCP-05b.3 Initial identity

**GCP-05b.3a Form review.** Keep the current administrator session open. In Directory → Users, open [Add new user](https://knowledge.workspace.google.com/admin/users/add-an-account-for-a-new-user). The owner confirmed the standard name and email fields (GCP-05b.3a.1).

**GCP-05b.3a.2 Details.** Enter a recognisable display name and the privately selected address. Check the domain. Leave the optional secondary address blank when no onboarding email is needed. Verify recovery information separately in GCP-05b.4. The owner reported no additional settings. Google lists the expanded controls as optional. Do not infer automatic password generation or a forced change at first sign-in.

**GCP-05b.3a.3 Submission check.** The owner confirmed the button reads Add New User. That label alone does not establish consent or creation. Pause on any conflict, invitation, subscription or payment prompt. If the unit is hidden, verify it after creation before granting privileges. Stop before submitting, sending details or accepting a subscription. Confirm the scope of creation separately.

**GCP-05b.3b.1 Owner submission.** Keep the primary session open and the private vault ready. Recheck the single intended name, address, domain, blank secondary email and any visible unit. If the owner approves and there are no warnings, select Add New User once. Do not assign roles or accept paid services. Stop on conflicts or unexpected prompts.

**GCP-05b.3b.2 Initial credentials.** If creation succeeds and Copy Password is available, store the temporary password directly in the private vault before closing the confirmation. Skip Preview And Send. Do not share passwords or screenshots. If the result is unclear or no password is available, preserve the session and check the account status before any retry.

The owner reported successful creation and secure storage of the generated password.

**GCP-05b.3c.1 Directory and licence.** The owner confirmed all five checks passed, including Cloud Identity Free and no paid licences. Select Done without sending credentials. In the existing administrator session, open Directory → Users and select the new user. Check the intended address, active status and top-level organisational unit. Inspect [Licenses](https://knowledge.workspace.google.com/admin/billing/assign-remove-and-reassign-licenses) without changing assignments. If the free licence is not visible, record it as unconfirmed and review subscription usage before proceeding.

**GCP-05b.3c.2 Access.** The owner confirmed no group memberships or assigned directory administrator roles. On the new user’s Directory page, inspect [Groups](https://knowledge.workspace.google.com/admin/groups/view-a-users-group-memberships) and [Admin roles and privileges](https://knowledge.workspace.google.com/admin/users/assign-specific-admin-roles). Expect no memberships and no assigned roles. Distinguish available roles from assigned ones. Leave controls unchanged. If either section is unavailable, keep verification open. Stop on unexpected access or charges. Use a separate browser profile for initial sign-in and keep credentials out of the repository.

### GCP-05b.4 Protect access before elevation

**GCP-05b.4a First sign-in.** Keep the primary administrator session open. On a trusted device use a [separate browser profile](https://support.google.com/chrome/answer/2364824?hl=en) without enabling browser sync. Open [Google Account](https://myaccount.google.com/) and use only the emergency identity and its initial password. Pause at the next prompt. Record only the prompt type. Stop if the wrong account appears or access is denied. For an unexpected prompt, distinguish credential errors, identity verification, account restrictions and browser management notices using the redacted heading. Keep the original administrator session open. Do not reset credentials, disable protections or elevate access while the cause is unknown.

**GCP-05b.4a.1–2 Missing event.** An empty search does not establish a block or successful access. Allow for [reporting lag](https://knowledge.workspace.google.com/admin/reports/data-retention-and-lag-times). Check the time zone and date range, clear event filters and search again for the intended account. Privately compare any alert with the attempted account, time and device. Treat unexplained activity separately. Do not approve an unfamiliar prompt or follow email links.

**GCP-05b.4a.3 Warning source.** No corresponding email was found. The owner saw the warning in the emergency sign-in browser immediately after password entry. Timing alone does not identify the cause. Record only the category. If still visible, inspect the heading and account privately without approving anything. Do not reproduce the attempt solely to retrieve the message.

**GCP-05b.4a.4 Recheck.** The second search also returned no matching event. This does not identify the cause or establish the sign-in outcome. If inconclusive, use the redacted heading and available actions from the original screen if still open. Keep protections enabled. [Google’s guidance](https://knowledge.workspace.google.com/admin/security/temporarily-turn-off-login-challenges-for-a-user) distinguishes first-sign-in restrictions from ordinary challenges.

**GCP-05b.4a.5 Directory cross-check.** Inspect the original warning if available. In Directory → Users, check Status and [Last sign in](https://knowledge.workspace.google.com/admin/reports/view-your-users-last-sign-in) for the intended identity. The latter may lag by hours or up to three days. Treat an empty history as inconclusive and investigate any unrecognised sign-in before continuing. Keep the primary session open.

**GCP-05b.4a.6 Protective block confirmed.** The owner reported the same warning on a second attempt. Google declined sign-in again and suggested trying later or using a different device. The message gives no specific cause or expiry. It does not establish compromise. Do not disable login challenges, reset the password as a workaround or elevate the account.

**GCP-05b.4a.7a Pause selected.** Allow 24 hours without further attempts. Use the decision time if the last attempt time is unknown. This is a precaution, not a confirmed Google expiry. Keep timing private and respect any longer restriction shown.

**GCP-05b.4a.7b Manual retry pending.** After the pause, if all activity is recognised, use one other trusted computer and a separate, unsynced browser profile. Preserve the primary administrator session. Navigate directly to Google Account and attempt sign-in once. Stop at the next prompt. On another block, pause attempts and review available Google support options. Keep timestamps and redacted error evidence private. An alternate-device sign-in does not complete the later recovery rehearsal.

**GCP-05b.4b Password.** Replace the initial password with a unique vault-generated password, using the first-login prompt if shown. Verify the account before changing security settings.

**GCP-05b.4c Recovery.** Verify independent recovery email access.

**GCP-05b.4d Enrolment.** Enrol the selected passkey and verify two-step verification separately under the effective policy. Count synced copies as one dependency.

**GCP-05b.4e Fallback.** If available, protect single-use backup codes separately from the password and devices. Verify fresh sign-in and an independent fallback without the primary account or usual devices. Replace any consumed recovery material as appropriate. Stop before elevation if either path fails.

### GCP-05b.5 Directory role and handoff

After separate confirmation, verify the intended principal and assign only the approved directory Super Administrator role. Check effective privileges and sign-in requirements again. Do not add standing organisation IAM, billing or creator grants. Preserve the original session and pause on unexpected access. Hand off to GCP-05c for the [recovery rehearsal and monitoring review](#gcp-05a5f-recovery-and-monitoring). Directory setup grants no authority to provision infrastructure.
