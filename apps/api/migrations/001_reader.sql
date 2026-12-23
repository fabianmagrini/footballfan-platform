CREATE TABLE sources (
 id text PRIMARY KEY, publisher text NOT NULL, domain text NOT NULL,
 origin_group text NOT NULL, locale text NOT NULL, owner_name text NOT NULL,
 method text NOT NULL CHECK(method IN ('fixture','rss','atom','api','official')),
 feed_url text, cadence_seconds integer CHECK(cadence_seconds > 0),
 parser_version text NOT NULL, coverage text[] NOT NULL,
 enabled boolean NOT NULL DEFAULT false,
 review_state text NOT NULL DEFAULT 'pending' CHECK(review_state IN ('pending','approved','denied')),
 terms_ref text, reviewed_by text, reviewed_at timestamptz,
 allow_links boolean NOT NULL DEFAULT false, allow_summary boolean NOT NULL DEFAULT false,
 allow_fetch boolean NOT NULL DEFAULT false,
 CHECK(NOT enabled OR (review_state='approved' AND length(trim(coalesce(terms_ref,'')))>0
 AND length(trim(coalesce(reviewed_by,'')))>0 AND reviewed_at IS NOT NULL AND allow_links)),
 CHECK(NOT allow_fetch OR (method <> 'fixture' AND feed_url IS NOT NULL AND cadence_seconds IS NOT NULL))
);
CREATE TABLE source_items (
 id text PRIMARY KEY, source_id text NOT NULL REFERENCES sources,
 canonical_url text NOT NULL, UNIQUE(source_id,canonical_url)
);
CREATE TABLE source_revisions (
 id text PRIMARY KEY, item_id text NOT NULL REFERENCES source_items,
 observed_at timestamptz NOT NULL DEFAULT now(), checksum text NOT NULL,
 UNIQUE(item_id,checksum)
);
CREATE TABLE stories (
 id text PRIMARY KEY, slug text UNIQUE NOT NULL, current_version integer,
 state text NOT NULL DEFAULT 'DISCOVERED' CHECK(state IN
 ('DISCOVERED','CANDIDATE','REVIEW_REQUIRED','READY','PUBLISHED','DEVELOPING','STALE','ARCHIVED','WITHDRAWN'))
);
CREATE TABLE story_revisions (
 story_id text REFERENCES stories, version integer CHECK(version>0),
 material_at timestamptz NOT NULL, body jsonb NOT NULL, support jsonb NOT NULL,
 approved_by text CHECK(length(trim(approved_by))>0), approved_at timestamptz,
 CHECK((approved_by IS NULL)=(approved_at IS NULL)),
 PRIMARY KEY(story_id,version)
);
ALTER TABLE stories ADD FOREIGN KEY(id,current_version) REFERENCES story_revisions(story_id,version);
CREATE TABLE revision_sources (
 story_id text, version integer, position integer CHECK(position>=0),
 revision_id text NOT NULL REFERENCES source_revisions, role text NOT NULL,
 PRIMARY KEY(story_id,version,position), UNIQUE(story_id,version,revision_id),
 FOREIGN KEY(story_id,version) REFERENCES story_revisions
);
CREATE INDEX revision_source_lookup ON revision_sources(revision_id);
CREATE INDEX material_order ON story_revisions(material_at DESC,story_id);
CREATE INDEX visible_stories ON stories(state,id,current_version);
CREATE FUNCTION protect_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'immutable history';
END $$;
CREATE TRIGGER protect_revision BEFORE UPDATE OR DELETE ON story_revisions FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER protect_item BEFORE UPDATE OR DELETE ON source_items FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER protect_observation BEFORE UPDATE OR DELETE ON source_revisions FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE TRIGGER protect_links BEFORE UPDATE OR DELETE ON revision_sources FOR EACH ROW EXECUTE FUNCTION protect_history();
CREATE FUNCTION check_pointer() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.current_version IS NOT NULL AND (NEW.current_version IS NULL OR NEW.current_version < OLD.current_version)
 THEN RAISE EXCEPTION 'revision regression'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER monotonic BEFORE UPDATE ON stories FOR EACH ROW EXECUTE FUNCTION check_pointer();

CREATE FUNCTION protect_published_links() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (SELECT current_version FROM stories WHERE id=NEW.story_id FOR UPDATE) >= NEW.version
 THEN RAISE EXCEPTION 'immutable revision links'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER seal_sources BEFORE INSERT ON revision_sources FOR EACH ROW EXECUTE FUNCTION protect_published_links();
