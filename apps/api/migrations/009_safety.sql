CREATE TABLE boundaries(viewer text, subject text, mode text NOT NULL CHECK(mode IN ('mute','block')), PRIMARY KEY(viewer,subject), CHECK(viewer<>subject));
CREATE TABLE sanctions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),report_id uuid UNIQUE NOT NULL REFERENCES reports,subject text NOT NULL, staff text NOT NULL, reason text NOT NULL, issued timestamptz DEFAULT now(),until_at timestamptz,CHECK(subject<>staff));
CREATE INDEX restrictions ON sanctions(subject,until_at);
CREATE TABLE appeals(id uuid PRIMARY KEY REFERENCES sanctions, detail text NOT NULL, filed timestamptz DEFAULT now());
CREATE TABLE appeal_results(id uuid PRIMARY KEY REFERENCES appeals, staff text NOT NULL,lift boolean NOT NULL, reason text NOT NULL, decided timestamptz DEFAULT now());
CREATE TRIGGER preserve_sanctions BEFORE UPDATE OR DELETE ON sanctions FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER preserve_appeals BEFORE UPDATE OR DELETE ON appeals FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER preserve_results BEFORE UPDATE OR DELETE ON appeal_results FOR EACH ROW EXECUTE FUNCTION protect_history();
