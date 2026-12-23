CREATE TABLE suggestions(
 id uuid PRIMARY KEY, owner_id text NOT NULL, url text NOT NULL, context text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(owner_id,url)
);
CREATE TABLE submission_keys(
 actor text, request_id uuid, suggestion uuid NOT NULL REFERENCES suggestions, fingerprint text NOT NULL,
 PRIMARY KEY(actor,request_id)
);
CREATE TABLE votes(
 story_id text REFERENCES stories,user_id text,created_at timestamptz DEFAULT now(),
 PRIMARY KEY(story_id,user_id)
);
CREATE TABLE comments(
 id uuid PRIMARY KEY,story_id text NOT NULL REFERENCES stories,parent_id uuid,user_id text NOT NULL,
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 2000),
 version integer NOT NULL DEFAULT 1,hidden boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),edited_at timestamptz,
 UNIQUE(story_id,id),FOREIGN KEY(story_id,parent_id) REFERENCES comments(story_id,id)
);
CREATE INDEX discussion ON comments(story_id,created_at,id);
CREATE TABLE reports(
 id uuid PRIMARY KEY,actor text NOT NULL,story_id text NOT NULL REFERENCES stories,comment_id uuid,
 resolved boolean NOT NULL DEFAULT false,reported_body text,reason text NOT NULL,detail text NOT NULL,created_at timestamptz DEFAULT now(),
 FOREIGN KEY(story_id,comment_id) REFERENCES comments(story_id,id)
);
CREATE UNIQUE INDEX open_report ON reports(actor,story_id,comment_id) NULLS NOT DISTINCT WHERE NOT resolved;
CREATE TABLE moderation_actions(
 actor text, request_id uuid,report_id uuid NOT NULL REFERENCES reports,
 action text NOT NULL CHECK(action IN ('hide','restore','lock','unlock','dismiss')),
 reason text NOT NULL,expected_actions integer NOT NULL,comment_version integer,seq bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(actor,request_id)
);
CREATE INDEX report_actions ON moderation_actions(report_id,seq);
CREATE TRIGGER preserve_actions BEFORE UPDATE OR DELETE ON moderation_actions FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TABLE locked_threads(story_id text PRIMARY KEY REFERENCES stories);
