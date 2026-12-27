CREATE TABLE browser_sessions (
 digest text PRIMARY KEY,
 issuer text NOT NULL,
 client_id text NOT NULL,
 profile text NOT NULL,
 surface text NOT NULL CHECK(surface IN ('community','editorial')),
 subject text NOT NULL,
 role text NOT NULL,
 expires_at timestamptz NOT NULL,
 CHECK ((surface='community' AND role IN ('contributor','moderator')) OR
        (surface='editorial' AND role IN ('editor','administrator')))
);
CREATE INDEX browser_session_expiry ON browser_sessions(expires_at);
