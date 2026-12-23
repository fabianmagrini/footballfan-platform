# ADR 0001: Story-first modular monolith

- Status: Accepted
- Date: 2026-12-23

## Context

The core product entity is an evolving story backed by claims and immutable source revisions. Initial scale does not justify distributed services, but ingestion and editorial work must not block public reads.

## Decision

Use a pnpm/Turborepo TypeScript monorepo with a React web app, NestJS API, separate worker process, PostgreSQL system of record, and module-owned service interfaces. Deploy units may scale separately; they initially share one database with enforced module boundaries.

## Consequences

Transactions and local development remain simple, while background failure is isolated from reads. Module boundaries require discipline rather than network enforcement. Extraction into services is deferred until observed scaling or isolation needs justify it.
