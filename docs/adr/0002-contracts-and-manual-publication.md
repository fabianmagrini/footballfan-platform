# ADR 0002: Canonical schemas and manual-first publication

- Status: Accepted
- Date: 2026-12-23

## Decision

Zod schemas in `@footballfan/contracts` are canonical at HTTP, queue, and AI boundaries. AI produces versioned proposals only. Deterministic policy validates evidence identifiers and selects ready, review, or withhold. Automated publication defaults off and may only be enabled for evaluated routine classes after editorial approval.

## Consequences

Malformed and unsupported output fails closed. Some content reaches review more slowly; this is preferable to unsupported publication. Schema changes require compatibility review and fixtures.
