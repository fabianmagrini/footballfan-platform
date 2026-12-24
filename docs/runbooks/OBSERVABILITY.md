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
