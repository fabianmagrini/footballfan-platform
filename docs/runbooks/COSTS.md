# PRE-01 • Sydney monthly cost reconciliation

Snapshot retrieved 27 December 2026. Select Sydney (australia-southeast1) and default on-demand USD prices on each regional table. The offline inputs live in infra/profiles/rates.json and usage.json. Recheck both files and both forecast columns before approval. Refresh the rate tests separately from workload changes. Never raise a budget to make CI pass.

- [Cloud SQL](https://cloud.google.com/sql/pricing) Enterprise PostgreSQL shared core micro and small cost US$0.0142 and US$0.0473 hourly. Production uses two HA vCPUs at US$0.11151 and 7.5 GiB at US$0.0189 hourly. SSD costs US$0.2295 per GiB-month, doubled for HA. Backup usage is modelled as one disk equivalent at US$0.108 per GiB-month. Confirm actual incremental backups and PITR storage.
- [Cloud Run](https://cloud.google.com/run/pricing) jobs use one CPU and 0.5 GiB for at least 60 seconds each. Charge US$0.0000216 per CPU-second and US$0.0000024 per GiB-second. Services use both containers, active hours replacing warm idle time first. Production includes one continuous 1 CPU, 512 MiB ranking worker. The model shares one Tier 1 spending allowance across compute to avoid duplicate discounts. CPU uses 240,000 × US$0.000018 and memory 450,000 × US$0.000002. Allow two million requests once.
- [Scheduler](https://cloud.google.com/scheduler/pricing) costs US$0.10 per definition per 31 days, prorated, with three free per billing account. Pausing avoids executions but definitions can still cost money.
- [Logging](https://cloud.google.com/stackdriver/pricing) uses standard log ingestion with 50 GiB free per project, US$0.50 per excess GiB and US$0.01 per additional GiB-month retained beyond 30 days at steady state.
- [Reserve Bank of Australia](https://www.rba.gov.au/statistics/frequency/exchange-rates.html) reference on 24 December 2026 was US$0.6519 per A$1. Divide USD by this rate. Actual AUD SKU prices and tax can differ.

The original 730-hour 30/5/15 schedule uses 13,140 executions. Personal costs A$44.60 with available allowances and A$53.84 without them. Beta costs A$196.80 / A$209.22 and production A$789.25 / A$814.13. The original OP workload ceilings still apply at their original rates. Beta exceeds the A$191.18 review ceiling under updated rates and remains blocked.

Use `pnpm profile:estimate personal`. The breakdown is gross AUD and allowances are deductions. Totals round once, so individual lines can differ by cents. Each profile is evaluated independently. Never add discounted forecasts for projects sharing a billing account. The no-allowance case is a sensitivity check, not a maximum. No trial credits or commitments are assumed.

Traffic, active hours, log volume, backup size, duration and the AUD network allowance are planning assumptions. Private access, NAT, load balancers, registry, secrets, network transfer, metrics, trace export, taxes, rights, email and AI need separate quotes before approval. No live billing or infrastructure is accessed.

## PRE-02 • Personal job budget

Run `pnpm profile:plan personal` for risk gates and sensitivity. At the same rates, moving from 13,140 to 5,840 starts saves A$14.68 monthly with allowances. Gross job compute falls from A$27.57 to A$12.26. Expected totals are A$29.92 with available allowances and A$38.52 without. The A$30 goal has only eight cents of headroom. Holding monthly usage and storage assumptions fixed, 744 hours of database and schedules give A$30.44. Separately, 120-second executions over 730 hours give A$41.53. Do not treat these estimates as a spending cap.

The [processing decision](../adr/0024-personal-processing.md) preserves 720 potential polls per UTC day for 15 sources under the 750-attempt quota. A timely poll at minute zero followed by delivery at minute four allows up to six minutes from observation for the first 90 items, including the two-minute execution limit. The remaining ten of a 100-item burst wait for minute 19. This checks nominal capacity against the 90% within 15 minutes objective for entry to review. It cannot guarantee scheduler timing, database latency or actual approval. Polling remains permission-gated and manual review is mandatory.

Run `pnpm test:profiles`, the GCP mock suite and `pnpm test:ingestion` against disposable PostgreSQL. Verify the 90/10 split, review-only state and 100-row ranking limit. Before activation measure the 90th percentile observation-to-review time, queue age, missed starts and cost per execution. Reassess capacity if routine bursts exceed 100 items or jobs miss their windows.
