CREATE TABLE suggestion_decisions(id uuid PRIMARY KEY, staff text NOT NULL, outcome text NOT NULL CHECK(outcome IN ('accepted','declined')),reason text NOT NULL,decided timestamptz NOT NULL DEFAULT now());
CREATE TRIGGER preserve_decisions BEFORE UPDATE OR DELETE ON suggestion_decisions FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE INDEX triage_order ON suggestions(created_at,id);
