# PRE-12 · Spending controls and emergency hold

Personal monitors the entire Google billing account. Beta and production staging budgets filter to the hosting and state projects. For Beta and production only, set billing.state_number separately from billing.project_number. For Personal supply the bootstrap email and omit hosting billing. Check both are billed to the reviewed AUD account. Confirm the monitoring channel by test delivery. Preserve current profile thresholds and add actual and forecast alerts at the full target. The reviewed ceilings and cost models are unchanged. Include DNS, KMS, retained versions, audit logs, email, provider allowances and residual SQL costs in the owner review.

Treat a missing budget, unexplained growth or forecast breach as a deployment hold. At the first warning compare spend by service against the forecast. Escalate projected or actual target breaches immediately to the billing owner. Alerts may be delayed. They cannot enforce a hard cap.

## GCP-02 Billing and spending controls

Use the [rollout backlog](../BACKLOG.md#personal-gcp-rollout) to track each owner confirmation. Keep account IDs, names, personal details, payment information, notification addresses and evidence in the restricted operator vault. GCP-02 covers billing readiness. At GCP-05 verify both project links separately from account-wide budget coverage and delivery.

### GCP-02a — Inventory existing accounts

1. Use the dedicated FootballFan Cloud Identity profile to open [Manage billing accounts](https://console.cloud.google.com/billing). Verify the signed-in identity privately.
2. Open the billing accounts list rather than the projects tab. Select the FootballFan organisation if offered. Clear the active status filter to include closed accounts. If nothing appears, check the unfiltered organisation view if available.
3. Note whether a suitable active account, unrelated accounts, only closed accounts, no visible accounts or a permissions error appears. An empty list does not prove that no account exists. Cloud Identity administration alone does not establish billing access. See [Google’s account visibility and permissions guide](https://docs.cloud.google.com/billing/docs/how-to/find-billing-account-administrator).
4. Report only the category. Do not start a trial, add a card, reopen an account, change permissions or link a project during this check.

### GCP-02b — Choose the payer

The owner confirmed personal use, personal funding and Australia as the billing country. Plan a dedicated FootballFan self-serve account with an Individual payments profile and AUD billing. Verify these values in the console before submission.

The owner reported no visible Cloud Billing accounts. Plan a dedicated FootballFan self-serve account unless the payer expects an existing one. In that case, check access with the billing owner before creating a duplicate.

1. Identify who will be responsible for these costs. For personal use by one person, consider Individual. For an organisation paying for its own use, consider Business (Organization). Confirm any ambiguous payer arrangement before proceeding. The Personal capacity profile and Cloud Identity domain do not determine the payments profile type.
2. Confirm the payer's actual billing country. Google lists [AUD for Australia](https://docs.cloud.google.com/billing/docs/resources/currency). The Personal Terraform budget requires AUD. Pause for review if the actual billing country or currency differs.
3. Record the proposed account choice, payer category and currency only. The payments profile type and billing country cannot be edited in place after creation. Review [Google's account creation guidance](https://docs.cloud.google.com/billing/docs/how-to/create-billing-account). Defer creation, trial enrolment and payment entry to GCP-02c.

### GCP-02c — Verify billing readiness

Complete one checkpoint at a time. Record only the outcome in the [backlog](../BACKLOG.md#personal-gcp-rollout). Keep payment details and identity verification private.

1. **GCP-02c.1 — Inspect the options.** In the dedicated Cloud Identity browser profile, open [Manage billing accounts](https://console.cloud.google.com/billing). Check the signed-in account and organisation. Look for Create account, a trial offer, both, or a permissions notice. Stop before starting either flow. If creation is disabled, check the organisation's Billing Account Creator permission with the responsible administrator. Do not grant roles here.
2. **GCP-02c.2 — Inspect the offer.** The billing list showed only Create account. The owner confirmed no prior trial or paid use and saw the US$300 registration form via [Google’s trial entry point](https://cloud.google.com/free). Review this path first. Seeing the form does not confirm final eligibility or authorise enrolment. [Google’s trial documentation](https://docs.cloud.google.com/free/docs/free-cloud-features) describes automatic creation of My First Project and My Billing Account. Review those side effects before activation. Keep the initial project separate from both planned Terraform projects and avoid duplicate billing accounts. Exclude promotional credits from ongoing cost estimates.
3. **GCP-02c.3 — Verify saved settings.** The owner proceeded through registration. Verify the selected administrator, expected organisation where shown, Australian billing address country, AUD currency and Individual payments profile during GCP-02c.5b. Report mismatches without changing settings or creating a replacement account.
4. **GCP-02c.4 — Owner submission.** The owner reported account creation. Do not repeat registration. The owner confirmed an active trial and no outstanding payment warnings.
5. **GCP-02c.5 — Verify readiness.**
   - **GCP-02c.5a** Open [Billing](https://console.cloud.google.com/billing) and select the new account. On Overview, check whether it shows Free Trial or Paid, any remaining credit and days, and any verification warnings. Credit alone does not establish trial status. [Google explains how to check the trial](https://docs.cloud.google.com/free/docs/free-cloud-features). Do not click Activate or Upgrade.
   - **GCP-02c.5b** Perform a read-only review with the dedicated FootballFan administrator. The owner confirmed Australia, Individual, AUD, Billing Account Administrator access, no unexpected principals and only My First Project linked under footballfan.com.au.
     1. Open [Payment settings](https://docs.cloud.google.com/billing/docs/how-to/modify-billing-account) for the trial account. Check the payments profile country and account type against Australia and Individual. Confirm AUD only from a billing currency label. Record missing fields as unverified. Check the billing account organisation where shown.
     2. In Account management, open [Show info panel](https://docs.cloud.google.com/billing/docs/how-to/find-billing-account-administrator). Check Billing Account Administrator for the intended identity or authorised group. Review any unfamiliar principals privately, including inherited access. Billing Account User can permit linking on the billing side without granting full administration. Verify project-side access at GCP-05.
     3. Review [Projects linked to this billing account](https://docs.cloud.google.com/billing/docs/how-to/view-linked). Check whether My First Project is listed and whether other projects are expected. Record only the outcome. Do not change IAM, payment information, trial status or project links.
     4. Close GCP-02c.3 and GCP-02c.5b only after the owner confirms the relevant settings and resolves discrepancies. Keep identifiers, addresses and screenshots private.

### GCP-02d — Agree spending controls

These are planning decisions. Do not upgrade the trial, apply Terraform or create budgets during this review. Record each decision in the [backlog](../BACKLOG.md#personal-gcp-rollout). Leave unconfirmed decisions open.

1. **GCP-02d.1 — Establish the baseline.** Run `pnpm profile:estimate personal` and `pnpm profile:plan personal` offline. The [cost worksheet](COSTS.md) models Sydney, 730 hours and 5,840 scheduled executions. It returns A$31.92 with recurring allowances and A$40.52 without them. Trial credits are excluded. This models operating workloads, not the current trial bill or the initial paused schedules. A 744-hour scenario costs A$32.44 with allowances. Reprice at GCP-04 including private connectivity, state storage, KMS, audit logs, registry, secrets, backups and taxes. Avoid counting items already in the model twice.
2. **GCP-02d.2 — Revised target.** The [Personal decision](../adr/0033-personal-readiness.md) supersedes the original A$50 combined plan. Allow A$60 per month including applicable taxes before promotional credits. Reserve A$50 for Google and A$10 for Cloudflare. Google notifications cover Google charges only. No spending is authorised.
3. **GCP-02d.3 — Coverage confirmed.** The owner chose one calendar-month Google alert budget (A$50 after READY-03) across all services and all current and future projects billed to the account, without label filters. Include My First Project while linked. Exclude promotional credits, retain recurring discounts and free-tier credits where supported and track net charges, remaining trial credits and expiry separately.

   The [Terraform budget](../../infra/hosting/bootstrap/budget.tf) now uses the Personal rules in GCP-04g.4. Confirm actual provider filters and alert delivery at GCP-05.

4. **GCP-02d.4 — Combined review checkpoints.** Apply this table to both providers together. GCP-04g.3 defines the separate Google notifications.

   | Trigger       | Target | Owner response                                                     |
   | ------------- | -----: | ------------------------------------------------------------------ |
   | Actual A$25   |  41.7% | Compare usage with elapsed days and check for unfamiliar projects. |
   | Actual A$40   |  66.7% | Review top services that day and defer optional cost increases.    |
   | Actual A$50   |  83.3% | Pause optional growth and review the remaining margin.             |
   | Actual A$60   |   100% | Start the overrun review defined in GCP-02d.5.                     |
   | Forecast A$60 |   100% | Investigate projected overrun immediately, even below A$25 actual. |

   [Google Cloud budget alerts](https://docs.cloud.google.com/billing/docs/how-to/budgets) compare actual costs to date or projected month-end costs. Alerts can be delayed and do not cap usage. These responses are manual. The mock plan tests both spend bases independently. Verify delivery after bootstrap.

5. **GCP-02d.5 — Overrun and expiry plan confirmed.** The owner approved manual intervention and resumption controls, checked trial credit and expiry, set both reminders and confirmed the shutdown fallback.

   - **Forecast at or above A$60.** Check costs by project and service that day. If the overrun looks likely, defer new deployments and pause optional ingestion and AI jobs. Check the revised forecast and residual costs.
   - **Actual A$60 or uncontrolled growth.** Begin the emergency procedure below immediately. Protect data and recovery access. Only the owner may approve resumption after reviewing the cause, remaining monthly costs and funding. A new calendar month alone does not authorise restart.
   - **Trial review.** Record the expiry privately from Billing → Overview. Check credits weekly and set reminders 14 and 7 days before expiry. Bring the review forward if credits could run out sooner. At the first review, reprice ongoing costs against A$60 and check recovery readiness.
   - **Decision deadline.** By seven days before expected expiry or credit exhaustion, obtain explicit owner approval for a paid upgrade or start a controlled shutdown. If already inside that window, review immediately. Without approval, pause workloads and export any required data to secure storage independent of the trial account. Verify a restore before trial access ends. Do not delete resources or disable billing as part of this review.

   [Google's trial terms](https://docs.cloud.google.com/free/docs/free-cloud-features) explain that without an upgrade, credit exhaustion or 90 days from signup closes the trial billing account and stops resources. Recovery during the 30-day grace period is uncertain. Record only the decision and reminder confirmation here. Hand off notification recipients to GCP-02e and delivery tests to GCP-05.

### GCP-02e — Plan billing notifications

Plan only. Do not change IAM, create channels or budgets, or start workloads. Keep addresses and message evidence private.

1. **GCP-02e.1 — Default recipients reviewed.** The owner confirmed administrator access, expected billing principals and forwarding from the administrator address to a monitored mailbox. For future reviews, follow these steps. In [Billing](https://console.cloud.google.com/billing), select the trial account and open Account management → Show info panel. Review Billing Account Administrator and Billing Account User, including groups and inherited grants where visible. [Google’s budget notification rules](https://docs.cloud.google.com/billing/docs/how-to/budgets) include both roles when role-based email is enabled. Flag unexpected access for review. Check for a recent external email addressed to the intended recipient in an inbox the owner monitors. If only sign-in is confirmed, record delivery as unknown. Ordinary mail is preliminary evidence only.
2. **GCP-02e.2 — Routing selected.** Keep role notifications forwarded to the primary mailbox. The owner chose a direct [Monitoring email channel](https://docs.cloud.google.com/billing/docs/how-to/budgets-notification-recipients) to an independent secondary mailbox. Both receive alerts concurrently. Review the [Terraform budget](../../infra/hosting/bootstrap/budget.tf) at GCP-04. Avoid granting billing access solely to receive email.

3. **GCP-02e.3 — Delivery plan approved.** The owner confirmed independent access to both inboxes and sole responsibility for responding to either alert. The owner approved the test, private evidence handling and workload hold below. Live verification remains open until GCP-05.

   1. **Inspect.** Verify the deployed account-wide monthly A$50 Google budget, credit filters, actual A$15/30/40/50 and forecast A$50 rules, role recipients and direct channel. Check each route with ordinary email first. This only establishes mailbox reachability.
   2. **Exercise.** Use a genuine budget alert. If existing reported costs permit, review a temporary additional actual-cost threshold below current spend while retaining all approved rules. Agree a cleanup deadline before changing anything. Never generate spend to force a test. [Google advises](https://docs.cloud.google.com/billing/docs/how-to/budgets) that initial notifications can take several hours.
   3. **Verify and restore.** Match the budget, period and trigger in both inboxes and check the forwarding and direct paths. Remove any temporary rule by the deadline even on failure. Verify the approved configuration again. Store receipt times, routing evidence and restoration checks privately. Record only the outcome in the backlog.
   4. **Handle gaps.** If costs are zero or no alert can be triggered, mark delivery pending. If a message is missing, inspect forwarding, spam, recipient permissions and channel linkage, then retry. Keep workloads paused until both routes pass and the approved rules are verified.

## GCP-04g Budget reconciliation

1. **GCP-04g.1 — Historical baseline.** Before reconciliation, Personal used A$30 with actual A$15/25/30/40 and forecast A$30. Its scheduled 31-day scenario exceeded that target. The [profile](../../packages/contracts/src/profiles.ts) feeds the [Terraform generator](../../infra/profiles/projection.mjs) and cost gates. The estimator shows only alerts reached by the model.
   - Run `pnpm profile:estimate personal`, `pnpm profile:plan personal` and `pnpm test:profiles` offline. The 730-hour scheduled model still includes 5,840 executions, A$31.92 with allowances and A$40.52 without. It excludes taxes and unpriced items. The first release omits jobs. Recompute shared allowances before comparing totals.
2. **GCP-04g.2 — Revised allocation.** A$50 Google plus A$10 Cloudflare gives A$60 combined. This replaces the original A$40 Google allocation. Continuous availability remains the design target. The amounts are review thresholds, not enforced spending limits.
3. **GCP-04g.3 — Planned triggers.** Retain the existing [Google budget alerts](https://docs.cloud.google.com/billing/docs/how-to/budgets) as early warnings and add the revised target.

   | Google trigger | Percentage | Owner response                                                    |
   | -------------- | ---------: | ----------------------------------------------------------------- |
   | Actual A$15    |        30% | Check spend against elapsed days and inspect unfamiliar services. |
   | Actual A$30    |        60% | Review both forecasts that day and defer optional increases.      |
   | Actual A$40    |        80% | Review the allocation immediately and pause optional growth.      |
   | Actual A$50    |       100% | Escalate the Google limit immediately.                            |
   | Forecast A$50  |       100% | Investigate projected overrun immediately.                        |

   Reconcile both providers weekly and on each alert. Compare actuals with A$25/40/50/60 and projected month-end costs with A$60. Include applicable taxes once and exclude promotional credits. Use actual Cloudflare charges for combined actuals and its full-month forecast for combined forecasts. Never add the A$10 reserve on top. Investigate Cloudflare actual or forecast spend above A$10 independently. Apply the GCP-02d.5 overrun procedure at A$60 combined actual or uncontrolled growth. Google alerts alone cannot detect a combined overrun.

4. **GCP-04g.4 — Implemented offline.** Personal omits the project filter for all current and future projects plus account-level charges. Its [credit treatment](https://docs.cloud.google.com/billing/docs/reference/budget/rest/v1/billingAccounts.budgets) subtracts only free tier, contractual discounts, sustained usage and both committed usage credit types. The [promotion credit type](https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery-tables/standard-usage) includes the free trial and is excluded. Other unlisted credits also do not lower alert spend. Reconcile differences with the invoice. No commitments are assumed. Other profiles retain project filters and all-credit treatment.
   - The mock plan checks the exact Google triggers, both notification paths, credit allowlist and unfiltered project scope. Personal hosting now rejects all billing overrides. At GCP-05 verify saved settings, project linkage, actual credit reporting and delivery. No live verification is implied.
5. **GCP-04g.5 — Bootstrap owns Personal billing.** The existing bootstrap root creates the independent email channel in the hosting project after Monitoring enablement and the account-wide budget after the Budgets API and channel. This is independent of the hosting root. No third backend is required. Initial project and state costs can accrue before alert delivery.
   - **Before creation.** Inventory existing budgets and channels for the account. Do not create one per suffix. If an equivalent resource exists, stop and review adoption or state transfer with protected backups, a single owner and plans showing no deletion or duplicate. Do not apply an old hosting state removal. Review API consumer context and channel permissions. Supply `personal_alert_email` privately. It is sensitive and persists in state and plans.
   - **Before hosting.** Complete GCP-02e.3 on the deployed bootstrap budget. Keep the real delivery evidence outside Git. In protected hosting inputs set `personal_budget_delivery.project` to the exact hosting project ID. Only confirm `role_email_received`, `channel_email_received` and `rules_restored` after both paths and the final rules are verified. The plan checks the operator declaration only. It cannot inspect inboxes or detect stale evidence. Repeat after any route, account or budget change. If an alert cannot be triggered, leave hosting blocked.
   - **Failure handling.** Do not destroy the budget or channel as a rollback. Reconcile partial bootstrap state, repair the failed path and repeat verification. Keep GCP-05 open until the operator confirms receipt. The existing separate hosting budget remains available to non-Personal profiles.

6. **GCP-04g.6 — Projection.** Completed offline. Run `pnpm profile:estimate personal scenarios` and compare the [worksheet](COSTS.md) with both provider allocations. Micro without jobs leaves A$23.53 combined with allowances exhausted before unpriced costs. Small exceeds the combined target even with allowances. Reprice before approval.
7. **GCP-04g.7 — Governance documented.** The FootballFan owner reviews both providers weekly, on every billing alert and at invoice close. Use the private record below. Live Google delivery verification remains open at GCP-05. Combined checks are manual.

### Personal spending review

1. Record the calendar month, review time, reviewer and each provider’s data cutoff. Use Google account-wide costs and FootballFan Cloudflare charges for the same month. Flag reporting delays, mismatched billing periods and missing items. If a forecast is unavailable, document an estimate from accrued spend plus remaining fixed and expected usage charges. Leave unknown costs open and defer optional increases until resolved.
2. Apply the credit treatment in GCP-04g.4. Include applicable taxes once. Use billed AUD where available. For USD estimates divide by USD per AUD and record the rate, source and date. Replace estimates with settled amounts at close and explain variances.
3. Add the two actuals and separately add the two full-month forecasts. Check each provider independently under GCP-04g.3. Apply the most urgent applicable response below. The owner records the decision, action, responsible person and next check.

| Combined trigger                     | Owner response                                                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Actual ≥ A$25                        | Check the spending trend and reconcile unexpected charges.                                                                     |
| Actual ≥ A$40                        | Review top costs that day and defer optional increases.                                                                        |
| Actual ≥ A$50                        | Pause optional growth and review remaining margin.                                                                             |
| Forecast ≥ A$60                      | Investigate immediately, even below A$25 actual. Follow GCP-02d.5 if an overrun looks likely and recalculate after mitigation. |
| Actual ≥ A$60 or uncontrolled growth | Start the [emergency procedure](#emergency-procedure) immediately. Only the owner can approve resumption.                      |

**Private record template** — keep completed records and message evidence outside Git.

| Review field                      | Record                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Period and scope                  | Month, timestamps, owner, account scope and missing data                                  |
| Google and Cloudflare, separately | Actual AUD, full-month forecast AUD, source, FX, taxes and credits                        |
| Combined                          | Actual AUD, forecast AUD, crossed thresholds and remaining margin                         |
| Notifications                     | Trigger, event and receipt times, route, private evidence reference and any delivery gaps |
| Follow-up                         | Decision, action owner, due date, revised forecast and closure evidence                   |

At GCP-05 attach separate evidence for the Google billing role and independent channel under GCP-02e.3, including restored rules. A missing receipt blocks hosting. Record Cloudflare and combined checks manually even when no email arrives.

**Offline example.** Google A$33 and Cloudflare A$8 actual total A$41. Forecasts of A$39 and A$11 total A$50. Investigate immediately and review Cloudflare separately even though Google is below its forecast threshold. These are illustrative amounts only.

## Emergency procedure

1. Freeze promotion and new traffic, record spend, preserve evidence and page the accountable operator. Revoke optional outbound authorizations. Pause scheduler jobs and cancel running work through the authorized incident path.
2. Review an isolated staging change with spend_hold true. Verify both slots reduce minimum instances to zero, scheduler stays paused and worker pool stays at zero. New requests receive an uncached 503. Batch and mail processes started with FF_SPEND_HOLD=true exit before external work. Stop independently running operator processes too. Confirm old revisions receive no traffic. This is a reversible workload stop, not project deletion.
3. Check database readiness, backups, storage, key availability, monitoring and state access. Do not disable billing, delete data or destroy keys. Residual charges continue. Review any database stop separately with recovery owners. Reconcile late billing data and track remaining cost.
4. Resume only after root cause review, budget acceptance and operator approval. Verify the private reader and rollback path before restoring traffic. Do not restart ingestion, mail or schedules automatically.

Run bash infra/hosting/check.sh and pnpm test:portability after building with disposable PostgreSQL. The rehearsal starts a held server, checks API, page, asset and login rejection and database readiness, and starts each held job without credentials. No billing account or deployed service is touched.
