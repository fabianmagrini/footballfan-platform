ALTER TABLE sources ADD COLUMN allow_headline boolean NOT NULL DEFAULT false;
ALTER TABLE sources ADD COLUMN policy_version bigint NOT NULL DEFAULT 1;
CREATE FUNCTION advance_policy() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.policy_version := OLD.policy_version + 1;
 RETURN NEW;
END $$;
CREATE TRIGGER source_changed BEFORE UPDATE ON sources FOR EACH ROW EXECUTE FUNCTION advance_policy();
CREATE VIEW pollable_sources AS SELECT * FROM sources WHERE enabled AND review_state='approved'
 AND allow_fetch AND allow_links AND allow_headline AND method IN ('rss','atom','api','official') AND parser_version='1';

CREATE TABLE feed_polls (
 source_id text PRIMARY KEY REFERENCES sources,
 policy_version bigint NOT NULL,
 due_at timestamptz NOT NULL DEFAULT now(),
 token uuid, lease_until timestamptz,
 failures integer NOT NULL DEFAULT 0,
 dead_at timestamptz, last_error text, etag text, modified text
);
CREATE INDEX due_polls ON feed_polls(due_at) WHERE dead_at IS NULL;

CREATE TABLE feed_outbox (
 seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 revision_id text UNIQUE NOT NULL REFERENCES source_revisions,
 headline text NOT NULL, policy_version bigint NOT NULL,
 dispatched_at timestamptz, failures integer NOT NULL DEFAULT 0,
 due_at timestamptz NOT NULL DEFAULT now(), dead_at timestamptz
);
CREATE INDEX waiting_delivery ON feed_outbox(seq) WHERE dispatched_at IS NULL AND dead_at IS NULL;
