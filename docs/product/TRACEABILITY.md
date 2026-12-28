# Product traceability

AUTH-19 through AUTH-35 cover offline [Better Auth qualification](../runbooks/BETTER-AUTH.md). AUTH-36 remains on hold. Revalidate PRE-03 Google consent and factors, PRE-04 invitation and denial, PRE-07 secret access, PRE-08 private pools, PRE-09 callback DNS, PRE-10 private delivery and PRE-13 evidence before any deployment.

Use the [specification](../../football-intelligence-platform-spec.md) as intent. The review map identifies the first implementation or test to inspect. Coverage here means a documented route to evidence. See [status](../STATUS.md) for actual readiness.

| Spec section | Implementation or review record                             | Verification or remaining decision                     |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------------ |
| 1            | [Story model](GLOSSARY.md)                                  | Confirm story-first presentation with users            |
| 2            | [Reader and staff journeys](../runbooks/ACCEPTANCE.md)      | Validate reader, moderator and editorial jobs          |
| 3            | [Backlog](../BACKLOG.md)                                    | Reconfirm scope and explicit deferrals before launch   |
| 4            | [Routes](../../apps/web/src/routes)                         | `pnpm test:e2e`                                        |
| 5            | [Workflow](../../apps/api/src/editorial/workflow.ts)        | `pnpm test:editorial`                                  |
| 6            | [Worker](../../apps/worker/src)                             | `pnpm test:ingestion` and publisher approval           |
| 7            | [Proposal logic](../../apps/api/src/editorial/proposals.ts) | `pnpm test:ai` and independent evaluation              |
| 8            | [Discovery](../adr/0021-community-reader.md)                | Product review of ranking and Following                |
| 9            | [Community](../../apps/api/src/community)                   | `pnpm test:community`                                  |
| 10           | [Architecture](../ARCHITECTURE.md)                          | Compare dependency direction with manifests            |
| 11           | [Database](../architecture/DATABASE.md)                     | `pnpm test:db`                                         |
| 12           | [API](../architecture/API.md)                               | Compare handlers and boundary schemas                  |
| 13           | [Delivery](../../apps/api/src/db/delivery.ts)               | Retry and restore exercises                            |
| 14           | [Threat model](../THREAT_MODEL.md)                          | `pnpm test:security` and retention review              |
| 15           | [Performance](../runbooks/PERFORMANCE.md)                   | `pnpm test:vitals` and hosted measurement              |
| 16           | [Costs](../runbooks/COSTS.md)                               | Reprice with actual usage. Product experiments pending |
| 17           | [Testing](../development/TESTING.md)                        | Confirm CI evidence against candidate                  |
| 18           | [Delivery history](../../CHANGELOG.md)                      | Review incomplete backlog items                        |
| 19           | [Acceptance matrix](../runbooks/ACCEPTANCE.md)              | Review every scenario below                            |
| 20           | [Decisions](../adr/README.md)                               | Keep conditional decisions explicit                    |
| 21           | [Definition of done](../../CONTRIBUTING.md)                 | Review changes, evidence and open holds                |

## Launch scenarios

Numbering follows section 19. Review expected outcomes in the [acceptance procedure](../runbooks/ACCEPTANCE.md) before declaring a pass.

| Scenario | Path under test                                    | Evidence                                                                                                 |
| -------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1        | Syndication and distinct origins                   | `pnpm test:ingestion`                                                                                    |
| 2        | Disputed transfer claims                           | `pnpm test:ingestion` and [reader tests](../../apps/web/src/App.test.tsx)                                |
| 3        | Invalid proposal withheld                          | `pnpm test:db`                                                                                           |
| 4        | Instructions in feed remain inert                  | `pnpm test:ingestion`                                                                                    |
| 5        | Duplicate links and concurrent votes               | `pnpm test:community`                                                                                    |
| 6        | Correction and withdrawal across tabs              | `pnpm test:editorial`                                                                                    |
| 7        | Contributor denied editorial access                | `pnpm test:community`                                                                                    |
| 8        | Survivor, replies and ordering after merge         | `pnpm test:db` and `pnpm test:community:browser`                                                         |
| 9        | Following separate from Top                        | [Discovery tests](../../apps/web/e2e/discovery.spec.ts) and `pnpm test:community`. Product scope pending |
| 10       | Failed dependencies leave approved reads available | `pnpm test:ingestion` and `pnpm test:db`                                                                 |
| 11       | Narrow screens, keyboard and accessible controls   | [Browser tests](../../apps/web/e2e/accessibility.spec.ts) plus manual assistive review                   |
| 12       | Moderation visibility and audit                    | `pnpm test:community:browser` and `pnpm test:community`                                                  |
