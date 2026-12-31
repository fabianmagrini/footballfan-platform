# Observability

## RC-07a • Structured events

API and server-rendered web requests emit one http.request JSON event with a generated requestId, UTC timestamp, service, method, route template, status and durationMs. Web timing ends when the SSR response is ready. API disconnects use 499. Poll and delivery commands emit feed.poll and feed.delivery with bounded outcomes. Filter on event in the log collector. Do not forward framework diagnostics, exception text, raw paths, query strings, request bodies or credentials. Treat logs and trace IDs as restricted operational data. Run the observability package tests and API telemetry test.

## RC-07b • Metrics

Set FF_METRICS_URL to a full private OTLP/HTTP protobuf endpoint. Without it no metrics are sent. Long-lived processes export every 15 seconds. The scheduled poll, dispatch and ops:metrics commands flush on exit. Run ops:metrics once a minute against a read-only operational connection. Only numeric snapshot fields are exported. ff_operations_up and ff_operations_sample_seconds distinguish an unavailable reader from a stopped schedule. AI costs are micro-units and AI counters in snapshots reset monthly. Job counters describe each process invocation. Use the database gauges for durable backlog and failure state.

Use HTTP histogram counts for request volume and status class, and the 0.4-second boundary for the latency budget. Never add raw request URLs, user IDs, trace IDs or free-form error text as metric labels.

## RC-07c • Trace correlation

Set FF_TRACES_URL to the private OTLP/HTTP traces endpoint. Server-side reader calls carry W3C traceparent on the trusted loopback hop. The API treats external requests as new roots. Keep the edge from forwarding client trace headers on any local proxy hop. Baggage and raw request parameters are excluded. Look up traceId from a requestId event, then follow the SSR, reader.fetch, API and postgres.reader spans. Background jobs start independent traces. Use the private database joins in RELEASE.md for durable feed-to-story lineage. The telemetry package stays outside the browser bundle.

## RC-07d • Dashboards and routing

Run `pnpm install --frozen-lockfile` and `pnpm build` from the repository root. On Linux AMD64 run `bash infra/observability/ci.sh` for checksum-verified tools. With Prometheus and promtool 3.17.0, Alertmanager and amtool 0.35.1 and Jaeger 2.23.0 on PATH, run `pnpm test:observability` directly.

Reserve loopback ports 19091, 19092, 19094, 16685, 16686, 4318, 9090 and 9093. The drill validates configs and rule fixtures, runs a fixture API and built SSR server, checks correlated logs and traces, verifies worker metric delivery and evaluates 16 dashboard queries against Prometheus. Synthetic snapshots trigger four notifications across three local webhook paths. Look for observability.verified. The drill cleans up temporary data and services. No database or paging credentials are needed.

For interactive inspection run these in separate terminals from infra/observability.

```sh
jaeger --config=jaeger.yaml
prometheus --config.file=prometheus.yml --web.enable-otlp-receiver --web.listen-address=127.0.0.1:9090 --storage.tsdb.path="$(mktemp -d)"
alertmanager --config.file=alertmanager.yml --cluster.listen-address= --web.listen-address=127.0.0.1:9093 --storage.path="$(mktemp -d)"
```

Use the FF_METRICS_URL and FF_TRACES_URL examples in .env.example for each process. Give concurrent replicas distinct FF_INSTANCE_ID values. Run `node apps/api/dist/main.js` and `(cd apps/web && node scripts/serve.mjs)` with normal application settings. Use the built server for SSR instrumentation. Schedule `pnpm ops:metrics` every minute with read-only OPS_DATABASE_URL. Import reader.json and operations.json into Grafana and select the private Prometheus data source. Check volume and p95 against request logs, then inspect queue age, snapshot freshness and AI totals. Stop services and remove their temporary data after inspection.

| Team       | Trigger                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| Safety     | Any safety report, no grouping delay                                                                     |
| Operations | Dead letter or oldest pending delivery ≥900 seconds                                                      |
| Operations | Failed or missing monitor or sample older than 180 seconds, sustained for one minute                     |
| Operations | Five-minute p95 ≥400 ms excluding API probes, or five-minute 5xx share >0.5%, sustained for five minutes |
| Editorial  | Review model failures and page for any spend                                                             |

