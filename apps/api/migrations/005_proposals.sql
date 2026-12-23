ALTER TABLE sources ADD COLUMN allow_ai boolean NOT NULL DEFAULT false;
CREATE TABLE ai_runs (
 id uuid PRIMARY KEY, story_id text NOT NULL, version integer NOT NULL,
 actor text NOT NULL, request_key uuid NOT NULL, model text NOT NULL, prompt text NOT NULL,
 schema_version text NOT NULL, policy text NOT NULL, input_hash text NOT NULL,
 evidence_refs jsonb NOT NULL, output_hash text, output jsonb, assessment jsonb NOT NULL,
 usage jsonb, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(story_id,version) REFERENCES story_revisions,
 UNIQUE(actor,request_key)
);
CREATE INDEX story_runs ON ai_runs(story_id,version,created_at DESC);
CREATE TABLE ai_reviews (
 run_id uuid PRIMARY KEY REFERENCES ai_runs, actor text NOT NULL,
 verdict text NOT NULL CHECK(verdict IN ('agree','reject')),reason text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_run BEFORE UPDATE OR DELETE ON ai_runs FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER immutable_review BEFORE UPDATE OR DELETE ON ai_reviews FOR EACH ROW EXECUTE FUNCTION protect_history();
