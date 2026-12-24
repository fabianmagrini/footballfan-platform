# 0015 • Service observability

Accepted for local validation.

Reader requests cross server boundaries and short-lived jobs exit between samples. Use a shared server-only OpenTelemetry package for OTLP/HTTP traces and metrics, explicit spans at application boundaries and allowlisted JSON events on stdout. Exporters are opt-in. Keep identifiers in restricted logs and traces and limit metric dimensions to bounded categories. Trust incoming web context only on the IPv4 loopback hop. Revisit propagation before splitting that hop across hosts.

Flush job telemetry before exit. Retain PostgreSQL as the authority for operational state and lineage because process counters can reset and exports can fail. Validate dashboard queries and alert delivery with real local backends and synthetic inputs. Hosted access, retention and on-call verification remain release gates. See the [runbook](../runbooks/OBSERVABILITY.md).
