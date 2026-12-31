# Architecture decisions

Read the latest applicable amendment alongside the original rationale. These are engineering decisions. Operational approval is separate. Add the next consecutive number, record alternatives and consequences, and link both sides of a supersession.

| ADR                                                | Decision                                           | Standing                                          |
| -------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| [0001](./0001-story-first-modular-monolith.md)     | Story-first modular monolith                       | Applicable within recorded scope                  |
| [0002](./0002-contracts-and-manual-publication.md) | Canonical schemas and manual-first publication     | Applicable within recorded scope                  |
| [0003](./0003-public-reads-and-job-delivery.md)    | Public reads and job delivery                      | Applicable within recorded scope                  |
| [0004](./0004-tanstack-start.md)                   | FE-01 — TanStack Start                             | Applicable within recorded scope                  |
| [0005](./0005-reader-storage.md)                   | H5 — Reader storage                                | Applicable within recorded scope                  |
| [0006](./0006-ingestion.md)                        | H8 source ingestion                                | Applicable within recorded scope                  |
| [0007](./0007-community.md)                        | H9 Community                                       | Extended by 0021, 0025 and 0031 for hosted access |
| [0008](./0008-ai-proposals.md)                     | H10 • Versioned editorial proposals                | Applicable within recorded scope                  |
| [0009](./0009-release.md)                          | H11 • Operational boundaries                       | Applicable within recorded scope                  |
| [0010](./0010-reader-invalidation.md)              | FE-10 • Cross-client reader invalidation           | Applicable within recorded scope                  |
| [0011](./0011-postgres-runtime.md)                 | PostgreSQL 17 runtime                              | Applicable within recorded scope                  |
| [0012](./0012-release-candidates.md)               | Release candidate identity                         | Applicable within recorded scope                  |
| [0013](./0013-staging.md)                          | Staging isolation                                  | AWS staging retained alongside 0022               |
| [0014](./0014-release-security.md)                 | RC-06 • Release security                           | Applicable within recorded scope                  |
| [0015](./0015-observability.md)                    | Service observability                              | Applicable within recorded scope                  |
| [0016](./0016-performance.md)                      | Reader performance budgets                         | Applicable within recorded scope                  |
| [0017](./0017-acceptance.md)                       | Manual consolidation and acceptance evidence       | Applicable within recorded scope                  |
| [0018](./0018-ai-governance.md)                    | Independent AI release evidence                    | Applicable within recorded scope                  |
| [0019](./0019-operational-readiness.md)            | Operational readiness evidence                     | Applicable within recorded scope                  |
| [0020](./0020-release-automation.md)               | Separate release authorization from execution      | RC-13 sole-owner exception applies                |
| [0021](./0021-community-reader.md)                 | Community and reader delivery                      | Hosted sign-in replaced by 0025 and 0031          |
| [0022](./0022-hosting-portability.md)              | Portable staging                                   | Profile-specific topology in 0023 and 0024        |
| [0023](./0023-operating-profiles.md)               | Operating profiles                                 | Personal timing updated by 0024                   |
| [0024](./0024-personal-processing.md)              | Align Personal jobs to observation windows         | Applicable within recorded scope                  |
| [0025](./0025-authentication.md)                   | FootballFan identity provider                      | Conditional, see 0031                             |
| [0026](./0026-private-reader.md)                   | Private reader access                              | Current alongside 0031                            |
| [0027](./0027-gcp-bootstrap.md)                    | Isolate staging bootstrap and Terraform state      | Offline only                                      |
| [0028](./0028-github-federation.md)                | Limit GitHub federation to an authentication probe | Probe only                                        |
| [0029](./0029-offline-qualification.md)            | Separate preparation from activation               | Offline only                                      |
| [0030](./0030-identity-selection.md)               | Retain Auth0 for offline qualification             | Privilege model superseded by 0031                |
| [0031](./0031-identity-reassessment.md)            | Managed sign-in with local privilege approval      | Provider superseded by 0032                       |
| [0032](./0032-better-auth.md)                      | Better Auth with application-owned access          | Current, hosted activation pending                |
| [0033](./0033-personal-readiness.md)               | Personal hosting capacity and affordability        | Offline design only, deployment on hold           |
