# 0025 • FootballFan identity provider

Use Auth0 Universal Login with the existing oidc-client-ts public client, authorization code and PKCE. Auth0 supports [PKCE](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce), [custom API audiences](https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens) and [namespaced claims](https://auth0.com/docs/secure/tokens/json-web-tokens/create-custom-claims). Keep the two API audiences in ADR 0007 and the reader flow in ADR 0021. [Firebase ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens) bind the audience to a project and would need additional separation. Self-hosted OIDC adds operational duties. Google Cloud administrator identities remain separate.

This is an engineering selection for offline qualification. Cost, data residency, MFA entitlement, connections and tenant configuration require review before adoption. No hosted account or social connection is activated. The tenant may authenticate users but grants no FootballFan membership. Preserve issuer and subject ownership, explicit roles from provider RBAC, verified email, privileged MFA and local admission checks. Do not infer identity from email or copy grants between issuers.

[ADR 0030](0030-identity-selection.md) records the Google comparison and activation gates.
