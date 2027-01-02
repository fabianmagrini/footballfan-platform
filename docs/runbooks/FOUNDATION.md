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

**Deferred until after launch by owner decision.** Resume at 3c.20b.2 by rechecking the account status and inspecting existing recovery methods without changes. Emergency sign-in remains unverified and the account has no administrator role. The dependent GCP-05c rehearsal remains outstanding. Review this gap before foundation approval. Deferral does not satisfy readiness checks or authorise provisioning.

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

#### GCP-05b.4a.7b Controlled first sign-in retry

**1. Check the pause without signing in.** The recovery Mac already produced a repeated block. Confirm privately that 24 hours have elapsed since the last attempt, or since the pause decision if the attempt time is unknown and there were no later attempts. Respect any longer restriction shown. If a post-pause attempt already occurred, record its outcome before doing anything else. Do not repeat it. Review any [Google security alerts](https://support.google.com/accounts/answer/2590353?hl=en) for unfamiliar activity. Pause for investigation if anything is unrecognised.

The owner confirmed the pause elapsed without another attempt, no unfamiliar alerts were received and primary administrator access remains available. This does not establish that Google has lifted the block.

**2. Prepare the alternate computer.** Use a trusted computer under your control other than the recovery Mac. The primary Mac is suitable if you can leave the primary administrator signed in within its existing profile. If no other trusted computer is available, pause here.

1. Leave the primary administrator window open and unchanged.
2. In Chrome, select the profile icon and choose Add Chrome profile. Follow [Google’s profile guide](https://support.google.com/chrome/answer/2364824?hl=en). Continue without an account and choose a distinct name and colour. Do not import data or enable sync.
3. Check that the new window uses the separate profile, Chrome is signed out there and sync is off. If policy requires sign-in or the primary session is unavailable, pause here.
4. Leave the new window on a blank tab. Do not enter credentials until step 3.

The owner confirmed all five preparation checks on the primary Mac. The primary administrator session remained open and the separate signed-out Chrome profile had sync off and a blank tab.

**3a. Verify the sign-in page.** In the prepared profile, type `https://myaccount.google.com/` directly in the address bar. If the [Google Account](https://myaccount.google.com/) overview opens, select Go to Google Account. Check that the sign-in page uses HTTPS with the exact hostname `accounts.google.com` and shows the email or phone field. Stop before entering anything. Pause on an unexpected account, account chooser, browser warning or unfamiliar prompt. Leave the primary session untouched.

The owner confirmed all four sign-in page checks in the prepared profile.

**3b. Check the identity.** In the same window, enter the full emergency account address from the private vault in Email or phone and select Next once. Compare the displayed address with the vault entry, including the domain. Confirm the page still uses HTTPS on `accounts.google.com` and asks for a password. Stop before entering or submitting a password. If the identity is unclear, the account is unrecognised or a challenge, warning or block appears, pause without retrying. Report only the prompt category.

The owner confirmed all five identity and password prompt checks. Sign-in remains unverified.

**3c.1 Submit once.** Keep the primary administrator session open. In the same emergency profile, proceed only if the verified account and password prompt are unchanged. Enter the emergency identity’s initial password from the private vault. Select Next once. If the password manager already submitted the form, do not submit again. Stop at the next screen, including any password change or welcome prompt.

**3c.2 Assess the result.** Record only the category shown. Distinguish a password change, welcome or terms, account home, verification challenge, incorrect password, protective block or unclear result. Keep credentials, codes, timestamps and screenshots private. Do not retry after an error or unclear result. On another protective block, pause attempts and review available Google support options. Keep elevation and provisioning on hold. This step does not complete the later recovery rehearsal.

**3c.3 Identify the challenge.** The owner reported additional verification. Keep the primary administrator signed in. Read the emergency profile prompt without selecting an option, approving a request, requesting a code or retrying. Report only the method category. If the destination is unfamiliar or the account or origin changed, stop. Sign-in and elevation remain pending.

**3c.4 Check the phone prompt.** The owner reported a request to enter a phone number. Read the heading and explanatory text without entering a number or requesting a code. Distinguish [Google phone verification](https://support.google.com/accounts/answer/114129?hl=en) from confirming an existing number, adding a recovery phone or enrolling in two-step verification. If unclear, pause. Record only the purpose.

**3c.5 Phone verification paused.** The owner confirmed an anti-abuse prompt and reported repeated difficulty at phone verification. Do not request another code.

**3c.6 Inspect alternatives.** Keep the primary administrator session open. In the emergency profile, confirm the expected account and HTTPS on `accounts.google.com`. Select “Try another way” once and stop at the next screen. Record only the methods offered or the outcome category. If Google returns to the phone prompt or blocks sign-in, pause without retrying. Keep contact details and codes private.

**3c.7 Pause after restart.** The owner reported “Something went wrong” and a restart after selecting “Try another way”. Keep the primary administrator session open. Observe only the current screen in the emergency profile. Do not refresh, re-enter credentials, request a code or repeat the attempt. Record only the screen category. The cause is unknown and elevation remains on hold.

**3c.8 Locate the audit log.** The emergency profile returned to email entry. Leave it untouched. From the existing primary administrator session, open the [Admin console](https://admin.google.com/) and follow Reporting → Audit and investigation → [User log events](https://knowledge.workspace.google.com/admin/reports/user-log-events). Report only whether the page opens. If unavailable or prompted to sign in again, stop. Do not change permissions or share log contents.

**3c.9 Find the attempt.** The owner confirmed the event table opened. In the primary administrator session, keep a date range covering the attempt. Select Add a filter → User, enter the full emergency address, apply the filter and select Search. Leave Event unrestricted. Compare the displayed times privately with the attempt. Report only whether matching activity is visible. An empty result does not establish the cause. Do not export logs or retry sign-in.

**3c.9a Earlier event.** A previous failed login listed `Password, IDV any phone`. This identifies the challenges but does not establish which failed or why. Google’s [field definitions](https://knowledge.workspace.google.com/admin/reports/user-log-events) exclude failed logins from the scope of the suspicious flag. Keep this observation separate from the latest attempt.

**3c.10 Recheck the log.** Only earlier attempts were visible on the first search. Allow a few minutes from the attempt for [Google reporting delays](https://knowledge.workspace.google.com/admin/reports/data-retention-and-lag-times). Check the date range includes the attempt, keep the User filter and run Search once more. Compare the newest events privately. If still missing, keep the outcome unknown and review earlier events separately. Do not repeat sign-in to generate a log entry.

**3c.11 Identify the successful login.** The owner reported a successful login. Open the event and privately compare User and Date with the emergency identity and attempt time. Distinguish the primary device from the primary administrator account. A matching event alone does not confirm a usable emergency session. Pause on unrecognised activity. Keep retries and elevation on hold.

**3c.12 Verify search scope.** The successful event belonged to the primary administrator. Return to User log events. In the Filter tab, combine a date range covering the attempt with User set to the full emergency address using AND. Leave Event unrestricted. Run Search and verify the User column before interpreting events. If another identity still appears, pause and review the filters. Do not retry sign-in or export logs.

**3c.13 Inspect login challenge controls.** Only older emergency account events appeared in the filtered results. The missing entry does not establish a cause. In the primary administrator session, follow [Google’s user security navigation](https://knowledge.workspace.google.com/admin/security/temporarily-turn-off-login-challenges-for-a-user) through Directory → Users → emergency account → Security → Login challenge. Confirm the identity before opening the panel. Stop before selecting any action, including Turn off for 10 mins. Record only whether the control is available. Its presence does not establish that it applies to the phone prompt. Keep retries and elevation paused.

**3c.14 Assess the exception before use.** The control is available. [Google describes a per-user exception](https://knowledge.workspace.google.com/admin/security/protect-google-workspace-accounts-with-security-challenges) but does not guarantee it resolves this anti-abuse prompt. Keep challenges enabled. Confirm the target is the unelevated emergency account, the owner controls its password and recognises the visible activity, and the owner can monitor the full window. Pause on uncertainty or unfamiliar activity. Require a separate decision before any change. Availability alone does not authorise an exception.

**3c.15 Decide whether to proceed.** The owner confirmed the target, absence of administrator privileges, exclusive password control, recognised activity, monitoring availability and continued primary access. The owner approved one monitored window for this emergency account only. [Google notes](https://knowledge.workspace.google.com/admin/security/temporarily-turn-off-login-challenges-for-a-user) that activation can take several minutes before the 10-minute window begins. Allow time for both. Limit any approval to one window and one supervised emergency sign-in attempt. Stop on another challenge or error. Do not extend the exception or elevate the account.

**3c.16 Request activation once.** Keep the primary administrator signed in and the separate emergency profile ready. Recheck the emergency address in Directory → Users → Security → Login challenge. Select Turn off for 10 mins once. Confirm only if the scope matches. Note the request time privately and inspect the response. Do not repeat the action if the result is unclear. The owner monitors the window locally.

**3c.17a Verify activation.** The owner observed the temporary disablement confirmation. This does not establish how much time remains. Keep the primary administrator signed in.

**3c.17b Attempt once.** If already attempted, do not repeat. If expired or uncertain, skip to closure. Otherwise use the FootballFan Emergency profile on the primary Mac. At HTTPS on `accounts.google.com`, enter the emergency address, select Next and verify the identity before submitting the vault password once. Stop at the next screen.

**3c.17c Record the result.** If the account overview opens, check the displayed identity privately. Distinguish a verified session from a password change, welcome screen, challenge, error, unexpected identity or skipped attempt. Record only the category. Do not retry or renew the exception.

The owner reported another phone prompt on the single approved attempt. The cause remains unknown. Leave the prompt untouched.

**3c.18a Verify expiry.** Allow ten minutes from observed activation or wait until the displayed expiry. Refresh the emergency user’s Security → Login challenge panel in the primary administrator session. Check for normal status and no active exception. Do not click Turn off for 10 mins. If status remains unclear, keep access paused and seek administrator support.

The owner confirmed the control was available again after expiry. Leave it untouched.

**3c.18b.1 Establish timing.** The owner confirmed the failed login listing only `Password` occurred before activation. Exclude it from the supervised attempt. Challenge type alone does not identify the cause.

**3c.18b.2 Search again.** In the primary administrator session open Reporting → Audit and investigation → User log events. Combine the full emergency address under User with a date range covering the earlier event through confirmed expiry using AND. Leave Event unrestricted. Run Search and check the row identities and time zone. Inspect all later entries, including those around the boundaries.

**3c.18b.3 Match the attempt.** The owner found a later failed login. Confirm the User field identifies the emergency account. Use Date in the same time zone as the observed window. Note the challenge type separately without inferring a failure cause. Compare event times privately with observed activation, the supervised attempt and expiry. If timing is uncertain, leave attribution open. If no event matches, allow for [reporting delays](https://knowledge.workspace.google.com/admin/reports/data-retention-and-lag-times) and repeat the search once. Record missing evidence without inferring a cause or retrying sign-in.

The owner confirmed a failed login during the exception with `Password, IDV any phone`. This is consistent with the supervised phone prompt. The challenge list does not establish why sign-in failed.

**3c.18b.4a Review sign-ins.** Refresh the emergency account search with Event unrestricted. Check all pages from just before activation through just after expiry in the same time zone. Account for each success, failure and challenge. Check unexpected activity immediately, even if Is suspicious is false.

**3c.18b.4b Review account changes.** The owner saw only the expected failed sign-in during the exception. Keep Event unrestricted and review all pages for password changes, recovery phone or email updates and two-step verification changes. Repeat with Affected user set to the emergency address in place of User to include actions by other actors where recorded. Compare with known actions. Record unavailable filters or incomplete coverage as gaps. If an event is unfamiliar, pause and escalate for security review.

**3c.18b.4c Exception review closed.** The owner confirmed expiry, one expected failed login and no unexpected account or security changes in either User or Affected user results for the reviewed window. No unfamiliar activity was reported for escalation. This finding is limited to the reviewed events. If new evidence appears, reopen the review.

The single approved attempt is spent. The phone prompt persisted and its cause remains unknown. Close the emergency sign-in tab without submitting anything. Keep the primary administrator session available. Do not repeat the exception or proceed to 4b until emergency sign-in succeeds through a separately agreed recovery step. Keep elevation and provisioning on hold.

**3c.19a Recovery assessment.** The owner closed the emergency window and retained the primary administrator session. The recorded subscription is Cloud Identity Free. [Google’s editions table](https://docs.cloud.google.com/identity/docs/editions) lists community support for Free and chat and email for Premium. Do not assume paid support or change the subscription.

**3c.19b Identify the failure stage.** Use existing recollections only. For the attempt that prompted the original report of repeated failure, distinguish a block before number entry, a rejected number, missing SMS, a rejected code or a later error. Allow an unknown result. Keep the separate “Try another way” error and supervised phone prompt distinct. Do not collect numbers, codes or screenshots.

**3c.19c.1 Compare symptoms.** On the original attempt, the owner received the SMS, entered the code and then saw the protective warning. Delivery succeeded. Whether Google accepted the code remains unknown. [Google phone verification guidance](https://support.google.com/accounts/answer/114129?hl=en) covers delivery delays and explicit number rejection or usage limits. None matches the reported warning. The cause and any retry interval remain unknown.

**3c.19c.2 Inspect account status.** In the existing primary administrator session, open Directory → Users and check the emergency account’s [current status](https://knowledge.workspace.google.com/admin/users/view-the-status-of-a-user-account). If suspended or red, open the user details to read the reason only. Record the category without identifiers. Active status alone does not establish working access.

**3c.19c.3a Assess the active account.** The owner confirmed Active. There is no reported suspension to reverse. The warning after SMS code entry remains unexplained. Keep a private draft limited to the edition, status, symptom and request for a supported escalation route. Omit account identifiers, security roles, logs and screenshots.

**3c.19c.3b Inspect support options.** From the existing primary administrator session, open [Get help](https://knowledge.workspace.google.com/admin/support/contact-google-workspace-support) if available. Read the visible choices only. A chat interface alone does not establish access to a human agent. Stop before sending text, starting a case, changing subscriptions or signing in again.

**3c.19c.3c Compare routes.** The owner saw automated help. Human access remains unconfirmed. Recommend asking about availability first. If the owner selects this route in 3c.19d, the owner can send only `Contact support` in the help chat, following Google’s linked instructions. Stop at the response before sharing details or opening a case. If private help is unavailable, consider community guidance using a sanitised draft. No upgrade or further sign-in is required for this decision.

**3c.19d.1 Selected route.** The owner selected a generic request for human support through the Admin console assistant. Cloud Identity Free access to a representative remains unconfirmed.

**3c.19d.2 Request support.** In the primary administrator’s existing Get help chat, send only `Contact support` once. If already sent, do not repeat. Stop at the first response. Do not attach files, provide account details, open a case or accept an upgrade.

**3c.19d.3 Outcome.** The owner reported an upgrade prompt for human support. Stop at the prompt. No purchase or trial is authorised.

**3c.19e.1 Selected route.** The owner selected Google’s automated assistant for one anonymised troubleshooting enquiry.

**3c.19e.2 Ask for guidance.** Return to the existing free help chat from the upgrade prompt. If unavailable, stop. Send the following once without attachments or identifiers.

> A new managed Cloud Identity Free user is Active in Directory. During initial sign-in, the user received and entered an SMS code, then saw a protective warning blocking sign-in. Code acceptance is unknown. A separate attempt during a temporary login challenge exception still prompted for phone verification. The exception has expired. Which documented, no-cost troubleshooting steps apply to this managed account? Please link official Google guidance and identify any read-only checks first.

**3c.19e.3 Automated guidance reviewed.** [Risk-based challenges](https://knowledge.workspace.google.com/admin/security/protect-google-workspace-accounts-with-security-challenges) are plausible. Neither the specific trigger nor acceptance of the SMS code is confirmed. The reviewed guidance does not establish a 24–48 hour timer, a reset after each attempt or a clean-profile remedy. [Password changes](https://knowledge.workspace.google.com/admin/security/temporarily-turn-off-login-challenges-for-a-user) can help some locked sessions. Applicability here is unknown.

**3c.20a Read two-step verification status.** In the existing primary administrator session open Directory → Users → emergency account → Security → [2-Step Verification](https://knowledge.workspace.google.com/admin/security/manage-a-users-security-settings). Record only whether the user has enabled it and whether policy enforces it. Leave missing values unknown. Do not display or generate codes.

**3c.20b.1 Assess backup codes.** The owner confirmed 2SV is off and not enforced. Google can still select a [login challenge](https://knowledge.workspace.google.com/admin/security/protect-google-workspace-accounts-with-security-challenges). [Backup codes](https://support.google.com/accounts/answer/1187538) require 2SV. Do not generate codes or change policy.

**3c.20b.2 Inspect existing methods.** On the emergency user’s Security page, inspect Recovery information in the existing administrator session. Record only whether email, phone, both or neither are listed. If unavailable or unclear, record unknown. Do not share values, edit, save or request verification. A listed method does not guarantee Google will offer it or establish independent access for 4c.

**3c.20b.3 Decide separately.** Review whether listed methods are recognised and accessible. Pause on unfamiliar details. If no usable method is apparent, compare administrator-assisted recovery with support guidance. Keep password changes, exceptions, retries, elevation and provisioning on hold pending a separate decision.

**GCP-05b.4b Password.** Replace the initial password with a unique vault-generated password, using the first-login prompt if shown. Verify the account before changing security settings.

**GCP-05b.4c Recovery.** Verify independent recovery email access.

**GCP-05b.4d Enrolment.** Enrol the selected passkey and verify two-step verification separately under the effective policy. Count synced copies as one dependency.

**GCP-05b.4e Fallback.** If available, protect single-use backup codes separately from the password and devices. Verify fresh sign-in and an independent fallback without the primary account or usual devices. Replace any consumed recovery material as appropriate. Stop before elevation if either path fails.

### GCP-05b.5 Directory role and handoff

After separate confirmation, verify the intended principal and assign only the approved directory Super Administrator role. Check effective privileges and sign-in requirements again. Do not add standing organisation IAM, billing or creator grants. Preserve the original session and pause on unexpected access. Hand off to GCP-05c for the [recovery rehearsal and monitoring review](#gcp-05a5f-recovery-and-monitoring). Directory setup grants no authority to provision infrastructure.

## GCP-05d Foundation prerequisite refresh

**GCP-05d.1 Offline baseline.** Run `pnpm foundation:offline report` locally. The observed result was HOLD (exit 2), 34 planned creates across the shared GCP-05/06 scope, provisioning and hosting disabled. This inventory does not inspect live resources. Keep My First Project excluded. Earlier observations are historical.

**GCP-05d.2a Inventory recovery.** GCP-05b and the dependent GCP-05c rehearsal remain deferred until after launch. From existing evidence only, identify whether an alternative route has already been tested independently of the primary administrator account and device. Do not sign out, attempt recovery, change roles or share identifiers. Record verified, partial, absent or unknown.

**GCP-05d.2b Assess coverage.** Review [recovery scenarios](#gcp-05a5f-recovery-and-monitoring) for device loss, account lockout and operator unavailability. Distinguish directory administration, organisation IAM restoration, billing and payments access. A second device for the same account alone does not establish separate administrative recovery. Without sufficient evidence, retain HOLD and continue only offline preparation. Never set [recoveryAccessVerified](../../packages/contracts/src/bootstrap.ts) based on deferral or risk acceptance alone.

**Assessment outcome — HOLD.** The owner reports reliance on the primary administrator and one device. Device loss could interrupt sign-in. No independent route has been demonstrated for administrator lockout or operator unavailability across directory, IAM, billing and payments. The assessment is complete but the prerequisite remains unmet. Keep GCP-05b/c deferred. Before any seed, verify a separate route or resolve the launch sequencing conflict through an explicit design review. Do not treat the deferred account as available.

**GCP-05d.3a Checkout.** Local status showed pending backlog and runbook edits. Preserve them. Recheck the exact clean revision before preparing any plan.

**GCP-05d.3b Tooling.** Compare installed tool versions and tracked lock files with repository requirements. Do not initialise providers or access credentials.

**GCP-05d.3c.1 Encryption.** The owner confirmed FileVault is on for the primary Mac. This does not verify where a proposed path resolves or whether it is synchronised. Keep the review offline.

**GCP-05d.3c.2 Location.** The owner confirmed the local, unsynchronised location `~/.footballfan/foundation/`. The directory is on the home volume outside Git. Recheck sync settings if storage changes.

**GCP-05d.3c.3a Inspect first.** Check existing components for symlinks, unexpected ownership, group or other write access and inherited ACLs. The existing private parent was owner-only and the foundation target absent. Leave sibling material untouched.

**GCP-05d.3c.3b Prepare empty directories.** Use process-local umask `077`. Create the foundation root only if absent. For each review create a fresh, unique `review-<random>` directory with sibling `seed`, `review` and `decision` directories inside it. Never overwrite an existing bundle or change permissions recursively. Directory creation does not start the execution window.

**GCP-05d.3c.3c Verify.** The five new directories were verified on the home volume, with canonical paths, current-user ownership, mode `0700` and no extended ACLs. The three leaf directories were empty. Repeat these checks before use and stop on drift. Use `0600` for future files. No evidence or credentials were written.

### GCP-05d.3c.4 Evidence separation

This is an offline walkthrough. Leave all three directories empty. Do not generate a plan, collect credentials or start the review window.

**3c.4a Seed.** During a separately authorised [protected seed review](GCP-BOOTSTRAP.md#ready-08b-protected-seed), `seed/` must contain exactly 12 files. Compare the [source manifest](../../infra/hosting/execution.mjs) and [CLI](../../infra/hosting/foundation-cli.mjs) before use.

- Nine source files from the clean revision are `.terraform.lock.hcl`, `budget.tf`, `federation.tf`, `github-claims.json`, `keys.tf`, `main.tf`, `personal-budget.json`, `state.tf` and `versions.tf`.
- The private inputs are `inputs.tfvars.json`. The saved binary is `seed.tfplan` and its rendering is `seed.tfplan.json`. Independently verify their hashes and the source manifest. Treat both plan formats as sensitive. Keep working directories, state, logs and notes out of this bundle.

**3c.4b Review.** Only `review/review.json` belongs here. Use the [foundationReview schema](../../packages/contracts/src/bootstrap.ts) for the reviewed seed, identities, access checks and timestamped Sydney observation. Verify claims against original private evidence. Missing recovery evidence means HOLD. Never create a placeholder attestation to satisfy validation.

**3c.4c Decision.** Reserve `decision/` for a later authenticated owner response and its separate structured decision record. Follow [READY-10b](#ready-10b-separate-decision). The CLI reads the structured record through standard input in compare mode. It does not inspect this directory or authenticate the original response. Independently verify provenance, scope, expiry and revocation. A successful comparison cannot provision resources.

**3c.4d Handling checkpoint.** The owner adopted all ten rules for private deployment evidence.

1. Use encrypted local storage.
2. Exclude evidence from cloud sync.
3. Use owner-only directories with mode `0700`.
4. Use owner-only files with mode `0600`.
5. Keep private evidence outside Git.
6. Exclude sensitive evidence from screenshots, chat, tickets and shared logs.
7. Keep credentials out of every bundle.
8. Use a fresh directory for each review.
9. Stop and repeat verification if evidence changes.
10. Investigate unexpected files privately before proceeding. Preserve existing material.

The [bundle validator](../../infra/hosting/state-review.mjs) checks exact entries for seed and review, including hidden extras such as `.DS_Store`. It requires nonempty, single-link regular files up to 64 MiB each. Record only the outcome in the backlog.

### GCP-05d.3c.5 Review timing and stop conditions

**3c.5a Before the clock starts.** HOLD. Separate recovery remains unverified, the working tree has documentation edits, and the encrypted default workspace and scoped provider read approval remain outstanding. Keep evidence directories empty. FileVault confirmation alone does not verify the Terraform workspace. Do not issue timestamps or request temporary grants during this walkthrough.

**3c.5b Time ordering.** The [execution check](../../infra/hosting/execution.mjs) permits a positive review window of at most 60 minutes. Use UTC. The [decision check](../../infra/hosting/foundation.mjs) requires `reviewed <= observedAt <= decided <= now < expires`. Obtain a fresh Sydney logging observation for the correct parent and independently verify the plan before requesting the separate [owner decision](#ready-10b-separate-decision). A matching receipt alone grants no authority.

Illustration only. A review starting at 09:00 UTC could expire at 10:00 UTC. An observation at 09:10 and decision at 09:40 leave 20 minutes at most. A comparison at 10:00 fails. The decision never restarts the clock.

**3c.5c Stop and close.** Stop on expiry, insufficient time, denial, revocation, prior attempt, missing evidence or changes to the commit, inputs, plan, identities, scope or access. Preserve the original record. Review expiry does not revoke IAM. If temporary grants exist, follow the separately authorised removal procedure and verify effective removal even when abandoning the review. Escalate any unverified removal. Reconcile any prior attempt before considering another seed. For a new review, use a fresh directory, fresh observations, a new request and a separate decision. Never extend a stale record.

**3c.5d Owner checkpoint.** The owner adopted the 60-minute UTC limit, fresh evidence, approval bound to the exact configuration, mandatory reassessment on expiry or change, and independent verification of temporary access removal. Keep HOLD until all prerequisites are met. This confirmation does not start a window, authorise provider reads or IAM changes, or approve a plan or provisioning.

### GCP-05d.4 Identity, organisation and project verification

**GCP-05d.4a Offline scope.** The [bootstrap templates](../../infra/hosting/bootstrap/main.tf) support multiple profiles. For Personal the [execution validator](../../infra/hosting/execution.mjs) requires the same eight lowercase hexadecimal characters for `ff-staging-personal-<suffix>` and `ff-state-personal-<suffix>`. The [contract](../../packages/contracts/src/bootstrap.ts) requires a direct organisation parent. The [foundation check](../../infra/hosting/foundation.mjs) binds the Sydney observation to that parent. No live identity, availability or setting was verified.

**GCP-05d.4b Private naming check.** The owner confirmed access to the original eight-character lowercase hexadecimal suffix for both project names. Keep it private. This check does not establish live name availability.

#### GCP-05d.4c Readiness and permission boundary

**4c.1 Offline assessment.** HOLD. The current checkout has pending backlog and runbook edits. The bootstrap path shares the home volume, the local workspace selector was absent and no override names prohibited by the [execution validator](../../infra/hosting/execution.mjs) were present in the inspection process. These observations cannot attest to a future execution workspace. Recovery access remains unverified.

##### Personal recovery review

**4c.2a Current requirements.** Offline review only. The owner relies on one administrator and device. The deferred account has no verified sign-in or role. [READY-08](GCP-BOOTSTRAP.md#ready-08a-execution-privileges) requires separate recovery access before the first seed. The [contract](../../packages/contracts/src/bootstrap.ts) checks a true assertion. It cannot establish that a recovery drill happened. Keep HOLD and leave GCP-05b/c paused. Invitation limits reduce exposure but do not restore control over resources or charges.

**4c.2b Failure scenarios.** These are evidence requirements for a future authorised review. No live tests were performed.

| Scenario                       | Evidence needed                                                                                                  | Current gap                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Primary device lost            | Fresh access on another device with a factor and vault independent of the lost device                            | No demonstrated fallback                                       |
| Primary account locked         | A different authorised identity can restore directory access without the primary session                         | Same-account recovery alone cannot prove this                  |
| Owner unavailable              | A separately authorised person can respond, or document the proposed service interruption and financial exposure | A second account controlled by the owner cannot respond alone  |
| Organisation access lost       | Independently verify a path to restore required IAM privileges without relying on the affected project or writer | Directory access alone is insufficient evidence                |
| Billing or payment access lost | Verify billing control, payment administration and an independently reachable alert channel separately           | No verified alternate route. Budget alerts do not cap spending |

Google recommends [separate administrators](https://knowledge.workspace.google.com/admin/users/security-best-practices-for-administrator-accounts) and distinguishes [billing and payments permissions](https://docs.cloud.google.com/billing/docs/onboarding-checklist). Never share an administrator login. Keep identity and recovery details private.

**4c.2c Recovery by stage.** Before seed, prove separate access and prepare encrypted local state custody. Before migration, verify the protected seed copy and independent recovery of the state writer and exact key version under [READY-08d](GCP-BOOTSTRAP.md#ready-08d-recovery-and-interruptions). Before invitations, test an isolated database restore and application rollback, verify independent alert delivery, and record measured data loss and elapsed recovery time. The [specification](../../football-intelligence-platform-spec.md) targets at most 24 hours of lost data and restoration within four hours. These are targets, not measured results. Database backups do not restore administrator access. Count detection and operator delays when assessing service risk.

**4c.2d Options.** Prefer a distinct tested administrator and independent fallback before seed. A separate person provides wider coverage. An owner-controlled second identity could address lockout after rehearsal but leaves operator absence unresolved. If both are deferred, continue local development and retain HOLD. No existing evidence supports a single-account launch. Any proposed alternative must demonstrate equivalent recovery for account and device loss, identify residual risks and specify expiry and reassessment triggers. Require an explicit architecture decision and regression tests before changing any gate. Preserve [Personal launch controls](../adr/0033-personal-readiness.md) and leave Beta and Production unchanged.

##### Personal incident recovery decisions

**4c.2e.1 Classification.** The owner chose different expectations by incident type for Personal. This is an offline design review. Existing [recovery targets](../../football-intelligence-platform-spec.md) and [incident procedures](OPERATIONS.md) remain in force. Record proposed targets separately from measured performance. Preserve the original incident start time when changing categories. Apply all relevant safeguards when incidents overlap. Treat uncertain harm as requiring investigation before applying a longer outage allowance.

**4c.2e.2 Availability only.** The owner proposed 24 elapsed hours from service loss through a verified reader journey, including absence. Limit this proposal to Personal outages with intact data, protected access, working monitoring and no indication of safety, security or spending issues. The four-hour baseline remains in force pending approval. Alert delivery and data loss limits are unchanged.

###### Security, privacy and safety response

**2e.3a Scope.** Suspected unauthorised access, exposed private data or a credible safety report triggers urgent review. Do not wait for the ordinary outage deadline. The [release runbook](RELEASE.md) requires immediate paging for safety reports. [Operational readiness](OPERATIONS.md) requires distinct primary and backup coverage for operations, moderation and editorial duties. No independent backup response has been demonstrated. An alert or second device cannot acknowledge an incident on behalf of an unavailable owner.

**2e.3b Coverage decision.** The owner selected owner-only response with automated containment as the proposed Personal model. No new automation is active. The distinct backup requirement remains unresolved. Keep HOLD until the design and evidence satisfy the applicable gates.

###### Acknowledgement and missed alerts

**3c.1 Existing controls.** The [notification plan](OBSERVABILITY.md) calls for mobile and email in parallel for pages, with immediate safety paging. Preserve this at all hours. Record UTC detection, dispatch, delivery per channel, explicit human ownership, containment and verified resolution separately. A delivery receipt, automatic action or silent alert cannot establish human ownership. The three-second local receipt check and four-hour local repeat interval are not hosted acknowledgement targets.

**3c.2 Coverage hours.** The owner selected a daily window in `Australia/Sydney`, including weekends, with best-effort response overnight. Keep exact hours in the private operating record. This is a planning assumption. Travel, illness and unexpected absence may interrupt coverage. Keep urgent notifications active at all hours.

**3c.3a Define acknowledgement.** Start at the first detection of the incident. Stop when the owner explicitly accepts responsibility for investigating and records the time privately. Measure elapsed minutes using UTC timestamps. Count notification delays and preserve the original detection time across retries, duplicate alerts and handoffs. Delivery receipts, opening a message and automated protective actions do not constitute acknowledgement. Safety paging and urgent protective action must not wait for the human deadline.

**3c.3b In-hours choice.** The owner proposed 120 elapsed minutes from detection for urgent security, privacy and safety incidents detected during coverage. Keep immediate safety paging and urgent containment independent of this target. The proposed boundary rule can place a deadline after coverage ends. Assess feasibility in 3c.3d before acceptance. No hosted timer or staffing guarantee is implied.

**3c.3c Overnight choice.** The owner proposed explicit human acknowledgement by one hour after the next scheduled Sydney opening for incidents first detected outside coverage. Keep the actual schedule private. Measure the entire delay from detection, including owner absence. Immediate safety paging and protective action remain independent of this deadline.

**3c.3d.1 Boundary model.** Classify by the first detection instant in `Australia/Sydney`. Include opening and exclude closing. An alert one minute before opening has 61 minutes remaining. At opening the daytime target gives 120 minutes. A detection at closing is due the following morning. Repeats do not change the original classification. Nine offline timing examples covered these boundaries, a normal night, both seasonal transitions and both occurrences of a repeated local time. These calculations do not demonstrate live response capability.

**3c.3d.2 Evening transition selected.** This supersedes the initial boundary model for late daytime detections. If the two-hour deadline falls exactly at closing, it still applies. For later detections before closing, aim to acknowledge by closing and retain the next morning deadline as the fallback. At closing the overnight rule begins. Preserve the original detection instant and record carryover separately. Never defer urgent protective action or immediate safety paging.

**3c.3d.3a Seasonal comparison.** Under the proposed fixed Sydney deadline, elapsed hours from closing are nine normally, ten when clocks go back and eight when they go forward. From one minute into the transition the corresponding waits are 659, 719 and 599 minutes. Flag the nearly twelve-hour exposure for the owner-absence review. Keep exact coverage hours private.

**3c.3d.3b Repeated and skipped hours.** Resolve calendar boundaries in `Australia/Sydney` using the [NSW clock changes](https://www.nsw.gov.au/about-nsw/daylight-saving). Store detection and deadline instants in UTC. Compare elapsed time without rounding. Preserve separate detections during both occurrences of a repeated local time and never schedule a fictitious detection in the skipped hour. Eleven offline examples covered the boundary, carryover, closing, both offsets of the repeated hour and the spring jump. These were calculations only.

**3c.3d.3c Fixed Sydney time selected.** The owner chose the same Sydney local schedule year-round without an additional elapsed-time ceiling. Use UTC for elapsed measurements. Carry the longer autumn exposure into the coverage review. Keep the schedule private and the existing gates in force.

**3c.3d.4a Evidence review.** The [drill checker](../../infra/operations.mjs) requires ordered detection, acknowledgement, containment and verification timestamps for completed exercises. It does not decide whether the proposed Personal acknowledgement deadline was met. Six illustrative offline comparisons checked presence and absence of acknowledgement immediately before, at and after a synthetic deadline. These examples do not test hosted behaviour.

**3c.3d.4b Boundary decision.** The owner selected a strict deadline with no grace period. Compare the first explicit human acceptance with the applicable deadline using unrounded instants. At or before the deadline counts as on time. Later acceptance counts as late. Without acceptance the alert is pending through the deadline and overdue immediately afterwards. The evening close is a best-effort checkpoint for carryover incidents. Use the morning fallback as their final deadline. Keep the original deadline for earlier daytime alerts.

**3c.3d.4c.1 Evidence assessment.** The [completed exercise schema](../../packages/contracts/src/operations.ts) requires an acknowledgement timestamp and has no dedicated deadline or missed-response field. Never invent a timestamp for an unanswered incident. Five illustrative offline comparisons covered pending at the deadline, overdue just afterwards, exact acceptance, late acceptance and later observation of the same late response. No runtime behaviour changed.

**3c.3d.4c.2 Late ownership decision.** The owner selected full history. Retain the detection time, original deadline and first explicit human acceptance. Calculate total response time from detection. Count one missed deadline per incident, regardless of reminders. No mandatory explanation is required for every late response. On late acceptance change the current status from overdue to acknowledged late. Preserve the miss and freeze the delay at acceptance. For example, 135 minutes to respond against a 120-minute target is 15 minutes late. Repeated alerts or acknowledgements must not reset the clock.

**3c.3d.4c.3 Severity-based follow-up selected.** Under the proposed Personal model, suspected compromise, access-control failures, privacy and safety incidents require explicit human acknowledgement even after automated containment. Keep the original deadline and preserve any miss. If severity is uncertain or risks overlap, require human review. Only explicitly eligible transient operational incidents could close automatically after independently verified recovery and documented resolution. A cleared alert alone is insufficient. The existing [human acknowledgement requirement](OBSERVABILITY.md) remains in force until the exception is designed, approved and tested.

**3c.3d.4c.4a Audit design selected.** The owner selected 14 structured fields for Personal. Capture available values automatically and store timestamps in UTC for Sydney-local display.

- Identification includes incident ID, category and severity.
- Response includes detection time, notification history including resolution delivery, acknowledgement deadline and first actual human acceptance time.
- Protection includes automated actions, containment time and independent recovery verification reference.
- Closure includes closure time, method, reason and optional owner notes.

Require a brief restricted review for every critical incident, including security, privacy and safety. Record impact, actions, verification and outstanding corrective work. Distinguish unknown causes from confirmed findings. Routine notes remain optional. Never invent a human acknowledgement for eligible automatic closures. Exclude credentials, sensitive report content and unnecessary personal details.

**3c.3d.4c.4b Reporting design selected.** Provide a private dashboard with rolling 7-, 30- and 90-day views, month-on-month comparisons and an automated monthly aggregate summary. Separate critical and routine incidents. Exclude identifiers and sensitive details from summaries.

Track total and critical incident counts, on-time acknowledgement rate, missed deadlines, mean time to first human acknowledgement, time to containment, time to verified recovery, verified automatic closures as a share of all incidents, notification failures and outstanding reviews. Show sample sizes and incomplete outcomes alongside elapsed-time metrics.

The [Personal log retention target](PROFILES.md) is shorter than the longest trend window. Plan separate minimised aggregates and flag incomplete periods. Review retention, access, scheduled delivery, duplicate prevention and cost before implementation. No schedule or retention change is approved.

**Counting rules.** Group distinct incident IDs by detection period and state the reporting cutoff. Calculate on-time human responses divided by all human-required incidents whose deadlines have passed at cutoff. Count one miss for each late or still overdue incident. Repeated notifications and late acceptance do not create additional misses. Show cases whose deadlines have not passed separately. Report N/A for an empty denominator. Separate verified automatic closures from human responses. Include outstanding critical reviews, delivery failures and elapsed times to acknowledgement, containment and verified recovery. Keep summaries aggregate.

For example, six on time, one late and one overdue give six of eight (75%) with two misses. Two eligible automatic closures do not affect this rate. A later acknowledgement of the overdue case changes the outstanding count but preserves both misses.

**3c.3d.4d.1 Closure model selected.** The owner selected separate operational recovery and administrative closure. Track detected, contained, recovered and verified milestones when applicable. Record restoration and independent verification times separately. Use verified recovery for the restoration target. A critical incident enters review pending after verification and remains open until mandatory review and all required closure checks are complete. Track human acknowledgement independently and preserve missed deadlines. Automated containment can precede human ownership. Administrative follow-up does not extend the recovery time.

**3c.3d.4d.2a Verification model selected.** Use automated checks independent of the triggering alert and recovery action for eligible routine incidents. Require additional explicit human confirmation for critical incidents, database corruption, account compromise, privacy exposure, access-control failures and community safety incidents. For safety cases use automation where applicable and always require human review. Check affected functionality, expected denials and legitimate access. Follow [scenario checks](OPERATIONS.md) and retain restricted evidence references. Missing, contradictory or inconclusive required evidence leaves verification pending. Acknowledgement alone cannot establish recovery.

**3c.3d.4d.2b Evidence-based reopening selected.** Attach duplicate alerts to the open incident without counting another miss. Record unrelated causes separately. If evidence shows the original failure never cleared, reopen the original record and repeat verification. Preserve timestamps, evidence, first acknowledgement and missed deadlines. A fresh failure after demonstrated recovery receives a new linked ID and its own response clock. If uncertain, investigate separately pending correlation. Escalate urgent harm immediately regardless of attribution.

**3c.3d.4d.3 Recommended design B.** The [current validator](../../infra/operations.mjs) requires acknowledgement before or simultaneous with containment. For a future version, consider recording the automated action time, actor and outcome separately from human ownership. Require evidence that containment worked before claiming success. Retain the existing manual order and required human checks for critical cases. Preserve the true action time and flag the ordering conflict for 3c.5 before changing rehearsal evidence or validation. Never backdate acknowledgement or postpone protection to satisfy the checker.

**3c.4 Missed alerts.** Decide separately how to handle delivery failure and delivery without human response. Define a verified fallback route, repeat limits and an escalation deadline. Do not duplicate a successful delivery to compensate for failure on another channel. Keep the incident open without an authorised responder. Specify bounded protective actions under 2e.3d and 2e.3e. A missed alert alone must not trigger an unreviewed shutdown.

**3c.5 Evidence.** Plan synthetic tests for both channels, single and total delivery failure, missing acknowledgement, owner absence across a coverage boundary and verified restoration. Record any unmet deadlines and identify who can act. Compare with [operational coverage requirements](OPERATIONS.md). Two channels to one person cannot prove independent coverage. No live notifications or policy changes are authorised by this review.

###### Containment and verification

**2e.3d Security and privacy.** For a compromised session or exposed private report, identify who can restrict affected access, preserve restricted evidence, assess exposure and initiate any required notification review. Specify containment deadlines separately from restoration. Do not include private report text in alerts.

**2e.3e Safety.** Rehearse a synthetic credible threat or disclosure of personal information. Specify who can limit visibility, escalate urgent harm, preserve an audit trail and review a contested decision. Record time to protective action. Keep reporting available during restrictions where safe.

**2e.3f Verification.** Define who verifies restricted content and access from affected and unaffected accounts, outstanding harm, alert delivery and safe reopening. Require an owner-absent rehearsal with UTC detection, acknowledgement, containment and verification times. Carry any unproven coverage into 4c.2e.6. No proposed model changes launch gates.

###### Remaining recovery decisions

**4c.2e.4 Data integrity.** Decide separately how much recent data may be lost and how long verified recovery may take. Start from 24 hours and four hours respectively. Include stopping unsafe writes, restoring in isolation, checking integrity and verifying reads and replay. Require measured evidence before claiming either target.

**4c.2e.5 Unexpected spending.** Separate a forecast warning from rapidly increasing charges. Decide who receives independent alerts and who can authorise containment while the owner is away. Record detection and action deadlines separately. The [budget](#ready-10a-scope) cannot cap charges. No automatic shutdown is authorised.

**4c.2e.6 Coverage check.** Walk through loss of the operator device, administrator lockout and owner unavailability separately. Repeat with an outage plus suspected compromise or spend escalation. Identify the responder and independent access path for each time-critical action. Mark an untested or unavailable route as a gap.

**4c.2e.7 Reconcile.** Compare each proposed deadline with existing controls and realistic absence periods. Capture conflicts, unresolved decisions and required drills before handoff. No preference here changes a gate, authorises provider access or opens the execution window.

**4c.2f Handoff.** Record the decision and evidence gaps privately, with only a sanitised summary here. Reassess before invitations, any profile expansion, material identity changes or significant incidents. Do not claim readiness or resume deferred setup without a separate decision. If unresolved, remain offline.

##### Consolidated Personal recovery recommendation

These planning defaults preserve current controls. They are not implemented or approved exceptions.

- **Incident evidence.** Keep legacy manual records valid under their original schema. In a new version, allow successful automated containment after detection and before acknowledgement. Preserve the actor, action, outcome and actual times. Reject pre-detection actions, failed containment presented as success, and critical closure without human acceptance, verification and review.
- **Alerts and safety.** Page immediately through both planned channels. Escalate a failed route immediately through an independently verified path if available. At a missed deadline issue one deduplicated reminder and keep ownership open. Without a reachable responder record a coverage failure. A cleared alert cannot stand in for human review.
- **Containment.** Propose immediate, reversible restrictions scoped to a confirmed affected session, route or submission. Require separate review of triggers, permissions, rollback and false positives before activation. Preserve reporting and independent monitoring. Critical safety reports require immediate human escalation. No demonstrated overnight response exists.
- **Data and cost.** Retain the 24-hour maximum data loss and four-hour verified recovery targets for data incidents. The proposed longer outage target applies only to availability. Keep independent billing alerts, escalate rapid spend immediately and require owner approval for service shutdown. No spending limit or automatic shutdown is assumed.
- **Decision.** Owner-only automation cannot restore independent administrator access or guarantee response during absence. A combined lockout and security incident exposes both gaps. Keep the deferred work paused and remain local. Before reconsidering launch, demonstrate independent recovery, resolve staffing and escalation requirements, and rehearse combined failures. Keep existing gates until separately reviewed and tested.

##### Remaining permission checks

**4c.3 Evidence gate.** Require verified separate recovery under the applicable controls. Check the [clean revision](../../infra/candidate.mjs) including untracked files, verify the provider lock digest against the reviewed revision, and independently confirm the encrypted working location and default workspace in the actual isolated operator environment. Preserve pending changes. Never start a timed review to resolve missing prerequisites.

**4c.4 Proposed scope only.** Privately identify the intended operator and organisation. Limit the proposed reads to CLI and ADC principal verification, parent and folder/project inventory including pending deletions, name and exclusion checks, and the same parent’s logging default. Exclude billing, IAM changes, API activation, Terraform plan and apply. Follow [private evidence handling](#gcp-05d3c4-evidence-separation). If additional access is necessary, stop and reassess.

**4c.5 Separate permission.** Once prerequisites pass, present the exact operator, scope and UTC interval privately for explicit owner authorisation. Limit the window to at most 60 minutes. Confirm permission is current before starting 4d. Stop on denial, expiry, drift, missing visibility or revocation. Permission to read does not authorise provisioning.

#### Remaining live checks

**GCP-05d.4d Operator.** Check the isolated shell for unintended project, credential and impersonation overrides. Privately compare the intended administrator with the CLI and Application Default Credentials principals. Never print tokens or store credentials in evidence. Stop on mismatch or uncertainty.

**GCP-05d.4e Parent and projects.** Compare the organisation with the private parent record. Follow [GCP-05a](#gcp-05a-read-only-verification) across all visible folders and pages, including pending deletions. Compare both exact project IDs and case-insensitive names. Exclude My First Project and unrelated resources. A collision-free inventory cannot guarantee global availability. Stop on collisions or incomplete coverage.

**GCP-05d.4f Regional default.** Obtain a fresh authorised observation of the organisation logging default for that exact parent. Require `australia-southeast1` and a timestamp within the active UTC window before the decision. Do not substitute historical observations or the provider region. Stop on missing permissions or drift without changing settings.

**GCP-05d.4g Handoff.** Record only sanitised outcomes in the backlog. Preserve original evidence privately. Hold on gaps, drift or expiry. Billing reads require separate scope. No part of this walkthrough authorises provisioning.

**GCP-05d.5 Refresh authority.** Under approved read scope, check billing linkage authority, existing budgets, alert ownership, service prerequisites, inherited permissions, absence of persistent keys and broad creation rights. Stop on drift or missing visibility.

**GCP-05d.6 Temporary access.** Document the minimum principal, role, resource, expiry and removal owner for each gap. Require separate approval before granting anything. Verify actual expiry conditions and effective removal after use or abandonment. A review deadline cannot revoke a grant.

**GCP-05d.7 Handoff.** Record only sanitised outcomes. Hold on missing, expired or inconsistent evidence. If complete, hand off to GCP-05e for separate protected plan review. [READY-10b](#ready-10b-separate-decision) remains mandatory before provisioning.

### GCP-05d offline rehearsals

**Incident ordering.** The [Personal incident rehearsal](../../infra/hosting/personal-incident.mjs) accepts strict [versioned exercise records](../../packages/contracts/src/personal-review.ts) with UTC millisecond timestamps. Supply Sydney opening and closing hours privately. Tests use a different, synthetic schedule. Run `node --test infra/hosting/personal-incident.test.mjs` after building contracts. Compare the first acknowledgement with the deadline, retain missing delivery channels and verify the owner review before critical closure. A successful action records containment only. A separate verification reference cannot prove authenticity by itself. Check original records privately.

This simulator sends nothing and does not feed the [release gate](../../infra/operations.mjs). Existing operations.v1 evidence and distinct coverage requirements remain mandatory. No local result proves human availability, live delivery or recovery.

**Offline reporting.** Run `pnpm --silent personal:report < "$synthetic_snapshot"` with a synthetic [incidentSnapshot](../../packages/contracts/src/personal-review.ts) outside the evidence bundles. The [fixture](../../infra/hosting/personal-incident.test.mjs) illustrates the format. Use one canonical record per incident ID and UTC millisecond times. Duplicate IDs are rejected. Retain the original ID and history for an unresolved failure. Give a verified new occurrence a new ID and reference the earlier one. Correlation requires human evidence review.

[Reporting](../../infra/hosting/personal-report.mjs) groups by detection in half-open rolling 7, 30 and 90 day intervals and the last two complete UTC calendar months. Status is evaluated at the supplied cutoff. A partial period has complete set to false. A missing denominator returns null. Rates are fractions. No notification payloads, identifiers, raw timestamps of incidents or operator schedule appear in the output. Use restricted local display even for aggregates. No scheduler, email or persistent records.

**Missed response rehearsal.** The responsePlan helper returns recommendations only. Missing mobile or email delivery raises a coverage gap. An overdue alert requires a single reminder keyed by incident and deadline, with human follow-up still open. A caller must deduplicate before any future delivery. Immediate safety paging, scoped reversible restrictions, preservation of evidence, cost review and stopping unsafe writes require separate verified routing and authority. Simulate a lost device during a privacy event and a spend surge during owner absence. No authorised responder is demonstrated for either case. Keep both as blockers. Automatic actions never confer administrative recovery.

### GCP-05d prerequisite checks

Build contracts first with `pnpm --filter @footballfan/contracts build`. Run `pnpm --silent foundation:prerequisites status` from the repository root. This needs no credentials or evidence. It examines Git cleanliness, the tracked bootstrap lock, environment override names and local workspace selector. It cannot prove disk encryption, effective access or the active workspace. An absent selector is not proof. The initial offline assessment reported HOLD for the 34-resource inventory. The working tree is uncommitted and live evidence is absent.

The [checker](../../infra/hosting/prerequisites.mjs) performs no provider requests. A valid report exits 2 for HOLD, even for internally consistent observations. Invalid commands, unsafe bundles and unreadable JSON exit 1. Do not pipe an exit code into an approval or apply step.

For offline rehearsal use `node --test infra/hosting/prerequisites.test.mjs`. The [synthetic examples](../../infra/hosting/prerequisites.test.mjs) exercise the [strict contracts](../../packages/contracts/src/personal-review.ts). Never reuse fixture statements as observations. Keep any future authorised input in a separate private sibling directory outside the seed, review and decision bundles. Do not collect it now.

- **4c–4g.** The review mode expects only `prerequisites.json`. Compare the commit, protected suffix, observed operator, ADC identity and organisation with independently reviewed originals. Retain the actual scope, validity and revocation record privately for each permission. Check paginated inventory including pending deletions. Include the excluded existing project, never target it. Confirm capacity for two projects and fresh parent-bound Sydney logging. Validate device, directory, IAM, billing and payments recovery separately.
- **5.** Reconcile the open AUD billing account with the approved account. Privately check account-wide budgets and overlap. Require one owner, no duplicate Personal budget, a reviewed recipient and authority to link both projects and manage the budget. Compare the A$50 target, actual alerts at A$15, A$30, A$40 and A$50, forecast at A$50 and all 17 expected service addresses. No automatic spend cap exists. Check permission to activate services without enabling them.
- **6.** A review of an already authorised temporary grant requires the exact operator, organisation and Project Creator binding. Compare separate approval, grant, observation and expiry times, cleanup owner and absence of broad creation rights. Stop at the earlier of grant expiry and review expiry. After use or abandonment, use removal mode with the original snapshot and `removal.json` only. Check the binding and effective permission independently, including domain access. A matching timestamp alone cannot establish removal. Never delay cleanup if a record is incomplete.
- **7.** A future reviewer can use `pnpm --silent foundation:prerequisites review "$private_dir"` or `pnpm --silent foundation:prerequisites removal "$private_dir"`. Recheck raw evidence and authorisations independently. The commands only check consistency of supplied facts. A matching review permits consideration of GCP-05e, never automatic execution. A removal check cannot substitute for a current review. Historical approvals are not reusable.

**Offline handoff.** The owner-only model leaves overlapping privacy and financial incidents uncovered if the sole device or operator is unavailable. Preserve immediate alerting, record an explicit coverage gap and escalate privately. The rehearsal returns a stable reminder key for caller-side deduplication. It does not store or dispatch reminders. Reopening requires the original detection and first acceptance. New linked failures must follow verified recovery. The proposed ordinary outage tolerance remains separate from the four-hour data recovery target. No owner exception, delegation, automatic shutdown, subscription or privileged role change was introduced.

**Offline dashboard.** In a private working location outside the evidence bundles, use `(umask 077 && set -C && pnpm --silent personal:report --html < "$synthetic_snapshot" > "$new_private_report")` with a new output filename. Open the resulting HTML locally. The [dashboard](../../infra/hosting/personal-dashboard.mjs) contains aggregate tables, no scripts or remote assets. It is a file protected by local permissions, not an authenticated hosted page. Treat partial periods as incomplete. Do not publish, email or add the output to a bundle. A scheduled summary and an authenticated dashboard require separate delivery, retention, access and cost review.
