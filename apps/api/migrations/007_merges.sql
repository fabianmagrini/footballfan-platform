-- Broaden the decision vocabulary without rewriting immutable audit rows.
ALTER TABLE editorial_decisions DROP CONSTRAINT editorial_decisions_action_check,
 ADD CONSTRAINT editorial_decisions_action_check CHECK(action IN ('approve','correct','withdraw','withhold','merge'));
CREATE TABLE story_merges (
 duplicate_id text PRIMARY KEY REFERENCES stories,
 canonical_id text NOT NULL REFERENCES stories,
 canonical_version integer NOT NULL,
 CHECK (duplicate_id <> canonical_id),
 FOREIGN KEY(canonical_id,canonical_version) REFERENCES story_revisions
);
CREATE INDEX canonical_merges ON story_merges(canonical_id);
CREATE TRIGGER preserve_merges BEFORE UPDATE OR DELETE ON story_merges FOR EACH ROW EXECUTE FUNCTION protect_history();
