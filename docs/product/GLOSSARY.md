# Domain glossary

| Term                           | Working meaning                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Source                         | Publisher registry entry with explicit permissions for each use                                                                |
| Source item                    | One canonical URL under a source                                                                                               |
| Observation or source revision | A version of that item identified by a checksum                                                                                |
| Origin group                   | Shared reporting origin used to avoid counting syndication as independent confirmation                                         |
| Story                          | Stable identity for an event assembled from evidence, distinct from an individual link                                         |
| Story revision                 | Versioned account of the event with claims, support and material time                                                          |
| Evidence status                | officially_announced, reported, corroborated, speculative, disputed or retracted. Independent of popularity and workflow state |
| Proposal                       | Private model suggestion with evidence references. It requires evaluation and editorial judgement                              |
| Correction                     | A new revision preserving prior history                                                                                        |
| Withdrawal                     | Removal from eligible reader surfaces while retaining controlled history                                                       |
| Merge                          | Audited consolidation into a survivor with controlled redirects                                                                |
| Actor                          | Issuer and stable subject pair used for ownership                                                                              |
| Seat                           | Activated membership in an operating profile                                                                                   |
| Grant                          | Explicit authorization scoped to a principal and purpose                                                                       |
| Candidate                      | In editorial, a potential story. In release work, a specific build identified by digest                                        |

See the [schema definitions](../../packages/contracts/src/index.ts) and [story lifecycle](STORY-LIFECYCLE.md).
