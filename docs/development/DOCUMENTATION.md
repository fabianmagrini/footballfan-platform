# Documentation maintenance

Run `pnpm docs:check` from the root with frozen dependencies installed. It builds contracts locally, runs regression tests, verifies the reference inventories and checks formatting. The verify job runs it on PRs and main. It requires no live provider or database.

| Command               | What to inspect on failure                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm docs:links`     | Relative inline Markdown links, heading fragments and package script names in root, docs, evaluations and GitHub Markdown. Correct the source link or workspace command                                                                      |
| `pnpm docs:coverage`  | Keep direct workspace dependencies in the architecture overview current. Keep ADR filenames consecutive, update the catalogue and amendment numbers, map numbered spec sections and launch scenarios, link new guide pages from the handbook |
| `pnpm docs:contracts` | Compare Nest controller routes, directly referenced contract names, migration registry, runtime settings and profile estimates                                                                                                               |
| `pnpm docs:generate`  | Refresh marked API, database and cost tables after intentional changes. Update configuration guidance manually and review the diff                                                                                                           |

Do not edit generated rows to waive a mismatch. Changes to trust, ownership or interfaces require review of the architecture, threat model, ADRs and related runbooks in the same PR. Use the PR checklist to record an unaffected area when appropriate.

## Limits

The link check follows repository-style inline links and ATX headings. It skips external destinations and fenced examples for links. Script checks cover simple root and named workspace commands. No command in Markdown is executed. The route inventory reads literal Nest decorators. Environment discovery checks direct property access and simple object destructuring. New framework conventions may require extending the extractor. Coverage is structural. Reviewers must confirm semantics, Mermaid rendering, actual approval status and the quality of evidence.
