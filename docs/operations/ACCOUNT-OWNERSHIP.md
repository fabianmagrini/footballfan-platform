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

## FootballFan Google administration

Work through [GCP-01](../BACKLOG.md#personal-gcp-rollout) one checkpoint at a time. Only mark a checkpoint complete after the owner confirms the result. Keep email addresses, passwords, codes, screenshots and recovery details out of Git and chat. The local demo identities are unrelated to cloud administration.

### GCP-01a — Choose the owner and account type

The FootballFan account owner confirmed an existing Google Cloud Identity setup. Use that organization. Keep individual account details in the restricted operator vault. No additional Gmail account or organization is needed.

### GCP-01b — Verify sign-in

Keep the local demo open. In a separate browser profile, open the [Google Admin console](https://admin.google.com/) and sign in with the existing managed administrator identity. Verify that the console opens for the expected FootballFan organization and that the account is individually assigned and reserved for administration. If the wrong organization appears, access is denied or the account doubles as an everyday login, leave this checkpoint open. See [Google’s sign-in guide](https://support.google.com/chrome/a/answer/182076).

This checks Cloud Identity administration only. Google Cloud IAM and billing permissions are separate checks. Do not change roles or create projects here.

### GCP-01c — Confirm recovery

The goal is to reach a recovery mailbox even if both the FootballFan admin login and domain are unavailable. Keep the current Admin console session open.

1. Choose a separately secured mailbox outside footballfan.com.au. Confirm you can open it independently in another browser profile and receive a test message. Avoid aliases forwarding to FootballFan or an account whose only recovery path depends on FootballFan.
2. In the dedicated admin profile, open [Google Account security](https://myaccount.google.com/security). Check the selected account, then look under **How you sign in to Google → Recovery email**. Review the existing address first. If needed, add the independent address and complete any verification prompt privately.
3. Return to the setting and confirm the saved address. Review any recovery phone separately. Keep current sign-in methods intact. See [Google recovery options](https://support.google.com/accounts/answer/183723?hl=en).
4. Check whether the managed account permits self-service recovery or requires an administrator-assisted process. A saved address alone does not establish password reset eligibility. If the option is missing or restricted, keep this checkpoint open and identify the approved recovery route. Do not change organisation-wide policies or attempt a password reset for this check.

Confirm the mailbox is independently accessible, the recovery option is saved and verified where prompted, and the permitted route is understood. Record only the outcome in the backlog. Keep addresses, phone numbers, verification codes and private evidence out of Git and chat. Rehearse backup sign-in separately in GCP-01e.

### GCP-01d — Protect sign-in

Keep the existing admin session open. Use the dedicated Cloud Identity account on a device only you can unlock. This checkpoint is separate from FootballFan demo MFA.

1. Open [Google Account security](https://myaccount.google.com/security). Under **How you sign in to Google**, verify [2-Step Verification](https://support.google.com/accounts/answer/185839?hl=en) is on. If it is off, follow the setup prompts. Keep working factors in place.
2. Under **Passkeys and security keys**, check for a key you control. If needed, [create a passkey](https://support.google.com/accounts/answer/13548313?hl=en) on a trusted personal device or FIDO2 hardware key. Confirm it appears in the list. Managed accounts may require a password before a passkey.
3. Register a spare hardware key and store it separately, or use [backup codes](https://support.google.com/accounts/answer/1187538?hl=en) if permitted. Keep codes securely offline, accessible without the primary device or admin account. Generating a replacement set invalidates the previous one. Confirm you can access your password independently if needed.
4. If organisation policy blocks a method, leave the checkpoint open while reviewing permitted alternatives. Do not weaken policy or remove working methods. Record only the outcome. Never share codes, passwords, key identifiers or setup screenshots.

Save the actual backup sign-in test for GCP-01e.

### GCP-01e — Rehearse recovery

This checks backup sign-in with a known password where required. It does not test a forgotten password or a full account lockout.

1. Keep the original signed-in administrator session open. Prefer a second trusted device. Alternatively, use a fresh browser guest session on the same computer and record that the device loss was simulated. Avoid autofill or approval from the primary device.
2. Open the [Google Admin console](https://admin.google.com/) in the test session. Enter the dedicated administrator identity. If Google offers the usual passkey or phone prompt, choose **Try another way**. Enter the password if required.
3. Use one previously configured backup method. For [backup codes](https://support.google.com/accounts/answer/1187538?hl=en), choose the eight-digit backup code option and enter one unused code on Google's sign-in page. For a [spare security key](https://support.google.com/accounts/answer/13548313?hl=en), select the hardware key option and follow the prompts with the spare.
4. Confirm the backup method was actually used and that the expected FootballFan organisation and **Directory → Users** open. An existing session or automatic primary passkey sign-in is inconclusive. Make no account or directory changes.
5. Sign out of the test session only and close it. Mark any accepted backup code as spent. Secure the remaining codes or return the spare key to separate storage. Check that the original session remains available.
6. Privately record the date, administrator role, method type, device scenario, result and any single-owner risk. Share only the outcome. Close GCP-01 after the owner confirms success.

If the backup method is unavailable or fails, stop and review sign-in options from the original session. Do not remove factors, weaken policy, reset the password or deliberately lock the account. Leave GCP-01e open until the backup route is verified.
