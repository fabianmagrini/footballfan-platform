# PRE-01 • Sydney monthly cost reconciliation

Snapshot retrieved 27 December 2026. Select Sydney (australia-southeast1) and default on-demand USD prices on each regional table. The offline inputs live in infra/profiles/rates.json and usage.json. Recheck both files and both forecast columns before approval. Refresh the rate tests separately from workload changes. Never raise a budget to make CI pass.

- [Cloud SQL](https://cloud.google.com/sql/pricing) Enterprise PostgreSQL shared core micro and small cost US$0.0142 and US$0.0473 hourly. Production uses two HA vCPUs at US$0.11151 and 7.5 GiB at US$0.0189 hourly. SSD costs US$0.2295 per GiB-month, doubled for HA. Backup usage is modelled as one disk equivalent at US$0.108 per GiB-month. Confirm actual incremental backups and PITR storage.
- [Cloud Run](https://cloud.google.com/run/pricing) jobs use one CPU and 0.5 GiB for at least 60 seconds each. Charge US$0.0000216 per CPU-second and US$0.0000024 per GiB-second. Services use both containers, active hours replacing warm idle time first. Production includes one continuous 1 CPU, 512 MiB ranking worker. The model shares one Tier 1 spending allowance across compute to avoid duplicate discounts. CPU uses 240,000 × US$0.000018 and memory 450,000 × US$0.000002. Allow two million requests once.
- [Scheduler](https://cloud.google.com/scheduler/pricing) costs US$0.10 per definition per 31 days, prorated, with three free per billing account. Pausing avoids executions but definitions can still cost money.
- [Logging](https://cloud.google.com/stackdriver/pricing) uses standard log ingestion with 50 GiB free per project, US$0.50 per excess GiB and US$0.01 per additional GiB-month retained beyond 30 days at steady state.
- [Reserve Bank of Australia](https://www.rba.gov.au/statistics/frequency/exchange-rates.html) reference on 24 December 2026 was US$0.6519 per A$1. Divide USD by this rate. Actual AUD SKU prices and tax can differ.

The original 730-hour 30/5/15 schedule uses 13,140 executions. Personal costs A$46.60 with available allowances and A$55.84 without them. Beta costs A$196.80 / A$209.22 and production A$789.25 / A$814.13. The original OP workload ceilings still apply at their original rates. Beta exceeds the A$191.18 review ceiling under updated rates and remains blocked.

Use `pnpm profile:estimate personal`. The breakdown is gross AUD and allowances are deductions. Totals round once, so individual lines can differ by cents. Each profile is evaluated independently. Never add discounted forecasts for projects sharing a billing account. The no-allowance case is a sensitivity check, not a maximum. No trial credits or commitments are assumed.

Traffic, active hours, log volume, backup size, duration and the AUD network allowance are planning assumptions. Private access, NAT, load balancers, registry, secrets, network transfer, metrics, trace export, taxes, rights, email and AI need separate quotes before approval. No live billing or infrastructure is accessed.

## PRE-02 • Personal job budget

Run `pnpm profile:plan personal` for risk gates and sensitivity. At the same rates, moving from 13,140 to 5,840 starts saves A$14.68 monthly with allowances. Gross job compute falls from A$27.57 to A$12.26. Expected totals are A$31.92 with available allowances and A$40.52 without. The A$50 Google allocation leaves A$18.08 with allowances and A$9.48 without, before omitted costs. Holding monthly usage and storage assumptions fixed, 744 hours of database and schedules give A$32.44. Separately, 120-second executions over 730 hours give A$43.53. Do not treat these estimates as a spending cap.

The [processing decision](../adr/0024-personal-processing.md) preserves 720 potential polls per UTC day for 15 sources under the 750-attempt quota. A timely poll at minute zero followed by delivery at minute four allows up to six minutes from observation for the first 90 items, including the two-minute execution limit. The remaining ten of a 100-item burst wait for minute 19. This checks nominal capacity against the 90% within 15 minutes objective for entry to review. It cannot guarantee scheduler timing, database latency or actual approval. Polling remains permission-gated and manual review is mandatory.

Run `pnpm test:profiles`, the GCP mock suite and `pnpm test:ingestion` against disposable PostgreSQL. Verify the 90/10 split, review-only state and 100-row ranking limit. Before activation measure the 90th percentile observation-to-review time, queue age, missed starts and cost per execution. Reassess capacity if routine bursts exceed 100 items or jobs miss their windows.

## GCP-04g.6 Personal cost scenarios

Run `pnpm profile:estimate personal scenarios` offline. Web-only includes the web app, API and a separate gateway (1 vCPU, 512 MiB) with matching requests and active hours. All share compute and request allowances. Web-only omits Scheduler definitions and jobs entirely. Scheduled adds 5,840 executions in 730 hours. Scheduled includes the ranking job. Neither includes an always-on ranking worker.

Amounts are AUD. Combined totals include A$7.67 for an assumed US$5 [Workers paid subscription](https://developers.cloudflare.com/workers/platform/pricing/). Google and annual columns assume available allowances. Exhausted means Google allowances are consumed elsewhere. Annual figures multiply the rounded monthly total by twelve.

| Database | Mode      | Google | Combined | Combined exhausted | Annual combined |
| -------- | --------- | -----: | -------: | -----------------: | --------------: |
| Micro    | Web-only  |  25.08 |    32.75 |              36.47 |          393.00 |
| Micro    | Scheduled |  32.84 |    40.51 |              49.17 |          486.12 |
| Small    | Web-only  |  62.14 |    69.81 |              73.53 |          837.72 |
| Small    | Scheduled |  69.91 |    77.58 |              86.24 |          930.96 |

For 744 hours with exhausted allowances, scheduled Micro reaches A$49.72 combined. Check Google against A$50 separately from Cloudflare against A$10. Run `pnpm profile:estimate personal scenarios-free` to remove the subscription assumption. Eligibility for the gateway authentication flow remains unverified on either plan.

The A$60 target includes tax before promotional credits. These partial estimates exclude tax, state and KMS, registry and secrets, extra network traffic and NAT, Access fees, overages, extra telemetry and email. Resolve these costs and refresh prices before approving spend.

## GCP-04h.3a Sydney compute check

The [Sydney comparison](https://instances.usage.ai/gcp/sql/region/australia-southeast1) matches the stored PostgreSQL single-zone compute inputs. [Google pricing](https://cloud.google.com/sql/pricing) initially displayed Iowa. The owner selected Sydney and confirmed both rates below. Both shared-core tiers lack the Cloud SQL SLA.

| Tier        | USD/hour | USD for 730 hours | USD for 744 hours |
| ----------- | -------: | ----------------: | ----------------: |
| db-f1-micro |   0.0142 |           10.3660 |           10.5648 |
| db-g1-small |   0.0473 |           34.5290 |           35.1912 |

Multiply the hourly rate by running hours. These components are already included in the Personal estimates. Storage and recovery are reviewed separately at GCP-04h.3b. Capacity qualification remains open under GCP-04f.4.

## GCP-04h.3b Sydney storage and recovery

1. **Owner confirmed both Sydney rates match the snapshot.** In [PostgreSQL pricing](https://cloud.google.com/sql/pricing), select Sydney in the Storage table. Compare single-zone SSD storage capacity and Backups (used). The snapshot assumes US$0.2295 and US$0.108 per GiB-month respectively. Divide by 730 to compare hourly displays (about US$0.000314384 and US$0.000147945 per GiB-hour). Keep the original unit and precision when recording prices.
2. **Volume assumptions confirmed by owner.** The Personal profile allocates 10 GiB and the estimator assumes 10 GiB of used backups, giving US$2.295 plus US$1.08 per 730 hours, already included. [Terraform](../../infra/hosting/gcp/main.tf) uses a retention count of 14 for Personal. [Incremental backups](https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/backups) depend on changes. Each extra 10 GiB of average backup usage adds US$1.08 at the snapshot rate. Verify [Cloud Storage transaction logs](https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/restore) before assuming zero additional log charges for seven days of point-in-time recovery.

   | Average used backup storage | Backup USD/month | Micro compute + SSD + backups USD/month |
   | --------------------------- | ---------------: | --------------------------------------: |
   | 10 GiB baseline             |             1.08 |                                  13.741 |
   | 20 GiB sensitivity          |             2.16 |                                  14.821 |

   Compare one row at a time for 730 hours before tax. These are planning scenarios without a separate recovery log fee. Neither limits usage. Confirm standard backup pricing applies before deployment. Exclude temporary restore instances from these recurring totals.

3. **Restore review.** Model one [isolated restore target](https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/restore) in Sydney matching the source tier with 10 GiB SSD. The source stays in the recurring estimate. Incremental AUD equals target hours × (hourly USD compute + 10 × 0.2295 / 730) / 0.6519. Assume equal compute and disk lifetimes. Round only final totals.

   | Temporary target | 4 hours | 8 hours | 24 hours | Four 4-hour drills per year |
   | ---------------- | ------: | ------: | -------: | --------------------------: |
   | Micro            |  A$0.11 |  A$0.21 |   A$0.64 |                      A$0.43 |
   | Small            |  A$0.31 |  A$0.62 |   A$1.86 |                      A$1.24 |

   Owner approved A$1 per Micro drill or A$2 per Small drill within the Google allocation. Replace the contingency with actual costs when reconciling. Add the [pre-launch and change-triggered drills](RELEASE.md) separately when they require extra runs. Charge each drill to its actual month. Allow for retained backups, transfer, validation workloads, lingering disk and tax separately. The four-hour recovery objective covers verified service. Longer target lifetimes model delayed cleanup and do not relax that objective.

## GCP-04h.3c Personal runtime

1. **Owner confirmed all three Sydney rates.** Open [Cloud Run pricing](https://cloud.google.com/run/pricing). Select Sydney (australia-southeast1) in the request-based services table and use default on-demand USD. Compare active CPU at US$0.0000336 per vCPU-second, active memory at US$0.0000035 per GiB-second and US$0.40 per million requests against the stored inputs. Ignore committed discounts. Personal has zero minimum instances.
2. **Usage baseline approved by owner.** [Terraform](../../infra/hosting/gcp/main.tf) places web and API in one service with 1 vCPU and 512 MiB each. The proposed gateway adds a separate service with 1 vCPU and 512 MiB. At five billable hours per service and 20,000 browser requests passing through both, check 54,000 vCPU-seconds, 27,000 GiB-seconds and 40,000 service requests. The two application containers share one incoming request. The gateway receives another. Count requests reaching Cloud Run, including assets, API calls and retries where applicable. Requests served entirely at the edge contribute zero.

   | Monthly scenario  | Requests through both services | Billable hours per service | Gross USD | Gross AUD |
   | ----------------- | -----------------------------: | -------------------------: | --------: | --------: |
   | Existing baseline |                         20,000 |                          5 |    1.9249 |      2.95 |
   | Double usage      |                         40,000 |                         10 |    3.8498 |      5.91 |

   Calculate CPU, memory and request costs before allowances and tax using US$0.6519 per AUD. The baseline is US$1.8144 CPU + US$0.0945 memory + US$0.0160 requests. These amounts are components of the Personal scenarios. The doubled case is a worksheet sensitivity only.

   [Billable time](https://cloud.google.com/run/pricing) includes startup, request processing and graceful shutdown. Sum instance time per service. Overlapping requests on one instance share time. Separate instances accrue time independently. The gateway may wait for a cold application. Equal hours are a simplifying assumption. After authorised deployment compare request counts and `container/billable_instance_time` per service with the forecast and check any startup CPU boost separately.

3. **Background work.** [Terraform](../../infra/hosting/gcp/work.tf) omits jobs and schedules when `job_slot` is null. This gives zero launch charges for these components. Future Personal schedules assume one successful execution per trigger over 730 hours.

   | Task     | Minutes past each hour | Executions |
   | -------- | ---------------------- | ---------: |
   | Poll     | 00, 30                 |      1,460 |
   | Delivery | 04, 19, 34, 49         |      2,920 |
   | Ranking  | 10, 40                 |      1,460 |

   Each execution uses one task with 1 vCPU, 512 MiB, a 120-second timeout and zero Cloud Run task retries. [Cloud Run Jobs](https://cloud.google.com/run/pricing) bills at least 60 seconds per started instance. The owner confirmed Sydney Jobs rates of US$0.0000216 per vCPU-second and US$0.0000024 per GiB-second. For 5,840 starts multiply 350,400 or 700,800 seconds by the CPU rate plus half the memory rate. These scenarios exclude extra starts and are not spending caps.

   [Cloud Scheduler](https://cloud.google.com/scheduler/pricing) charges by defined job, including paused definitions. Three definitions cost US$0.30 for 31 days before allowances, prorated by day. Check availability of the three monthly free jobs across the billing account at GCP-04h.3c.4.

   **GCP-04h.3c.3c — Gross monthly background costs.** Each billable second costs US$0.0000228 for 1 vCPU and 0.5 GiB. For the 730-hour planning month the estimator approximates daily Scheduler billing with US$0.30 × 730 / 744. Reconcile invoices using actual days. Divide the unrounded USD subtotal by 0.6519 for AUD. Exclude tax, shared allowances and other workloads.

   | Scenario              | Starts | Compute USD | Scheduler USD | Total AUD |
   | --------------------- | -----: | ----------: | ------------: | --------: |
   | Launch, jobs omitted  |      0 |           0 |             0 |      0.00 |
   | 60 seconds per start  |  5,840 |     7.98912 |       0.29435 |     12.71 |
   | 120 seconds per start |  5,840 |    15.97824 |       0.29435 |     24.96 |

   Compare one scenario at a time. The scheduled forecast already includes these charges. Use measured billable durations and actual start counts to revisit the estimate before enabling routine processing.

4. **Allowances.** [Cloud Run](https://cloud.google.com/run/pricing) aggregates monthly usage across projects on a billing account and discounts at Tier 1 prices. For planning, share one US$4.32 CPU pool and one US$0.90 memory pool across services and jobs. This conservative model avoids counting both modes twice. Apply each discount only to its resource, with two million requests and three Scheduler definitions allowed separately. Actual availability remains unverified.

   | Monthly AUD                             | Runtime available | Runtime exhausted | With database, available | With database, exhausted |
   | --------------------------------------- | ----------------: | ----------------: | -----------------------: | -----------------------: |
   | Launch                                  |              0.00 |              2.95 |                    21.08 |                    24.03 |
   | Scheduled, 60 seconds                   |              7.77 |             15.66 |                    28.84 |                    36.74 |
   | Scheduled, 120 seconds and double usage |             22.36 |             30.87 |                    45.09 |                    53.60 |

   Runtime includes both services, jobs and Scheduler. Use 10 GiB backups for the first two rows and 20 GiB for the last. For the 60-second case only CPU exceeds the modelled allowances, leaving US$9.38304 − US$4.32 before conversion. Round after summing. To reproduce these partial totals set networkAUD, flowLogsAUD and logGiB to zero in a temporary estimator input. Exclude recovery drills, other infrastructure, Cloudflare and tax. Retain full inputs for the final forecast.

## GCP-04h.3d Personal networking

1. **Path inventory.** The proposed Cloudflare Worker calls an IAM-protected gateway. The gateway would use Direct VPC egress and Private Google Access to reach the internal application. Gateway implementation and connectivity tests remain pending. The [application](../../infra/hosting/gcp/main.tf) and [future jobs](../../infra/hosting/gcp/work.tf) route all outbound traffic through the VPC. The [private SQL configuration](../../infra/hosting/gcp/private.tf) enables Private Google Access and flow logs on the subnet and private services access for SQL. SQL public IPv4 is disabled. The private database path requires no public NAT. [Direct VPC egress](https://docs.cloud.google.com/run/docs/configuring/vpc-direct-vpc) avoids a separate Serverless VPC Access connector. No Cloud NAT resource is defined in this hosting root.
2. **Three costing options approved for analysis only.** Retain ALL_TRAFFIC as the baseline. Model no NAT only if every required launch dependency is privately reachable. Include a [Cloud NAT](https://docs.cloud.google.com/run/docs/configuring/networking-best-practices) case for public internet access. Compare a Personal application-only PRIVATE_RANGES_ONLY alternative separately if useful. This bypasses VPC controls for public destinations and needs security review. Keep the gateway route unchanged.
3. **Dependencies.** Use the [outbound inventory](GCP-BOOTSTRAP.md#gcp-04h3d3-outbound-dependencies). Price no NAT conditionally with private invitation delivery and private telemetry destinations. Include public access where the mail command or external collector actually runs. Verify actual library endpoints, DNS, [Private Google Access](https://docs.cloud.google.com/vpc/docs/private-google-access) coverage and any mail or telemetry dependencies. Keep future external feeds separate.
4. **Fixed and variable charges.** Check Sydney NAT usage, address hours and processed bytes. Identify any existing shared route before assigning incremental costs.
5. **Traffic and fallback.** Estimate response bytes to Cloudflare, internal transfers and flow log volume. Count logging once with operations. Price Tunnel as a separate fallback including connector uptime, disk and outbound connectivity.
6. **Reconciliation.** Use the reconciled network scenarios below. Compare launch and future operation under both allowance cases. Flag unresolved connectivity before recommending a route.

### GCP-04h.3d.4 Public NAT

[Google Public NAT pricing](https://cloud.google.com/nat/pricing) lists US$0.005 per in-use external IPv4 address-hour (static or ephemeral), US$0.0014 per assigned VM-hour for up to 32 assigned VMs and US$0.044 per gateway-hour above 32. Processing costs US$0.045 per GiB counting both directions. Internet transfer is additional. Cloud Run assignment counts and durations cannot be inferred from five active service hours.

| One address in use throughout |  USD | AUD at US$0.6519 per A$1 |
| ----------------------------- | ---: | -----------------------: |
| 730 hours                     | 3.65 |                     5.60 |
| 744 hours                     | 3.72 |                     5.71 |

This approved one-address assumption covers only the address component of the Public NAT alternative. Actual address count and lifetime depend on allocation and capacity. Do not charge this line to a no-NAT path. Exclude tax and avoid duplicating the address charge under VPC pricing.

#### GCP-04h.3d.4c Assignment and traffic scenarios

These are sensitivity tests using continuous VM-equivalent assignments for pricing. Actual Cloud Run assignment counts and lifetimes are unknown. For these cases add US$0.005 per address-hour, US$0.0014 per assignment-hour and US$0.045 per GiB processed in both directions combined. Divide by 0.6519 and round once. Each total includes the one address above.

| Continuous assignments | Assignment-hours (730 h) | Assignment-hours (744 h) | GiB | 730 h total | 744 h total |
| ---------------------- | -----------------------: | -----------------------: | --: | ----------: | ----------: |
| 1                      |                      730 |                      744 |   1 |      A$7.24 |      A$7.37 |
| 2                      |                     1460 |                     1488 |   5 |      A$9.08 |      A$9.25 |
| 4                      |                     2920 |                     2976 |  10 |     A$12.56 |     A$12.79 |

For example, two assignments over 730 hours and 5 GiB cost US$3.65 + US$2.044 + US$0.225 = US$5.919. Exclude private SQL and traffic that bypasses NAT. Internet transfer, logging and tax remain separate. Owner approved the middle row at 730 hours for planning and the last at 744 hours for stress testing. No row is a billing ceiling.

#### GCP-04h.3d.4d Outbound route comparison

Compare the same 730-hour Micro launch workload with schedules omitted and allowances exhausted. Add the NAT component once to database and runtime. The A$50 Google allocation must also cover transfer, logging, other infrastructure and applicable taxes. These partial figures exclude the existing A$2 network placeholder pending reconciliation.

| Application route                  | NAT component | Partial AUD/month | Remaining Google allocation |
| ---------------------------------- | ------------: | ----------------: | --------------------------: |
| A. ALL_TRAFFIC without NAT         |          0.00 |             24.03 |                       15.97 |
| B. ALL_TRAFFIC with Public NAT     |          9.08 |             33.11 |                        6.89 |
| C. PRIVATE_RANGES_ONLY without NAT |          0.00 |             24.03 |                       15.97 |

Owner selected A for planning if the [launch dependencies](GCP-BOOTSTRAP.md#gcp-04h3d3-outbound-dependencies) work privately. Evaluate B for required public destinations under VPC controls. C offers no NAT savings over A and routes public application traffic outside the VPC. A separate security review is required before changing routing. Keep internal application ingress, gateway routing and private SQL unchanged throughout.

### GCP-04h.3d.5 Transfer and fallback

1. **Paths.** Price the Cloud Run gateway response to Cloudflare once. Browser delivery from Cloudflare is separate. Keep app-to-gateway responses, private SQL and NAT processing distinct. [Cloud Run pricing](https://cloud.google.com/run/pricing) describes free same-region service transfers and separate VPC rates. Check the actual VPC paths before assigning zero to all internal traffic.
2. **Owner confirmed Sydney to Australia pricing.** In [VPC internet transfer pricing](https://cloud.google.com/vpc/network-pricing), select Sydney as source under Premium Tier. Check the Australian destination row for the first 1,024 GiB against US$0.19/GiB. Do not subtract the North America allowance. The Cloudflare destination and any applicable discount remain unverified.
3. **Owner-approved transfer scenarios.** Multiply origin requests by average transferred response KiB and divide by 1,048,576 for GiB. Count each response from Google to Cloudflare once, excluding edge cache hits. Use on-wire response sizes across HTML, assets and API calls. Volumes are planning assumptions pending measurement.

   | Case             | Origin requests | Mean KiB | Internet GiB | Internet AUD | Assumed billable inter-zone GiB | Transfer AUD |
   | ---------------- | --------------: | -------: | -----------: | -----------: | ------------------------------: | -----------: |
   | Baseline         |          20,000 |      100 |         1.91 |         0.56 |                               1 |         0.57 |
   | Double requests  |          40,000 |      100 |         3.81 |         1.11 |                               2 |         1.14 |
   | Larger responses |          40,000 |      250 |         9.54 |         2.78 |                               5 |         2.86 |

   [VPC pricing](https://cloud.google.com/vpc/network-pricing) applies VM rates to traffic sent to Cloud SQL. Allow US$0.01 per chargeable inter-zone GiB as a sensitivity. [Cloud SQL pricing](https://cloud.google.com/sql/pricing) lists free ingress and same-continent return traffic to Google products such as Cloud Run. Do not infer database volume from response bytes. Confirm placement and billed SKUs after deployment.

   Divide unrounded USD totals by 0.6519. Exclude tax, NAT, logs and Tunnel. Owner approved A$3 for transfer. Replaced the A$2 placeholder at GCP-04h.3d.6.

4. **Flow logs.** Review subnet sampling, aggregation and metadata. Price generation separately from ingestion and retention. Reconcile with the operations worksheet once.
5. **Tunnel.** Compare connector compute hours, persistent disk, IP, egress and logs. Remove any gateway costs it replaces. Carry separate totals into GCP-04h.3d.6 before replacing the A$2 estimate.

#### GCP-04h.3d.5d VPC Flow Logs

The [private subnet](../../infra/hosting/gcp/private.tf) specifies five-second aggregation, 50% [secondary sampling](https://docs.cloud.google.com/vpc/docs/flow-logs) and optional metadata excluded. Estimate log volume independently of application requests and network payload bytes.

[Network telemetry generation](https://cloud.google.com/vpc/network-pricing) costs US$0.25/GiB at the first tier regardless of destination. [Cloud Logging vended network log storage](https://cloud.google.com/products/observability/pricing) adds US$0.25/GiB ingested per stored copy, including up to 30 days. The standard 50 GiB allowance does not apply. The Personal [default bucket](../../infra/hosting/gcp/profile.tf) specifies 14 days, so no extended retention charge is modelled.

| Illustrative monthly log GiB | Generation USD | Storage USD | Combined AUD |
| ---------------------------- | -------------: | ----------: | -----------: |
| 0.1                          |          0.025 |       0.025 |         0.08 |
| 1                            |           0.25 |        0.25 |         0.77 |
| 5                            |           1.25 |        1.25 |         3.83 |

Assume equal generated and ingested volumes, one stored copy and US$0.6519/AUD before tax. The owner-approved A$1 monthly allowance covers about 1.30 GiB. Account for extra copies, exports and other network logs separately. Keep this line outside standard application log usage and count it once across GCP-04h.3d.6 and GCP-04h.3e.

#### GCP-04h.3d.5e Tunnel fallback

Use one Sydney Linux [e2-micro](https://instances.usage.ai/gcp/compute/region/australia-southeast1) at an indicative US$0.0119/hour plus [ephemeral IPv4](https://cloud.google.com/vpc/network-pricing) at US$0.005/hour while running. Assume the VM reaches Cloudflare directly and has no inbound grants. No Public NAT charge for that path. Retain Access and replace the Worker and Cloud Run gateway with the connector and loopback proxy.

Google’s [Sydney zonal standard persistent disk pricing](https://cloud.google.com/compute/disks-image-pricing) lists US$0.054/GiB-month or US$0.000073973/GiB-hour. Model a 10 GiB disk provisioned throughout, including stopped time. Multiply disk hours by 10 and the hourly rate. Add VM and IPv4 for running hours only. Round after summing.

| Connector hours | Disk AUD | Connector incl. disk AUD | Google subtotal AUD | Remaining A$50 |
| --------------- | -------: | -----------------------: | ------------------: | -------------: |
| 120 of 730      |     0.83 |                     3.94 |               30.98 |          19.02 |
| 730 of 730      |     0.83 |                    19.75 |               46.80 |           3.20 |
| 744 of 744      |     0.84 |                    20.13 |               47.48 |           2.52 |

With allowances exhausted, retain Micro compute for the whole month, US$3.375 SQL storage and backups, US$1.2806 for web and API including one request hop, A$3 transfer and A$1 Flow Logs. Hold workload constant to isolate connector hours. Convert USD at 0.6519 USD/AUD. The comparable 730-hour gateway subtotal is A$28.03. Exclude taxes, other operations costs and extra connector traffic or logs pending review.

Confirm boot image compatibility and disk capacity before adoption. The 120-hour case provides at most 16.4% scheduled access over 730 hours. Continuous operation leaves little room before tax. No automatic wake-up or redundancy is assumed.

### GCP-04h.3d.6 Reconciled network costs

Run `pnpm profile:estimate personal scenarios-free` and read `launchNetwork`. Use `scenarios` for the paid Worker comparison. Each row stands alone. The owner retained only the limited Tunnel fallback. Personal now includes A$3 transfer and A$1 vended Flow Logs once, replacing A$2. These are planning allowances. Separately, 1 GiB of ordinary application logs adds A$0.77 with allowances exhausted, explaining the increase over the earlier A$28.03 and A$30.98 subtotals.

| Micro route                           | Google available | Google exhausted | 744 hours exhausted |
| ------------------------------------- | ---------------: | ---------------: | ------------------: |
| Gateway without NAT                   |            25.08 |            28.80 |               29.10 |
| Gateway with NAT                      |            34.16 |            37.88 |               38.35 |
| Gateway with NAT stress inputs        |            37.64 |            41.36 |               41.89 |
| Tunnel for 120 hours                  |            29.02 |            31.75 |               32.07 |
| Gateway with future schedules, no NAT |            32.84 |            41.50 |               42.05 |

All figures are AUD before tax and outstanding operations costs. The scheduled row is in `cases`. The original scheduled forecast excludes the gateway and shows A$40.52 exhausted. Both scheduled estimates trigger a Google budget review. Leave jobs omitted. Never add route totals or charge the Tunnel for the Worker. Keep the remaining A$11.20 launch margin provisional until GCP-04h.3e and GCP-04h.4 cover operations, FX and taxes.

### GCP-04h.3e.1 Terraform state

[Google Cloud Storage pricing](https://cloud.google.com/storage/pricing) lists Sydney regional Standard storage at US$0.023 per GiB-month. For flat namespace buckets add US$0.005 per 1,000 Class A operations and US$0.0004 per 1,000 Class B operations. Use aggregate billable counts across bootstrap and hosting in the state project. Assume no free credits. Divide the USD sum by 0.6519 and round once.

| Illustrative monthly workload | Average stored GiB | Class A | Class B |   USD |  AUD |
| ----------------------------- | -----------------: | ------: | ------: | ----: | ---: |
| Baseline                      |                  1 |   1,000 |  10,000 | 0.032 | 0.05 |
| Stress                        |                 10 |  10,000 | 100,000 | 0.320 | 0.49 |

Include live, noncurrent and soft-deleted objects and lock activity. These are unmeasured planning scenarios. Count API operations such as writes and lists (A) and reads (B) independently of Terraform run counts. The owner-approved A$0.50 monthly allowance covers both buckets together before tax. Review key usage, transfer and audit logging separately. No estimator change until GCP-04h.3e.7.

### GCP-04h.3e.2 State encryption

[Bootstrap](../../infra/hosting/bootstrap/keys.tf) defines two Terraform-managed keys in a Sydney key ring. Assume symmetric software protection and verify the effective settings before deployment. [Cloud KMS pricing](https://cloud.google.com/kms/pricing) gives US$0.000082192 per billable version-hour plus US$0.03 per 10,000 cryptographic operations, prorated. Autokey credits do not apply. Enabled, disabled and destruction-pending versions are billable. Rotation itself is free.

[Rotation](https://docs.cloud.google.com/kms/docs/key-rotation) adds one version per key every 90 days without rewriting existing objects. Assume both keys start together and all old versions remain. The table shows full months at each version count, not the average during the rotation month. Count actual version-hours across keys and operations separately from storage API requests.

| Completed rotations per key | Versions total | Monthly cryptographic operations | AUD 730 h | AUD 744 h |
| --------------------------- | -------------: | -------------------------------: | --------: | --------: |
| 0                           |              2 |                           10,000 |      0.23 |      0.23 |
| 1                           |              4 |                           10,000 |      0.41 |      0.42 |
| 4                           |             10 |                           10,000 |      0.97 |      0.98 |
| 4                           |             10 |                          100,000 |      1.38 |      1.40 |
| 8                           |             18 |                           10,000 |      1.70 |      1.73 |

[Offline calculator](../../infra/profiles/state-kms.mjs) and [tests](../../infra/profiles/state-kms.test.mjs) use the worksheet FX of US$0.6519/AUD before tax for these scenarios. Operations are illustrative. Owner-approved A$1.50 monthly for year one covers the modelled stress case. Reforecast at each rotation, before year two and on higher usage. Keep this separate from A$0.50 for bucket storage and operations. Integrate approved allowances at GCP-04h.3e.7.

### GCP-04h.3e.3 Artifact Registry

[Google pricing](https://cloud.google.com/artifact-registry/pricing) provides 0.5 GiB-month across the billing account and charges about US$0.10 per additional GiB-month. Model total average billed storage including retained versions. Do not multiply the credit by image count. Incoming transfers to Google and Sydney repository pulls by Sydney Cloud Run have no Google transfer charge. Check source-provider charges and outbound downloads to external verification clients separately.

| Monthly stored GiB | AUD with full credit | AUD exhausted |
| ------------------ | -------------------: | ------------: |
| 2                  |                 0.23 |          0.31 |
| 5                  |                 0.69 |          0.77 |
| 10                 |                 1.46 |          1.53 |

These are illustrative volumes at US$0.6519/AUD before tax. Owner-approved A$2 monthly storage allowance covers 10 GiB even without credit. Include any future gateway image when measuring actual storage. The [offline calculator](../../infra/profiles/registry-cost.mjs) accepts aggregate GiB-months, remaining credit and billable scan count. Run [regression tests](../../infra/profiles/registry-cost.test.mjs) through `pnpm test:profiles`.

[Artifact Analysis](https://cloud.google.com/artifact-analysis/pricing) standard automatic scanning is US$0.26 per newly scanned digest. Twelve billable scans add US$3.12 (A$4.79) in a month. This is separate from existing GitHub Actions Trivy scans. No paid Google scans assumed. Verify effective API and repository settings before uploads. Carry approved amounts into GCP-04h.3e.7.

### GCP-04h.3e.4 Secret Manager

[Secret Manager pricing](https://cloud.google.com/secret-manager/pricing) charges approximately US$0.06 per active version-month per location, US$0.03 per 10,000 version accesses and US$0.05 per rotation notification. Monthly billing-account credits cover six version-months, 10,000 accesses and three notifications. Enabled and disabled versions both count. Sum fractional lifetimes across locations before applying credits. Automatic replication bills as one location but does not establish Sydney residency.

| Illustrative case               | Version-months | Accesses | Notifications | AUD available | AUD exhausted |
| ------------------------------- | -------------: | -------: | ------------: | ------------: | ------------: |
| Seven launch secrets            |              7 |   10,000 |             0 |          0.09 |          0.69 |
| Two retained versions each      |             14 |   10,000 |             0 |          0.74 |          1.33 |
| Higher usage with notifications |             14 |   50,000 |             7 |          1.23 |          2.06 |
| Three versions each             |             21 |   50,000 |             0 |          1.56 |          2.16 |

The [calculator](../../infra/profiles/secret-cost.mjs) accepts aggregate quantities. [Tests](../../infra/profiles/secret-cost.test.mjs) convert at US$0.6519/AUD before tax. Owner-approved A$2.50 monthly for one Sydney location covers each row independently. Additional operator, migration, gateway or Tunnel credentials, future jobs, extra replicas and notification delivery infrastructure require separate review. Access counts are scenarios, not browser request counts. Reconcile actual usage before activation and integrate the approved allowance at GCP-04h.3e.7.

### GCP-04h.3e.5 Application metrics

[Google Observability pricing](https://cloud.google.com/products/observability/pricing) distinguishes non-chargeable platform metrics, sample-priced Prometheus ingestion and byte-priced custom metrics. Confirm the actual destination and metric type. Count each stream once. Most OTLP metrics use sample pricing. Fixed-bucket distributions count two samples per point plus one per nonempty bucket.

| Illustrative monthly ingestion | USD rate         | AUD available | AUD exhausted |
| ------------------------------ | ---------------- | ------------: | ------------: |
| 1 million samples              | 0.06 per million |          0.09 |          0.09 |
| 5 million samples              | 0.06 per million |          0.46 |          0.46 |
| 10 million samples             | 0.06 per million |          0.92 |          0.92 |
| 10 MiB byte-priced alternative | 0.258 per MiB    |          0.00 |          3.96 |

The byte alternative illustrates a different meter. No conversion from samples is assumed. Its 150 MiB monthly credit is shared by billing account. Use [metricsUSD](../../infra/profiles/metrics-cost.mjs) for first-tier scenarios and [boundary tests](../../infra/profiles/metrics-cost.test.mjs) via `pnpm test:profiles`. Convert at US$0.6519/AUD before tax.

For scale, five billable hours each for web and API at 15 seconds gives 2,400 export intervals combined if both export continuously during that time. An illustrative 200 HTTP histogram points per interval with eight nonempty buckets each would yield 4.8 million samples. This is a sensitivity calculation. Active time, export cadence and label counts require measurement. Add snapshot gauges, gateway and job series when present. Owner-approved A$1 per month covers ten million samples at this FX. Exclude collector runtime, reads, checks, alerts, logs and traces until separately reconciled.

### GCP-04h.3e.5c Trace ingestion

[Cloud Trace pricing](https://cloud.google.com/products/observability/pricing) charges US$0.20 per million chargeable spans above 2.5 million free per billing account monthly. Exclude automatic Cloud Run spans. Count application spans across the whole path once per origin request. A single reader path may include SSR, reader.fetch, API and postgres.reader. Real requests can produce fewer or more. Include additional custom gateway and job spans if introduced.

| Origin requests | Mean custom spans | Sampling | Expected spans | AUD available | AUD exhausted |
| --------------- | ----------------: | -------: | -------------: | ------------: | ------------: |
| 20,000          |                 4 |     100% |         80,000 |          0.00 |          0.02 |
| 40,000          |                10 |     100% |        400,000 |          0.00 |          0.12 |
| 40,000          |                10 |      10% |         40,000 |          0.00 |          0.01 |

[Calculator](../../infra/profiles/trace-cost.mjs) and [tests](../../infra/profiles/trace-cost.test.mjs) model expected sampled volume, then deduct remaining credit once. Convert at US$0.6519/AUD before tax. These are illustrative inputs. The owner-approved A$0.20 covers about 651,900 chargeable spans with no credit. Revisit after measuring actual volumes or adding services. Collector compute, transfer and log charges are separate. Integrate approved amounts at GCP-04h.3e.7.

### GCP-04h.3e.5d Dashboard reads

[Google Monitoring pricing](https://cloud.google.com/products/observability/pricing) exempts Google Cloud console reads except Cloud Shell. Local Prometheus queries do not call Google. External Monitoring API calls capable of returning time series count at least one unit per call, otherwise the number of series returned. Deduct the remaining share of one million monthly units per billing account once. Price the balance at US$0.50 per million. Exclude writes and calls incapable of returning series.

| Illustrative monthly access        | Read units | AUD available | AUD exhausted |
| ---------------------------------- | ---------: | ------------: | ------------: |
| Google Cloud console only          |          0 |          0.00 |          0.00 |
| External dashboards open 30 hours  |    288,000 |          0.00 |          0.22 |
| External dashboards open 730 hours |  7,008,000 |          4.61 |          5.38 |

Assume one viewer with both dashboards, 16 external calls every 30 seconds and five series per call at US$0.6519/AUD before tax. These are illustrative mappings. Check actual client batching, viewers, refreshes and result sizes before relying on them. The [calculator](../../infra/profiles/monitoring-reads.mjs) and [tests](../../infra/profiles/monitoring-reads.test.mjs) use the per-call minimum before credits. Owner-approved A$0.25 covers occasional external reads under the 30-hour scenario. Exclude ingestion, alert queries, checks, notifications and dashboard hosting. Do not add an always-on dashboard to the launch baseline.

### GCP-04h.3e.5d.3 Alert policy pricing

[Google pricing](https://cloud.google.com/products/observability/pricing) announces charges no sooner than 1 September 2027. Model A$0 direct Google policy fees until applicable. Recheck before launch and on pricing notices. Google lists US$0.35 per metric reference per month plus US$0.50 per million returned points. Count every PromQL mention, including repeated names, and sum points across subqueries. Exclude exempt Billing, Quota and Uptime metrics. Check executions, collection, notification delivery and third-party services have separate cost reviews.

A direct hosted translation of the [eight local rules](../../infra/observability/rules.yml) would have 12 metric references. SafetyReport, DeliveryLate, ModelFailure, UnexpectedSpend and ReaderLatency have one each. DeadLetter and ServerErrors have two each. OperationsUnavailable has three. The fixed portion alone is US$4.20 or A$6.44. Verify names, supported expressions and actual returned series after translation.

| Hosted interval | Illustrative points per 730 hours | Announced monthly AUD | Running subtotal AUD |
| --------------- | --------------------------------: | --------------------: | -------------------: |
| 30 seconds      |                         1,401,600 |                  7.52 |                44.27 |
| 60 seconds      |                           700,800 |                  6.98 |                43.73 |

Assume 16 returned points in total per evaluation across all subqueries, US$0.6519/AUD before tax and A$36.75 prior subtotal. These are sensitivities, not measured volumes. Use the [offline calculator](../../infra/profiles/alert-cost.mjs) and [regression tests](../../infra/profiles/alert-cost.test.mjs). Keep future charges separate from today's forecast. Do not apply these fees to local Prometheus.

### GCP-04h.3e.5d.4 Uptime checks

[Google pricing](https://cloud.google.com/products/observability/pricing) includes one million monthly uptime executions per project. Each regional execution counts separately. Additional executions cost US$0.30 per thousand. The [public check configuration](https://docs.cloud.google.com/monitoring/api/ref_v3/rest/v3/projects.uptimeCheckConfigs) requires at least three checker locations when specifying regions. Leaving regions unspecified selects all. Model one check at exactly three locations.

| Interval | Executions in 730 h | AUD full credit | AUD exhausted | AUD exhausted 744 h |
| -------- | ------------------: | --------------: | ------------: | ------------------: |
| 1 min    |             131,400 |               0 |         60.47 |               61.63 |
| 5 min    |              26,280 |               0 |         12.09 |               12.33 |
| 10 min   |              13,140 |               0 |          6.05 |                6.16 |
| 15 min   |               8,760 |               0 |          4.03 |                4.11 |

The [calculator](../../infra/profiles/uptime-cost.mjs) and [tests](../../infra/profiles/uptime-cost.test.mjs) aggregate schedules before applying remaining project credits at US$0.6519/AUD before tax. Exclude target execution, logs, transfer, private check infrastructure and synthetic journeys. An uptime metric policy exemption does not waive execution fees. Even the 15-minute case raises the A$36.75 subtotal to A$40.78 without credits. Owner approved zero scheduled Google public checks. Authenticated coverage remains open at GCP-04h.3e.5e.

### GCP-04h.3e.5d.5 Notification channels

Owner approved A$0 incremental delivery fees for existing email and Google Cloud mobile notifications. [Published Google pricing](https://cloud.google.com/products/observability/pricing) lists no separate charge for these channels. Confirm terms before activation. Exclude any new mailbox, third-party pager, SMS, Pub/Sub or relay costs. Reprice if independent escalation requires a paid service.

The dashboard and alerting subtotal is A$0.25 per month for external reads, with A$0 current policy fees, zero scheduled public checks and A$0 channel fees. The running Google estimate remains A$36.75 before collector costs, authenticated checks, audit logs and taxes. Track announced policy pricing separately. The [delivery plan](OBSERVABILITY.md#gcp-04h3e5d5-personal-notification-plan) still requires hosted verification.

### GCP-04h.3e.5e.2 Collector compute

Compare incremental Sydney compute against the A$36.75 planning subtotal with exhausted allowances and US$0.6519/AUD. [Cloud Run pricing](https://cloud.google.com/run/pricing) lists instance-based CPU and memory at US$0.0000216/vCPU-second and US$0.0000024/GiB-second in Sydney. The [calculator](../../infra/profiles/collector-cost.mjs) reuses matching job prices in this snapshot. Recheck both rate cards at refresh.

| Candidate           | Illustrative monthly input       | Extra AUD | Subtotal AUD |
| ------------------- | -------------------------------- | --------: | -----------: |
| Direct export       | One additional application hour  |      0.39 |        37.14 |
| Direct export       | Two additional application hours |      0.78 |        37.53 |
| Collector sidecar   | 10 total instance-hours          |      1.83 |        38.58 |
| Collector sidecar   | 15 total instance-hours          |      3.71 |        40.46 |
| Dedicated collector | 730 continuous hours             |     91.91 |       128.66 |

Direct export models extra request-billed time across the two application containers. Its cost and reliability are unmeasured. For the sidecar, replace five request-billed application hours with the entire three-container service lifetime at 3 vCPU and 1.5 GiB. Sum billed hours across replicas, including idle time and billing minimums. The dedicated case adds one instance at 1 vCPU and 512 MiB. Leave the gateway unchanged. No route includes additional network, operational snapshots, synthetic journeys, audit or tax charges. These comparisons do not approve a collector or change the estimator baseline.

Run `pnpm test:profiles` for [regression cases](../../infra/profiles/collector-cost.test.mjs) including the 13 to 14 instance-hour crossing of the historical A$3.25 margin.

## Combined operating forecast

The table uses [repository rates](../../infra/profiles/rates.json), the [cloud estimator](../../infra/profiles/cost.mjs) and [identity assumptions](AUTH-REVIEW.md). Local uses fixtures and has no hosted line. For each hosted profile combine discounted monthly cloud cost and Better Auth overhead (zero incremental licence baseline, add operator hours, storage and recovery separately) using the snapshot FX rate. Annualise the unrounded combination over 12 identical months. The no-allowance column covers cloud alone. The estimates are scenarios, not quotes or spending authorization.

<!-- inventory -->

| Profile    | Seats | Slots | Target AUD | Alerts AUD     | Cloud AUD | No allowances AUD | Combined AUD | Annual AUD | Combined USD | Annual USD |
| ---------- | ----- | ----- | ---------- | -------------- | --------- | ----------------- | ------------ | ---------- | ------------ | ---------- |
| personal   | 25    | 1     | 50         | 15, 30, 40, 50 | 31.92     | 40.52             | 31.92        | 383.04     | 20.81        | 249.70     |
| beta       | 1000  | 1     | 100        | 50, 90, 120    | 196.80    | 209.22            | 196.80       | 2361.60    | 128.29       | 1539.53    |
| production | 10000 | 2     | 500        | 250, 450, 500  | 789.25    | 814.13            | 789.25       | 9471.00    | 514.51       | 6174.14    |

<!-- end -->

This table excludes Cloudflare and the new gateway. Reconcile those separately against the A$60 combined target before relying on the Personal scenario. At beta and production volumes the actual identity tier can cost more. Reprice before approval. Compare [warning thresholds and emergency hold](SPENDING.md) against the billing scope. External subscriptions may never appear in GCP alerts.

| Unpriced line                   | Input required before committing funds                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Domain, private DNS and network | Annual renewal divided by 12, private connectivity, forwarding and egress beyond the model allowance |
| Operations                      | State, KMS, registry, secrets, telemetry export, alert destinations and support hours × loaded rate  |
| Messaging                       | Invitations, retries, recovery and sender plan                                                       |
| Content                         | Publisher rights, minimum fees, AI requests and evaluation runs                                      |
| Taxes and risk                  | Applicable tax, FX movement and allowance loss                                                       |

Add confirmed monthly AUD lines plus incremental USD lines divided by usdPerAud. Replace the identity floor with the accepted quote. Avoid counting included network and log usage twice. Review actual invoices monthly and on changes to seats, poll rate, job duration or retention.

## Personal direct connection repricing

Keep the current pools and the proposed monitor. Historical comparison before READY-01. Start with the [former Terraform floor](../../infra/hosting/gcp/private.tf) of 48 including jobs and maintenance. Add four monitor sessions during rollout for 52. Add three illustrative reserved slots, two lingering sessions, one other client, one additional two-session monitor and two spare slots for 62. A further app instance adds eight for 70. These are bounded scenarios, not safe configuration values or maximum possible demand.

| Sydney single-zone PostgreSQL | Default connections | USD/hour | Compute AUD | Google subtotal AUD |
| ----------------------------- | ------------------: | -------: | ----------: | ------------------: |
| Micro                         |                  25 |   0.0142 |       15.90 |               38.58 |
| Small                         |                  50 |   0.0473 |       52.97 |               75.65 |
| Dedicated 1 vCPU, 3.75 GB     |                 100 |   0.0914 |      102.35 |              125.03 |

Use [Google defaults](https://docs.cloud.google.com/sql/docs/postgres/flags), [machine sizes](https://docs.cloud.google.com/sql/docs/postgres/machine-series-overview) and [Sydney price comparison](https://instances.usage.ai/gcp/sql/region/australia-southeast1). Dedicated pricing uses the standard-1 equivalent as an indicative benchmark. Confirm the exact Enterprise custom SKU in [Google pricing](https://cloud.google.com/sql/pricing) before any budget change.

Replace only Micro compute in A$36.75 plus A$1.83 mixed monitoring. Add (tier rate − 0.0142) × 730 ÷ 0.6519, rounding once. This holds storage, usage and allowances constant. It excludes tax and outstanding services. Cloudflare has a separate A$10 allocation, not an assumed charge. Small exceeds A$50 even on compute alone. Higher configured limits require memory and load evidence. A default of 100 passes arithmetic only. The profile currently pins Micro.

Run `pnpm test:profiles` to check [capacity](../../infra/profiles/snapshot-capacity.test.mjs) and [cost](../../infra/profiles/snapshot-cost.test.mjs). Next compare a leaner Personal deployment with planned downtime against a fully costed dedicated deployment before approving spend.

## READY-02 Personal tax-inclusive forecast

Run `node infra/profiles/readiness.mjs` after building contracts. This offline screen uses the [Sydney rate snapshot](../../infra/profiles/rates.json), [regional SQL comparison](https://instances.usage.ai/gcp/sql/region/australia-southeast1) and [Google Australian GST guidance](https://docs.cloud.google.com/billing/docs/resources/vat-overview). Check invoice currency, actual SKU rates and tax before approval. Model gross cash spend without promotional credits or GST recovery. The US$0.6519 per AUD planning rate is fixed for reproducibility.

| Monthly case                        | Google before GST | Google including 10% GST | Combined with free Cloudflare |
| ----------------------------------- | ----------------: | -----------------------: | ----------------------------: |
| Earlier scope, recalculated         |             38.57 |                    42.43 |                         42.43 |
| Micro planning, 730 hours           |             42.64 |                    46.90 |                         46.90 |
| Micro, 744 hours                    |             42.97 |                    47.27 |                         47.27 |
| Micro, USD 0.60 per AUD             |             45.20 |                    49.72 |                         49.72 |
| Micro with NAT                      |             51.72 |                    56.89 |                         56.89 |
| Small with larger restore allowance |             80.70 |                    88.77 |                         88.77 |

All totals are AUD. The original A$38.58 added displayed subtotals. READY-02 keeps full precision until rounding the provider total. The three caps are independent. Under the revised A$60 combined target, A$46.90 leaves A$3.10 of Google headroom and A$13.10 combined with free Cloudflare. The combined 744-hour and USD 0.60 stress case reaches A$50.13, exceeding Google by A$0.13. No scenario authorizes deployment.

- The A$28.80 gateway baseline omits scheduled business jobs and NAT, assumes exhausted shared credits and includes existing application logs, backup storage, transfer and Flow Logs. No duplicate network allowance.
- A$7.95 covers state 0.50, KMS 1.50, registry 2.00, secrets 2.50, metrics 1.00, traces 0.20 and dashboards 0.25. The collector adds about A$1.83 for ten billed hours after replacing the existing application compute once.
- New planning sensitivities add A$1.72 for a separate minute snapshot at 500 ms, three cold starts per hour, two seconds startup and one second shutdown without boost. Allow A$0.57 for an extra hour of gateway and sidecar stack plus 2,000 billable requests, A$0.77 for one additional GiB of chargeable audit logs and A$1 for one Micro restore rehearsal. Confirm actual retries, authentication volume, logging exclusions, routing, retention and restore frequency. Existing CI scanning is assumed.
- Cloudflare assumes existing free Access eligibility and [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/). Verify seats, peak requests, CPU and federation eligibility. Enter any actual Cloudflare charge as tax-inclusive AUD cents. Paid upgrades, extra mailboxes and independent escalation services need fresh quotes. No spare allocation is reassigned automatically.

The forecast is conditional on the proposed routing, collector and monitoring design. Unmeasured traffic, cold retries, billing FX, memory-driven tier changes and shared allowances remain risks. Review again after READY-05 and READY-06 and before any spend.

### Personal cost reduction comparison

Run `node infra/profiles/personal-savings.mjs` with built contracts. This is a sensitivity analysis. Use the revised A$50 Google and A$10 Cloudflare allocations in [ADR 0033](../adr/0033-personal-readiness.md). No schedule or routing change is approved.

All amounts below are monthly AUD including Google GST with exhausted credits and free Cloudflare. Stress combines 744 hours and USD 0.60 per AUD. NAT uses the original 730-hour exchange rate and workload.

| Option                        | Google | Google margin | Stress | With NAT |
| ----------------------------- | -----: | ------------: | -----: | -------: |
| Existing forecast             |  46.90 |          3.10 |  50.13 |    56.89 |
| Direct export only            |  45.33 |          4.67 |  48.43 |    55.32 |
| Lower usage estimates         |  39.66 |         10.34 |  43.37 |    49.64 |
| Lower usage and direct export |  38.09 |         11.91 |  41.67 |    48.08 |
| SQL running 12 hours daily    |  38.15 |         11.85 |  40.44 |    48.14 |
| SQL running 8 hours daily     |  35.25 |         14.75 |  37.22 |    45.24 |
| SQL running 6 hours daily     |  33.79 |         16.21 |  35.60 |    43.78 |

**Continuous service.** Direct export replaces sidecar costs with one additional application hour and reprices the reader check. Verify idle delivery, shutdown loss and independent alerts before considering a change. Lower usage substitutes the worksheet's 20,000 responses at 100 KiB, 1 GiB inter-zone, 1 GiB Flow Logs, baseline state usage, ten KMS versions and 10,000 operations, 5 GiB registry, 14 secret versions and 10,000 accesses, and five million metric samples. These are unverified consumption estimates. Reducing a contingency alone saves no money. The lower usage scenarios remain within the revised allocation under stress but require measurement.

**Scheduled service.** [Stopping Cloud SQL](https://docs.cloud.google.com/sql/docs/postgres/start-stop-restart-instance) suspends instance charges and makes the database unavailable. Only compute is deducted. Retain storage, backups, full application and monitoring assumptions, audit and operational allowances. Round up aggregate billed hours. Allow time for startup, backup checks, draining and maintenance inside the window. One additional billed hour daily raises the eight-hour case to A$35.97 or A$38.02 under stress. Automation, additional retries and any separately billed networking require measurement before adoption.

**Owner decision.** Keep continuous service and the current monitoring allowances. Scheduled database stops remain comparisons only. [Private-range VPC egress](https://docs.cloud.google.com/run/docs/configuring/vpc-direct-vpc) requires outbound security review. Verify OAuth connectivity before relying on the no-NAT forecast. NAT would put the existing design A$6.89 over Google’s allocation.