The local sink runs only during the drill. Other routes wait five seconds for grouping. Updates group at one minute and repeats occur every four hours with resolution notices enabled. Follow [release monitoring](RELEASE.md#h11b--monitoring) for response. Before launch configure authenticated private TLS collection, retention, sampling and restricted access. Replace local sinks in deployment configuration with approved receivers using managed secrets. Test acknowledgement, escalation and resolution with each owner. Verify external availability probes separately from the short-window error alert.

## GCP-04h.3e.5d.5 Personal notification plan

The [offline contract tests](../../infra/profiles/notification-routes.test.mjs) check local YAML with `pnpm test:profiles`. Local Alertmanager groups by alert, team and service. Safety has zero grouping delay, other routes wait five seconds, updates group at one minute and repeats occur every four hours. All three local loopback receivers request resolution events. These settings do not establish hosted behaviour.

| Team       | Rule                                                                         | Severity | Proposed hosted delivery           |
| ---------- | ---------------------------------------------------------------------------- | -------- | ---------------------------------- |
| Safety     | SafetyReport                                                                 | Page     | Owner mobile and email immediately |
| Operations | DeadLetter, DeliveryLate, OperationsUnavailable, ReaderLatency, ServerErrors | Page     | Owner mobile and email             |
| Editorial  | UnexpectedSpend                                                              | Page     | Owner mobile and email             |
| Editorial  | ModelFailure                                                                 | Review   | Owner email                        |

Owner approved mobile and email for pages, email for reviews and A$0 incremental channel costs for planning. Preserve rules for deferred workloads. Map active policies individually before launch. Use [Google notification channels](https://docs.cloud.google.com/monitoring/support/notification-options) with separate delivery mechanisms. Keep billing notices independent. Include only service, severity, rule, time and a restricted investigation link. Keep reports, personal data, secrets and raw logs out of notifications.

1. On a page, acknowledge promptly, record incident ownership privately and follow the relevant [response runbook](RELEASE.md). Treat safety as immediate. Triage review notices during the next covered review period.
2. Two channels reaching one operator provide no independent human cover. Before hosted acceptance document cover hours, response targets, authorised backup or an explicitly accepted coverage gap. Escalate missed acknowledgements to the agreed backup through a separately verified path when available. No automatic escalation is assumed. [Google acknowledgement](https://docs.cloud.google.com/monitoring/alerts/incidents-events) does not stop configured repeat notifications.
3. After separate authorisation test each active route with synthetic data. Check firing, independent receipts, one-channel failure, missed acknowledgement, recovery and closure notifications. Verify recovery independently before closing. Keep timestamped evidence outside Git. Leave qualification open for any missing receipt or untested required escalation.

## READY-06a Replay and retention

The [ledger](../../infra/observability/personal/ledger.sql) is a disposable qualification fixture outside application migrations. Use a dedicated non-login owner, install in one transaction, seed one exact job and exclude public schema creation. Grant the coordinator schema usage and execution of claim and finish only. Restrict prune to maintenance and abandon to an operator after checking the exact job, minute and owner, proving retirement and reconciling external delivery. No time-based takeover. A late completion cannot reopen a minute.

Accept UTC minute boundaries from the scheduled instant up to but excluding 30 seconds later. Recheck under the job lock against database time. Reject future and stale requests even after pruning. Record overlap as a permanent gap. Finish before second 45. Reconcile abandoned work no earlier than the next minute. Keep resolved claims for at least 24 hours after resolution and prune in batches of 100 oldest first. Run pruning hourly during maintenance automation once approved. Investigate backlog or unresolved owners instead of deleting them. Store only job, time, owner token, outcome and resolution time. Preserve incident evidence separately.

Run pnpm test:db on disposable PostgreSQL 17. The two-session test fixes the database clock to avoid wall-minute races. It checks lock timeout, rollback, duplicate visibility, forbidden grants, overlap, stale completion, manual reconciliation and cleanup.

## READY-06b Independent snapshot

The [scheduled handler](../../apps/api/src/db/scheduled-monitor.ts) runs once per authenticated call independently of web requests and deferred jobs. The adapter must verify caller, audience, exact job and scheduled time before returning a delivery. Never accept an authentication flag from the body. Only a confirmed new claim can start the read. Require explicit publication confirmation. A duplicate acknowledgement never publishes again. Definite failure consumes the minute. Treat timeout, uncertain publication or lost commit response as unconfirmed. Check stored state before intervention.

Reserve 2 seconds of the 15-second handler for cleanup. Authentication, claim and finish each have a 500 ms upper bound within the remaining 13 seconds. Limit the read to 8 seconds including connection setup and publication to 3 seconds. Run separate one-slot pools. Use a trusted coordination search path, 100 ms lock timeout, 250 ms statement timeout and a one-second transaction safeguard. Use a read-only operational session with a five-second statement timeout and the column grants in the [integration tests](../../apps/api/src/db/monitor-ledger.test.ts). Keep application role credentials out of both pools.

The library limits waiting. It cannot terminate a database backend or prove receiver acceptance by itself. Before hosted use require pool quarantine and confirmed closure on cancellation, authenticated scheduler and exporter adapters, zero retries, explicit failure reporting and verified teardown. Do not run the legacy one-shot CLI alongside it.

## READY-06c Independent freshness

Evaluate OperationsUnavailable outside the application every 15 seconds in a backend isolated to one Personal environment. Missing availability, missing timestamps, explicit failure, future timestamps and age strictly over 180 seconds are unhealthy. Aggregate away ephemeral instance labels so changes of failure reason do not reset the one-minute hold. Keep one logical monitor stream. If absent, substitute zero for availability and a sample 181 seconds old for freshness. This preserves the three metric references in the cost forecast. Limit old replica series before cutover.

A last successful sample at second zero remains fresh at second 180. With aligned evaluations the first stale evaluation is at 195 and firing begins at 255. Continuous absence or explicit failure takes one minute from first detection. Delivery adds further delay. A fresh successful observation clears the condition. A paused observer cannot detect its own outage. Require independent platform health and channel checks at hosted acceptance.

Run node --test infra/profiles/monitor-watch.test.mjs for the deterministic clock and configuration checks. Run promtool test rules rules.test.yml from infra/observability for native evaluation.

## READY-06d Delivery rehearsal

Run pnpm test:profiles. The [notification adapter](../../infra/observability/personal/notifications.mjs) reads rule labels and sends only rule, service, phase, severity and timestamp. The local test uses separate mobile and email paths on a loopback server. No outbound messages are sent. Require a fresh matching receipt per destination within three seconds in this rehearsal. Fire both page channels concurrently, including immediate safety pages. Reviews use email. Attempt each channel once per notification. Preserve Alertmanager grouping and repeat policy separately.

A partial, timed-out or replayed receipt requires escalation through an independently checked contact. Never repeat a successful channel just because the other failed. Provider acceptance alone cannot close the incident. Obtain human acknowledgement, verify service recovery independently and require resolution delivery. Keep missed acknowledgements open until an authorised responder takes ownership. Hosted delivery, coverage hours, escalation recipients and response deadlines require separate evidence before invitations.
