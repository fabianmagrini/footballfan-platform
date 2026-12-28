# 0031 • Managed sign-in with local privilege approval

Retain Auth0 as the sole managed runtime integration and supersede the privilege model in [0030](0030-identity-selection.md). Keep local development isolated. No purchase or deployment is approved.

The [evaluation](../runbooks/AUTH-REVIEW.md) measured five offline paths. Base cost favors Better Auth and WorkOS. Better Auth now has real local session and recovery coverage but lacks proven social step-up, native handoff, persistent operation and recovery ownership here. WorkOS needs a server challenge bound to a session and tested custom audiences. Clerk has useful factor ages but the origin binding is insufficient for the existing client policy. Google still lacks the approved-client proof. No alternative has demonstrated the existing end-to-end browser and API controls. Revisit WorkOS for managed cost or Better Auth for self-hosting when these gaps can be tested.

The hosted runtime must intersect signed evidence with local approvals. Retire implicit privileged access, including existing sessions without issuance evidence. Keep the managed verifier optional and disable hosted sign-in without configuration. Do not run dual issuers. Require MFA cost acceptance, residency evidence, live recovery tests and explicit approval before activation. If unaffordable, keep access disabled pending a successor decision.

Roll out the additive migration and restricted database grants first. Approve staff individually. Deploy the Action and API together under an access hold, verify denial and reauthentication before reopening. On failure close managed access, revoke sessions and investigate. Keep grant history and never restore the provider-only privilege path.

[0032](0032-better-auth.md) replaces the target provider. Retain the local privilege boundary.
