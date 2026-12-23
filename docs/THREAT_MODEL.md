# Threat model

## Assets and trust boundaries

Assets include editorial integrity, source permissions, user identities, audit history, secrets, and platform availability. Untrusted boundaries include URLs, DNS and redirects, feeds, publisher HTML, comments, submissions, browser requests, and all model input/output.

| Threat                  | Initial control                                                | Required follow-up                                              |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
| SSRF / DNS rebinding    | HTTPS registry host, pinned public IPv4 and no redirects       | Enforce network egress isolation and monitor DNS failures       |
| Prompt injection        | Isolated data, strict schemas, no tools, evidence checks       | Independent holdout, multilingual risk and provider review      |
| Stored XSS              | React escaping; no arbitrary HTML rendering                    | Sanitised Markdown policy, CSP and security tests               |
| CSRF / account takeover | Explicit short-lived editor bearer tokens with MFA claim       | OIDC, secure cookies, CSRF, MFA for privileged users            |
| IDOR / BOLA             | Owner-scoped reads and edits, MFA for moderation and editorial | Object-level authorisation tests for every mutation/admin route |
| Vote/submission replay  | Unique votes and actor-scoped submission keys                  | Distributed limits and coordinated voting detection             |
| Compromised source      | Sources disabled until rights/trust review                     | Parser isolation, size/MIME/time limits, kill switch            |
| Data leakage            | Minimal fixture logs and typed outputs                         | Redaction tests and provider data-handling review               |

Security-sensitive changes require tests and an update to this document. This scaffold's URL function is a first boundary check, not a complete network egress defence.

## Editorial trust boundary

[H7](H7.md) trusts a configured issuer to bind a stable subject, privileged role and MFA claim to a short-lived signed token. Scope the key to this issuer and audience. XSS can still act as a signed-in editor. Deploy CSP, redact Authorization and decision bodies from logs, disable caching of admin responses at the proxy and restrict audit access. Local sign-out clears browser state only. Apply edge limits and monitor access denials. Use a separate writer identity with no schema ownership, TRUNCATE or trigger management privileges.

## Release controls

H11 scans dependencies and source in CI and the database image in CI and weekly on both architectures. Review source-built PostgreSQL and pgvector separately for vulnerabilities. Review every promotion digest independently. API access logs use framework route templates and server-generated IDs. Error streams, database diagnostics, proxies and traces need separate redaction and access controls. Metrics run under a private database identity. Rehearsals use synthetic data in ephemeral loopback-only database containers. See the [release runbook](runbooks/RELEASE.md).
