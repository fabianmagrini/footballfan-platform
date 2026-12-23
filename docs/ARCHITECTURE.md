# Architecture

Football Fan is a TypeScript monorepo organised as a modular monolith plus asynchronous workers. The deployable units are independently buildable, while domain policy and public contracts remain shared and versioned.

```mermaid
flowchart LR
  Browser[React web] --> API[NestJS API/BFF]
  API --> Ports[Application ports]
  Ports --> DB[(PostgreSQL)]
  Sources[Approved sources] --> Worker[Durable worker]
  Worker --> Ports
  Worker --> AI[Bounded AI adapter]
  DB --> Outbox[Transactional outbox]
  Outbox --> Worker
```

## Dependency rule

Apps may depend on packages; packages do not depend on apps. Contracts contain boundary schemas. Domain contains pure, deterministic policy. Config parses environment input. Future database, integrations, editorial AI, UI, and observability packages should expose narrow public APIs and must not import another module's internal repository.

## Request and publication paths

Public reads only select current, approved `PUBLISHED` or eligible `DEVELOPING` revisions. A source observation flows through normalisation, classification, clustering, evidence extraction, verification, deterministic gating, and publication. Domain changes and outbox events commit together. Workers assume at-least-once delivery and use durable idempotency keys.

The [H5 reader](adr/0005-reader-storage.md) uses PostgreSQL when configured. Production requires DATABASE_URL and suppresses synthetic sources. Local development retains an in-memory option. [H7](H7.md) implements manual story decisions with row locks, permission checks and an atomic audit insert. [H8](adr/0006-ingestion.md) delivers permitted feed metadata to manual review through a PostgreSQL outbox. Registry administration and automated enrichment remain separate work.

## Cross-cutting invariants

- Material summary claims reference immutable source revisions.
- Popularity cannot change evidence status.
- Duplicate delivery, voting, and submission are normal and idempotent.
- Source material and model output are untrusted; side effects are allow-listed.
- Sensitive, disputed, unsupported, or malformed work fails closed into review.
- The publication kill switch defaults off.

## Environments

Development, staging, and production use separate data and secrets. Images are built once and promoted by digest. Staging uses fictional replay fixtures. Production infrastructure and provider selection remain open decisions and must be captured in new ADRs before implementation.

## Community

The [community API](adr/0007-community.md) verifies contributor and moderator identities independently of editorial access. Public story policy gates participation. Community records reference stable story IDs. PostgreSQL supplies current engagement counts without changing editorial revisions or evidence status. Moderator decisions change discussion visibility under a story lock and append to a restricted audit trail in the same transaction.

## Editorial AI

[H10](adr/0008-ai-proposals.md) runs a bounded local adapter from the authenticated editorial API. The domain evaluator checks strict proposals against a separate trusted evidence packet. The API persists private assessments and feedback in dedicated tables. Public reads and manual editorial decisions have no dependency on proposal generation. The offline evaluation runner has no release or deployment authority.
