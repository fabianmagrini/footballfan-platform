CREATE TABLE editorial_decisions(
 story_id text NOT NULL REFERENCES stories,
 version integer NOT NULL,
 previous_version integer NOT NULL,
 actor text NOT NULL,
 action text NOT NULL CHECK(action IN ('approve','correct','withdraw','withhold')),
 reason text NOT NULL CHECK(length(trim(reason))>0),
 decision_key uuid NOT NULL,
 fingerprint text NOT NULL,
 decided_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(story_id,version),
 UNIQUE(actor,decision_key),
 FOREIGN KEY(story_id,version) REFERENCES story_revisions,
 FOREIGN KEY(story_id,previous_version) REFERENCES story_revisions,
 CHECK(version=previous_version+1)
);
CREATE TRIGGER protect_decisions BEFORE UPDATE OR DELETE ON editorial_decisions FOR EACH ROW EXECUTE FUNCTION protect_history();
