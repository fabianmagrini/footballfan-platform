CREATE TABLE identity_grants (
 profile text NOT NULL CHECK (profile IN ('personal','beta','production')),
 subject_hash text NOT NULL CHECK(subject_hash ~ '^[0-9a-f]{64}$'),
 role text NOT NULL CHECK(role IN ('moderator','editor','administrator')),
 approved_by text NOT NULL CHECK(length(trim(approved_by))>0),
 approved_at timestamptz NOT NULL DEFAULT now(),
 revoked_at timestamptz,
 PRIMARY KEY(profile,subject_hash,role,approved_at)
);
CREATE UNIQUE INDEX current_identity_grant ON identity_grants(profile,subject_hash,role) WHERE revoked_at IS NULL;
ALTER TABLE browser_sessions ADD COLUMN authenticated_at timestamptz;
