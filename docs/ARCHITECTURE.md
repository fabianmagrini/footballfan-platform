# Architecture

FootballFan uses a TypeScript modular monolith, a server-rendered reader and separately runnable jobs. Read the [status](STATUS.md) before interpreting a deployment diagram. The [specification](../football-intelligence-platform-spec.md) includes proposals beyond the implemented product.

The [local demo](runbooks/LOCAL_DEVELOPMENT.md) runs the built reader, same-origin proxy and a loopback Nest testing module against isolated PostgreSQL. It has no worker, external identity traffic or activation authority.

## Request and publication paths

```mermaid
flowchart LR
  Reader[Browser] --> Web[TanStack Start SSR]
  API --> IdP[Better Auth and Google]
  Web --> API[NestJS]
  API --> Policy[Domain policies]
  API --> DB[(PostgreSQL 17)]
  Publisher[Permitted feed] --> Poll[Poll worker]
  Poll --> DB
  DB --> Delivery[Outbox delivery]
  Delivery --> Queue[Private review queue]
  Staff[Editor] --> Web
  API --> Queue
  API --> Proposal[Local proposal adapter]
  Proposal --> Policy
  API --> Telemetry[Telemetry export]
```

The reader loads a feed or slug through route loaders and TanStack Query. Only eligible published or developing revisions with visible evidence qualify. Named hosted profiles also require reader admission. Without a database local development uses fictional reader data. A fixture page proves neither durable writes nor private access.

The [worker](../apps/worker/src) fetches permitted source metadata and persists observations. Delivery tolerates retries through durable keys. Editors inspect original evidence, resolve duplicates, review private proposals and explicitly decide publication. The [editorial workflow](H7.md) writes decisions and audit history transactionally. AI has no publication authority. Popularity affects ordering, never evidentiary status. [Source permissions](runbooks/SOURCE-RIGHTS.md) apply even after publication.

## Package boundaries

```mermaid
flowchart TD
  Web[apps/web] --> C[packages/contracts]
  API[apps/api] --> C
  API --> D[packages/domain]
  Worker[apps/worker] --> C
  API --> Config[packages/config]
  API --> O[packages/observability]
```

Selected dependencies above illustrate direction. Apps own adapters, database access and transport. Shared packages never import an app. Contracts validate untrusted input, domain rules are deterministic, config parses environment settings and observability exports operational signals. Keep changes to shared schemas backward compatible across the previous and next application revisions.

Direct workspace dependencies from the application and package manifests follow. External libraries are excluded.

- `api` → config, contracts, domain, observability.
- `web` → contracts, observability.
- `worker` → config, contracts, domain, observability.
- `config` → contracts.
- `contracts` → none.
- `domain` → contracts.
- `observability` → none.

## Community

The [community API](adr/0007-community.md) scopes edits by actor, serialises contested decisions and preserves moderator actions. Public discussion still requires visible stories. Membership, session validity, local privileged grants and provider claims are distinct checks. See [ADR 0031](adr/0031-identity-reassessment.md) and the [threat model](THREAT_MODEL.md).

## Editorial AI

A staff request invokes a bounded local adapter. A trusted evidence packet constrains the [proposal evaluator](adr/0018-ai-governance.md). Invalid claims stay private. Disabling proposal generation leaves the reader and manual decisions available.

## Invalidation

```mermaid
sequenceDiagram
  participant E as Editor
  participant D as Database
  participant R as Reader
  E->>D: Commit correction and rotate reader version
  R->>D: Check version through API
  D-->>R: New opaque version
  R->>R: Invalidate queries and route metadata
  R->>D: Reload eligible revision through API
```

[FE-10](adr/0010-reader-invalidation.md) samples before reads and reconciles visible tabs every two seconds and on reconnect. Avoid shared caches for dynamic pages. An offline tab can retain downloaded content.

## Environments

Local, personal, beta and production select [capacity](runbooks/PROFILES.md). Only local is the development default. Sydney GCP is the intended private target. The web process guards ingress and proxies to the loopback API. Personal runs finite ranking jobs, unlike continuous ranking in larger topologies. AWS remains a [portable staging alternative](runbooks/PORTABILITY.md).

Promote signed images by digest only after [evidence review](runbooks/PROMOTION.md). Collect request metrics, correlated logs and traces under the [observability procedure](runbooks/OBSERVABILITY.md). Keep tokens, payloads and identities out of telemetry. Restore trusted data independently from binary rollback.
