# Authentication operations

[ADR 0032](../adr/0032-better-auth.md) selects API-hosted Better Auth for Personal, Beta and Production. Local uses isolated signed fixtures. Hosted qualification remains blocked at AUTH-36. See [implementation evidence](BETTER-AUTH.md) and [private reading](PRIVATE-ACCESS.md).

## Configuration

Use the managed settings in the [configuration catalogue](../development/CONFIGURATION.md). The Google web client must allow exactly the approved HTTPS WEB_ORIGIN followed by /api/v1/identity/callback/google. No wildcards, additional clients, token exchange from browsers or caller-supplied return targets. Test return from Google on the approved private network. Keep cloud access, Google account recovery and app privileges independent.

Apply migrations through 021 offline using a migration owner. Restrict the identity pool to usage and row operations in ff_identity. Give the application session role only membership and grant reads, membership activation, invitation redemption, link creation and reads, session and factor ledger operations. Reserve approvals, suspension and factor reset for the operator. Confirm effective grants by testing denied operations. Keep all credential values outside Terraform inputs, logs, analytics and traces. Redact callback URLs, cookies, codes, invitations, receipts and seeds.

## Operator procedure

1. Independently verify the first owner. Use invite from admission.ts with the intended profile, verified recipient address and accountable operator reference. Deliver the returned code privately once. Verify that the pending seat activates only after Google verifies that address. Reconcile any interrupted creation before retrying.
2. Verify the resulting user ID, immutable actor tuple and active membership together. Run ticketFor from recovery.ts only after independent approval. Within five minutes use Account security to enter the ticket, register the displayed key in an authenticator and confirm with a fresh code. Do not send seeds through support.
3. Review staff approval separately. Bind identity_grants to the exact profile and SHA-256 of the UTF-8 JSON actor tuple. Grant moderator for moderation or one of editor and administrator for editorial. Record the approver. Use the next unused code for staff access. Duplicate editorial grants deny access.
4. For compromise, stop traffic if necessary, suspend the actor, remove seats and revoke grants and sessions. For factor loss use resetFactor under independent review. Confirm both browser and operator denial. Preserve audit and closure records. Reinstatement requires explicit ownership review, new enrollment and fresh grants.

## Release gate

Run the [transition rehearsal](BETTER-AUTH.md) on a protected copy. Freeze writes and compare active seats, account links, closures, grants and content. Reject incomplete mappings. Purge all old sessions and pending credentials before reopening. Stop on unknown ownership or failed denial. Never fall back to old provider settings. Use a previously qualified matched API and web build with a compatible database or remain closed. After restore invalidate restored credentials before any traffic.

Require live proof of TLS, OAuth consent and callbacks, private ingress, IAM denials, recovery, Google egress, pool saturation, rate limits, privacy retention, sign-out across devices and a rollback drill before activation. A clean offline preflight must report HOLD.
