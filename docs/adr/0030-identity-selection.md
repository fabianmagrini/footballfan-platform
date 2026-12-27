# 0030 • Retain Auth0 for offline qualification

## Decision

Keep [ADR 0025](0025-authentication.md) and the existing Auth0 integration for all managed profiles. Local fixtures remain independent. Hosted access stays disabled until configured. This decision does not approve a purchase or a deployment.

## Rationale

The [evaluation](../runbooks/IDENTITY-EVALUATION.md) found no base usage cost advantage at Personal scale. Auth0 already binds the approved client and separate API audiences. Standard Firebase lacks the managed TOTP required for this design. Identity Platform is the Google candidate. Distinct projects isolate the two audiences in tests but increase administration and leave client binding unresolved. These findings apply to FootballFan sign-in only. GCP workload federation and administrator accounts are separate.

## Reconsideration and rollback

Obtain written confirmation of MFA entitlement and total price, residency and recovery before accepting Auth0. Reopen this decision if those terms exceed the approved budget or privacy requirements. Keep launch on hold until satisfied.

Before any Google switch, require a reviewed client-binding design, real SDK integration, verified claim and revocation behavior, enrollment and recovery drills, and equivalent browser and API denial tests. Use a separately approved test environment. Reapprove grants by issuer and subject, audit ownership mapping and never link accounts by email. Invalidate old sessions at cutover. On failure close access, revoke candidate sessions and restore the previous issuer and audited grants before reopening. Never trust both issuers as a fallback.

[ADR 0031](0031-identity-reassessment.md) revisits the decision and requires local privileged grants.
