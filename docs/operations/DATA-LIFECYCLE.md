# Data lifecycle

Treat actor identifiers and stable hashes as personal data. Use purpose-limited access. [Operations](../runbooks/OPERATIONS.md) defines the candidate-specific schedule and approval records. No universal retention duration is implied here.

| Data                  | Owner and purpose                   | Trigger and disposition to verify                                                           |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------- |
| Source revisions      | Editorial, attribution              | Licence expiry or revocation blocks use. Review permitted retention and restricted history  |
| Account and profile   | Identity, admission                 | Closure or suspension revokes access. Verify local and provider records separately          |
| Sessions              | Identity, short-lived authorization | Expiry or logout. Purge expired records even during inactivity                              |
| Community             | Community, participation            | On closure remove preferences and votes and check comment placeholders and retained history |
| Reports and sanctions | Safety, appeals                     | Restrict reporter identity and review retention at case closure                             |
| Editorial and AI      | Editorial, decision accountability  | Retain approved audit evidence under schedule. Never expose private proposals to readers    |
| Transactional mail    | Messaging, delivery and suppression | Verify [suppression](../runbooks/TRANSACTIONAL-MAIL.md) survives retries without recontact  |
| Telemetry             | Operations, diagnosis               | Limit fields and expire exports by destination                                              |
| Backups               | Database operator, recovery         | Track expiry and reapply later closures and withdrawals before restoring traffic            |

## Operator review

Verify the requester through an independent approved channel. Resolve the exact issuer and subject. Inventory linked rows, separate third-party data and protected audit material, and review export scope with the data owner. Deliver any approved export privately. Record only a restricted case reference.

For deletion, revoke admission, privileged grants and sessions, confirm account closure, request provider disposition and check denial after restore. Track remaining copies, approved holds and backup expiry to completion. The local closure test in [community-test](../../apps/api/scripts/community-test.mjs) does not certify provider erasure. Hosted export, deletion and policy sign-off remain outstanding.

## Member receipts

Treat actor hashes, intent fingerprints, UUIDs, timestamps and compact acknowledgements as pseudonymous data. Predictable inputs can be guessed. Keep raw bodies and credentials out of receipts and logs. Delete member_receipts at account closure. Retain the closure UUID with the closed subject hash. No automatic expiry is configured. Review growth and retention before rollout because deleting receipts can permit duplicate writes.
