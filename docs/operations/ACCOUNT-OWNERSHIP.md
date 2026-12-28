# Administrative accounts

This is a proposed ownership register. Record actual owners, alternate contacts, recovery material and proof of control in the restricted operator vault. Git contains role names only.

| Service                | Accountable role            | Control and exit check                                                                                            |
| ---------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Registrar              | Domain owner                | Verify renewal and independent recovery, export delegation and confirm transfer eligibility                       |
| Cloudflare if adopted  | DNS administrator           | Use individual accounts, scoped zone permissions and exported DNS records. Preserve mail records before any move  |
| Google identity        | Account owner               | Dedicated named administration identity with an independent recovery address. Keep daily application use separate |
| Google Cloud           | Billing and platform owners | Verify project parent, invoices, both project numbers and access to encrypted state before transferring billing   |
| GitHub and GHCR        | Repository owner            | Recover repository and environment access, preserve signed digests, rotate automation grants                      |
| Better Auth and Google | Identity administrator      | Review client ownership, revoke parents and test independent recovery                                             |
| Transactional mail     | Messaging operator          | Verify sender control, export suppression records and revoke keys before cancellation                             |
| Telemetry              | Incident lead               | Confirm alert route, retention and restricted evidence export before disconnecting                                |

Prefer independently recoverable administrator accounts. A mailbox on the managed domain must not be the only way to recover its registrar or DNS. Enrol strong MFA, keep a separately stored backup factor and rehearse loss of the primary device. Never share passwords. Where one owner holds several roles, record the concentration risk and review it before wider access.

Before handover verify the successor can authenticate and receive alerts, inventory service accounts, rotate delegated credentials and remove old access. Record the date and evidence privately. Cancel paid services only after data export, retention review and explicit approval.
