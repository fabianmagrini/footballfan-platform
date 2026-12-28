# Better Auth with application-owned access

Accepted target for AUTH-19. Supersedes the provider choice in [0031](0031-identity-reassessment.md) when AUTH-34 switches the managed runtime. Keep the existing local approval requirements. No hosted activation.

The [offline demo](../runbooks/LOCAL_DEVELOPMENT.md) injects fictional Google responses into a development-only Nest testing module. It shares the real session, factor and access checks. No demo role selection or provider override is registered by the deployed application.

Use one API-owned Better Auth service, verified Google accounts, private PostgreSQL and explicit staff TOTP. Keep enrollment separate from proof, purpose-specific sessions separate from primary login and identity mapping independent of email. Passwords, public registration, native clients and implicit account linking are excluded. No provider fallback.

This trades Auth0 subscription and client-specific claims for operator responsibility for key rotation, recovery, rate limiting and server-side client isolation. Stop on missing private ingress, unresolved ownership or failed revocation. See the [migration and rollback plan](../BETTER-AUTH-PLAN.md).
