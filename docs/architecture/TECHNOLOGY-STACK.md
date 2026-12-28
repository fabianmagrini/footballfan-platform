# Technology choices

Use the workspace manifests and [lockfile](../../pnpm-lock.yaml) for versions. Alternatives below are review options, not a claim that each was benchmarked.

| Choice                            | Why it fits                                                              | When to reconsider                                                         |
| --------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| TypeScript, pnpm, Turbo           | Share contracts and rerun affected checks across workspaces              | Separate a build when independent toolchains or release cycles justify it  |
| TanStack Start, Router and Query  | SSR metadata, typed routes and coordinated query refresh                 | Compare another SSR framework if hosting or client budgets become blockers |
| Tailwind, shadcn/ui and Storybook | Own accessible components, design tokens and fixture states              | Revisit a managed component library if local maintenance grows             |
| NestJS, Zod                       | Keep transport and guards separate from validated data and domain rules  | Replace individual adapters before splitting into services                 |
| PostgreSQL 17                     | Transactional decisions, row locks, constraints and durable delivery     | Evaluate a queue only after measuring backlog and contention               |
| Auth0                             | Existing client and audience verification, scoped application sessions   | Evaluate WorkOS or Better Auth if entitlement or residency blocks adoption |
| Vitest, Playwright and axe        | Fast policy feedback plus real browser journeys                          | Add device and assistive checks where automation lacks coverage            |
| OpenTelemetry                     | Export portable telemetry without coupling the domain to a vendor        | Change collectors and destinations separately from instrumentation         |
| Terraform and GCP                 | Reviewable private Sydney hosting model with portable application images | Compare AWS using recovery, region and cost criteria                       |
| GitHub Actions and GHCR           | Bind CI, source provenance and immutable candidates                      | Revalidate trust and signatures before switching registries                |

See [frontend migration](../adr/0004-tanstack-start.md), [hosting](../adr/0022-hosting-portability.md) and [identity](../adr/0031-identity-reassessment.md).
