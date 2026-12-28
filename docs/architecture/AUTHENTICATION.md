# Authentication and authorization

[ADR 0032](../adr/0032-better-auth.md) separates Google authentication, Better Auth sessions and FootballFan authorization. Hosted access is on hold. Local fixtures never grant hosted access.

```mermaid
sequenceDiagram
 participant B as Browser
 participant A as API via same-origin proxy
 participant G as Google
 participant D as PostgreSQL
 B->>A: Start with optional invitation
 A-->>B: Fixed authorization URL and state cookie
 B->>G: Sign in
 G-->>B: Return authorization code
 B->>A: Google callback with state
 A->>G: Redeem code and verify identity
 A->>D: Check invitation and bind actor on creation
 A-->>B: Secure parent cookie
 B->>A: Exchange for requested purpose
 A->>D: Check active seat, closure, role and staff evidence
 A-->>B: Host cookie and action proof where required
 B->>A: Request scoped resource
 A->>D: Recheck parent, child and entitlement
```

Reader access requires a parent and reader cookie. Community and editorial also need independent proofs held in memory. Moderator, editor and administrator access requires a fresh TOTP after grant approval. Staff status never comes from Google claims. Surface logout removes the child. Reader logout ends its parent. All-device revocation invalidates every parent.

An actor is the exact JSON issuer and subject tuple. New accounts use urn:footballfan:account and a random UUID. Preserve legacy tuples without re-keying content. Email is used for invitation checks only. See [operations](../runbooks/IDENTITY.md) and [access](../runbooks/PRIVATE-ACCESS.md).
