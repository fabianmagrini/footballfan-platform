# From observation to correction

```mermaid
flowchart TD
  S[Approved metadata] --> D[Deduplicate observation]
  D --> Q[Private review]
  Q --> A{Rights and evidence sufficient?}
  A -->|No| H[Hold for review]
  A -->|Yes| E[Editor decision]
  E --> L[Eligible reader revision]
  L --> C[Correct or merge]
  C --> Q
  L --> W[Withdraw and invalidate]
```

The diagram describes human work. The [schema](../../packages/contracts/src/index.ts) lists possible stored states. DISCOVERED, CANDIDATE, REVIEW_REQUIRED and READY alone never grant reader visibility. PUBLISHED and DEVELOPING stories require current rights and approval. STALE, ARCHIVED and WITHDRAWN are excluded from the live reader.

For example, when five outlets repeat one signing report, preserve attribution and check their origin groups. A denial calls for disputed status and both positions. Do not count votes as corroboration. If a duplicate was already published, review [merge checks](../runbooks/ACCEPTANCE.md#rc-09c--merge-and-dispute-handling) before consolidating.

For a correction append a supported revision and audit the reason. For withdrawal verify the feed, search, direct URL and merged aliases. Check another open tab after [version reconciliation](../adr/0010-reader-invalidation.md). Record unresolved rights with the editorial owner. Do not promise erasure of previously downloaded pages.
