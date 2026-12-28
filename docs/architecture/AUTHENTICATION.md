# Authentication and authorization

Auth0 is the conditional managed choice under [ADR 0031](../adr/0031-identity-reassessment.md). Local uses isolated fixtures. Cloud administrators, CI workload identities, application users and database operators are separate principals. No cloud role confers an editorial role.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as Auth0
  participant A as API through web proxy
  participant D as PostgreSQL
  B->>P: Code flow with PKCE and requested audience
  P-->>B: Short-lived signed access token
  B->>A: Exchange from exact origin
  A->>A: Verify issuer, client, audience and evidence
  A->>D: Check admission or staff grant
  D-->>A: Approved
  A-->>B: Host cookie and action proof where required
  B->>A: Request scoped resource
  A->>D: Recheck session and current entitlement
```

| Purpose           | Authentication                                                   | Local authorization                                                      |
| ----------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Read private site | Community token exchanged for reader cookie                      | Active profile membership, seat availability on activation, open account |
| Participate       | Community bearer or separate cookie plus proof                   | Member, ownership and operation-specific checks                          |
| Moderate          | Moderator with timestamped MFA                                   | Membership and matching active moderator grant                           |
| Edit              | Editorial audience, editor or administrator with timestamped MFA | Exact local role grant. Entering private site also needs a reader seat   |

The actor key is JSON.stringify([issuer, subject]). Hash its exact UTF-8 bytes with SHA-256 for grants. Preserve the issuer slash. An email change never transfers ownership. Privileged factor completion must follow approval. Token expiry and the 15-minute limit both apply. Never store a browser proof in durable client storage. Logout affects one surface.

Use [private access](../runbooks/PRIVATE-ACCESS.md) for invitations and [identity](../runbooks/IDENTITY.md) for migration 018 and Action rollout. For compromise revoke admission and privileged grants separately, invalidate sessions, suspend provider access and verify denial before recovery. Require fresh approvals after ownership verification. Review [candidate tradeoffs](../runbooks/AUTH-REVIEW.md) before any migration. No simultaneous issuer fallback or native client is enabled.
