# HTTP reference

This inventory covers NestJS controllers. Private ingress rules, service-level checks, SSR routes and operator commands sit outside the decorator list. A dash means no directly detected reference. It grants no access. Follow each handler link for parameter extraction and the [contracts](../../packages/contracts/src) for validation.

## Calling conventions

- Try a local read with `curl -fsS 'http://localhost:3001/api/v1/feed?view=latest'`. The default view is top. Other views are latest and discussed. Expect stories, nextCursor and snapshotId. Preserve X-Reader-Version for reconciliation.
- Hosted readers use the same-origin web proxy. Exchange a matching bearer at the auth route with the exact Origin. Keep action proofs in memory. See [session rules](AUTHENTICATION.md).
- MemberAccess checks community identity. Moderator routes additionally require the moderator role. EditorAccess checks the separate editorial authorization. Never infer privilege from the URL prefix.
- Send JSON for structured bodies. Send a UUID Idempotency-Key for community, reader preference and moderation writes (including PATCH, PUT, DELETE and account closure), editorial decisions and proposal generation. Missing or invalid keys return 400. Reusing a member receipt key for different input by the same actor returns 409. Generate a new key for each new intent. Update all clients including mobile before deploying this breaking requirement. Preserve it on retry of the same intent. Refresh stale revisions before making a new decision.
- Handle invalid input (400), missing credentials (401), denied rights (403), unavailable story (404), conflicting state (409), throttling (429) and unavailable services (503). Avoid retrying permission failures. Never display private errors in a public page.

## Route inventory

<!-- inventory -->

