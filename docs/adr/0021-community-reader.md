# Community and reader delivery

## H9-01 • Interactive sign-in, key rotation and account closure

Register an OIDC public client with an exact /sign-in callback at the reader origin, code flow with PKCE and CORS. Build the web app with VITE_COMMUNITY_ISSUER and VITE_COMMUNITY_CLIENT_ID. Configure COMMUNITY_ISSUER and HTTPS COMMUNITY_JWKS_URL on the API. Require the audience and claims in ADR 0007. Rotate by publishing both signing keys with unique kids ahead of signing, overlap through token expiry, and allow five minutes for JWKS caches. The static key and token entry remain available for tests when unconfigured. Verify real provider sign-in and rotation before rollout.

Migration 008 stores a subject hash for permanent local closure. Remove votes and submissions, replace authored comments with hidden placeholders and preserve incident and audit evidence. Identity provider deletion is separate. Confirm retention with the responsible owner. Run pnpm test:community with disposable PostgreSQL, then pnpm check.

## H9-02 • Boundaries, account notices and appeals

Migration 009 adds member controls by comment ID without public identity disclosure. Mute hides one direction. Block hides both authenticated views and prevents direct replies. Public threads remain public. Use the same placeholder to undo a preference. Moderators with MFA may issue one notice per open comment report. Zero hours warns, 1–168 restricts posting, editing, voting and submissions. Reporting, appeal and vote removal stay available. Check Account notices for decisions. A moderator other than the subject may resolve once, including the original moderator under single-staff operation. Sanctions and appeal decisions are immutable. Integration checks exercise owner isolation, reply denial, MFA, replay, restrictions and lifting.
