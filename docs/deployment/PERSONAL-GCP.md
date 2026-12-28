# First private Personal deployment

AUTH-19 through AUTH-35 cover offline [Better Auth qualification](../runbooks/BETTER-AUTH.md). AUTH-36 remains on hold. Revalidate PRE-03 Google consent and factors, PRE-04 invitation and denial, PRE-07 secret access, PRE-08 private pools, PRE-09 callback DNS, PRE-10 private delivery and PRE-13 evidence before any deployment.

**HOLD.** This sequence describes preparation and future approved work. Running CI grants no cloud authority. Start on a clean candidate checkout. Confirm [status](../STATUS.md), build locally, then inspect the model.

```sh
pnpm build
pnpm profile:plan personal
pnpm --silent preflight personal demo42
```

The synthetic suffix selects no real project. With no receipts expect exit 2 for hold. Exit 1 indicates a check error. Even exit 0 requires independent [release review](../runbooks/PREFLIGHT.md).

## Proposed private topology

```mermaid
flowchart LR
  Friend[Invited browser on private network] --> DNS[Private DNS and HTTPS]
  DNS --> Web[Cloud Run web ingress]
  Web --> API[Loopback API]
  API --> SQL[(Private Cloud SQL)]
  Jobs[Paused job schedules] -.-> SQL
  State[Separate state project] --> Bucket[Protected Terraform state]
```

A login alone cannot reach a private network. Resolve private connectivity for friends before promising access. Keep the public apex, Cloudflare proxy and production traffic unchanged.

## Approval sequence

Every row involving a live service requires prior owner authorization. Use only reviewed plans and the linked procedures. A failed verification blocks subsequent steps.

| Stage and owner           | Prerequisite and procedure                                                                                                    | Cost exposure                      | Evidence and reversal                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1. Owner and billing      | [Account recovery](../operations/ACCOUNT-OWNERSHIP.md), quotes and [spending controls](../runbooks/SPENDING.md)               | All projects and external services | Verify recovery and alert receipt. Hold spending on uncertainty                                                          |
| 2. Identity administrator | Confirm [MFA entitlement](../runbooks/IDENTITY.md), private origin and recovery                                               | Tenant subscription                | Verify timestamp and denial. Disable access on failure                                                                   |
| 3. Bootstrap operator     | Approved parent and billing, [two projects and protected state](../runbooks/GCP-BOOTSTRAP.md)                                 | KMS, storage and logs              | Restore state copy under isolation. Freeze writes on lock failure                                                        |
| 4. Security operator      | [Federation](../runbooks/GITHUB-FEDERATION.md) then [scoped runtime accounts](../runbooks/RUNTIME-IAM.md)                     | Secrets and audit                  | Prove wrong claims fail. Suspend provider or affected binding                                                            |
| 5. Database operator      | [Private SQL](../runbooks/PRIVATE-SQL.md), backup, migrations through 018 and scoped privileges                               | SQL, network and backups           | Verify TLS and restore drill. Keep writers stopped if recovery fails                                                     |
| 6. Network operator       | [Private staging DNS and TLS](../runbooks/STAGING-HTTPS.md) with owned certificate                                            | Private load balancing and DNS     | Verify from authorized network. Restore previous records and certificate                                                 |
| 7. Release owner          | Approved [candidate](../runbooks/PROMOTION.md) and [hosting plan](../runbooks/PORTABILITY.md)                                 | Compute and registry               | Probe private route and anonymous denial. Personal has one slot. Preserve previous digest and rehearse revision rollback |
| 8. Operations             | [Telemetry](../runbooks/OBSERVABILITY.md), [incidents](../runbooks/OPERATIONS.md), [email](../runbooks/TRANSACTIONAL-MAIL.md) | Logs and delivery                  | Confirm alerts and suppression. Suspend outbound work on failure                                                         |
| 9. Membership operator    | Approved [private invitation](../runbooks/PRIVATE-ACCESS.md) and network path                                                 | Seats and support                  | Test one user, expiry and revocation before expanding. Revoke membership separately from provider sessions               |

If promotion tooling requires two slots, stop and resolve the profile mismatch with an approved plan. Never borrow production settings. Keep schedules, publisher access, outbound email and AI disabled until each separate gate passes.