| Method | Path                                          | Handler                                                         | Guards and role checks                  | Direct contract references      |
| ------ | --------------------------------------------- | --------------------------------------------------------------- | --------------------------------------- | ------------------------------- |
| GET    | /api/v1/health                                | [health](../../apps/api/src/app.controller.ts)                  | —                                       | —                               |
| GET    | /api/v1/reader/version                        | [version](../../apps/api/src/app.controller.ts)                 | —                                       | —                               |
| GET    | /api/v1/search                                | [search](../../apps/api/src/app.controller.ts)                  | —                                       | searchText, feedResponseSchema  |
| GET    | /api/v1/feed                                  | [feed](../../apps/api/src/app.controller.ts)                    | —                                       | feedResponseSchema              |
| GET    | /api/v1/stories/:id/timeline                  | [timeline](../../apps/api/src/app.controller.ts)                | —                                       | —                               |
| GET    | /api/v1/stories/:id                           | [story](../../apps/api/src/app.controller.ts)                   | —                                       | publicStorySchema               |
| POST   | /api/v1/identity/start                        | [start](../../apps/api/src/auth/better.controller.ts)           | ThrottlerGuard                          | startInput, authorizationTarget |
| GET    | /api/v1/identity/callback/google              | [callback](../../apps/api/src/auth/better.controller.ts)        | ThrottlerGuard                          | —                               |
| GET    | /api/v1/identity/status                       | [status](../../apps/api/src/auth/better.controller.ts)          | ThrottlerGuard                          | —                               |
| POST   | /api/v1/identity/enroll                       | [setup](../../apps/api/src/auth/better.controller.ts)           | ThrottlerGuard                          | —                               |
| POST   | /api/v1/identity/confirm                      | [confirm](../../apps/api/src/auth/better.controller.ts)         | ThrottlerGuard                          | —                               |
| POST   | /api/v1/identity/revoke                       | [revoke](../../apps/api/src/auth/better.controller.ts)          | ThrottlerGuard                          | —                               |
| GET    | /api/v1/auth/config                           | [settings](../../apps/api/src/auth/controller.ts)               | —                                       | —                               |
| GET    | /api/v1/auth/reader                           | [reader](../../apps/api/src/auth/controller.ts)                 | —                                       | —                               |
| POST   | /api/v1/auth/:area                            | [login](../../apps/api/src/auth/controller.ts)                  | ThrottlerGuard                          | —                               |
| DELETE | /api/v1/auth/:area                            | [logout](../../apps/api/src/auth/controller.ts)                 | —                                       | —                               |
| PUT    | /api/v1/comments/:id/preference               | [boundary](../../apps/api/src/community/controller.ts)          | ThrottlerGuard, MemberAccess            | boundaryInput, decisionKey      |
| GET    | /api/v1/notices                               | [notices](../../apps/api/src/community/controller.ts)           | ThrottlerGuard, MemberAccess            | —                               |
| GET    | /api/v1/admin/vote-bursts                     | [bursts](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess, moderator | —                               |
| GET    | /api/v1/admin/appeals                         | [appeals](../../apps/api/src/community/controller.ts)           | ThrottlerGuard, MemberAccess, moderator | —                               |
| POST   | /api/v1/admin/reports/:id/sanction            | [sanction](../../apps/api/src/community/controller.ts)          | ThrottlerGuard, MemberAccess, moderator | sanctionInput, decisionKey      |
| POST   | /api/v1/notices/:id/appeal                    | [appeal](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | appealInput, decisionKey        |
| POST   | /api/v1/admin/appeals/:id                     | [resolve](../../apps/api/src/community/controller.ts)           | ThrottlerGuard, MemberAccess, moderator | appealResult, decisionKey       |
| DELETE | /api/v1/account                               | [close](../../apps/api/src/community/controller.ts)             | ThrottlerGuard, MemberAccess            | —                               |
| GET    | /api/v1/me/follows                            | [follows](../../apps/api/src/community/controller.ts)           | ThrottlerGuard, MemberAccess            | —                               |
| GET    | /api/v1/me/following                          | [following](../../apps/api/src/community/controller.ts)         | ThrottlerGuard, MemberAccess            | —                               |
| PUT    | /api/v1/me/follows/:id                        | [follow](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | followInput, interestId         |
| DELETE | /api/v1/me/follows/:id                        | [unfollow](../../apps/api/src/community/controller.ts)          | ThrottlerGuard, MemberAccess            | interestId                      |
| GET    | /api/v1/notifications                         | [notifications](../../apps/api/src/community/controller.ts)     | ThrottlerGuard, MemberAccess            | —                               |
| GET    | /api/v1/admin/submissions                     | [triage](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess, moderator | —                               |
| POST   | /api/v1/admin/submissions/:id                 | [decideSuggestion](../../apps/api/src/community/controller.ts)  | ThrottlerGuard, MemberAccess, moderator | submissionDecision, decisionKey |
| POST   | /api/v1/submissions                           | [submit](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | submissionInput, decisionKey    |
| GET    | /api/v1/submissions/:id                       | [status](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | decisionKey                     |
| POST   | /api/v1/reports                               | [report](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | reportInput                     |
| GET    | /api/v1/admin/reports                         | [reports](../../apps/api/src/community/controller.ts)           | ThrottlerGuard, MemberAccess, moderator | —                               |
| POST   | /api/v1/admin/reports/:id/actions             | [decide](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess, moderator | actionInput, decisionKey        |
| PUT    | /api/v1/stories/:id/vote                      | [vote](../../apps/api/src/community/controller.ts)              | ThrottlerGuard, MemberAccess            | —                               |
| DELETE | /api/v1/stories/:id/vote                      | [revoke](../../apps/api/src/community/controller.ts)            | ThrottlerGuard, MemberAccess            | —                               |
| GET    | /api/v1/stories/:id/vote                      | [voted](../../apps/api/src/community/controller.ts)             | ThrottlerGuard, MemberAccess            | —                               |
| POST   | /api/v1/stories/:id/comments                  | [post](../../apps/api/src/community/controller.ts)              | ThrottlerGuard, MemberAccess            | commentInput                    |
| PATCH  | /api/v1/comments/:id                          | [edit](../../apps/api/src/community/controller.ts)              | ThrottlerGuard, MemberAccess            | editInput, decisionKey          |
| GET    | /api/v1/stories/:id/discussion                | [discussion](../../apps/api/src/community/controller.ts)        | ThrottlerGuard, MemberAccess            | decisionKey                     |
| GET    | /api/v1/stories/:id/comments                  | [comments](../../apps/api/src/community/controller.ts)          | ThrottlerGuard                          | decisionKey                     |
| GET    | /api/v1/admin/editorial/queue                 | [queue](../../apps/api/src/editorial/editorial.controller.ts)   | ThrottlerGuard, EditorAccess            | queueSchema                     |
| GET    | /api/v1/admin/stories/:id/history             | [history](../../apps/api/src/editorial/editorial.controller.ts) | ThrottlerGuard, EditorAccess            | —                               |
| GET    | /api/v1/admin/stories/:id/proposals/:revision | [latest](../../apps/api/src/editorial/editorial.controller.ts)  | ThrottlerGuard, EditorAccess            | —                               |
| POST   | /api/v1/admin/stories/:id/proposals           | [propose](../../apps/api/src/editorial/editorial.controller.ts) | ThrottlerGuard, EditorAccess            | runInput, decisionKey           |
| POST   | /api/v1/admin/stories/:id/proposal-reviews    | [review](../../apps/api/src/editorial/editorial.controller.ts)  | ThrottlerGuard, EditorAccess            | reviewInput                     |
| POST   | /api/v1/admin/stories/:id/decisions           | [decide](../../apps/api/src/editorial/editorial.controller.ts)  | ThrottlerGuard, EditorAccess            | decisionSchema, decisionKey     |
| GET    | /api/v1/ready                                 | [check](../../apps/api/src/telemetry.ts)                        | —                                       | —                               |

<!-- end -->

The tables identify direct contract names in each handler. Helper-level validation, inferred response types and field semantics remain in the linked source. Run `pnpm test:community` for HTTP denial cases and [acceptance](../runbooks/ACCEPTANCE.md) for browser interaction.
