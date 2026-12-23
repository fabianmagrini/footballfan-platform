CREATE TABLE reader_version (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 token uuid NOT NULL DEFAULT gen_random_uuid()
);
INSERT INTO reader_version DEFAULT VALUES;

-- No invalidation for private drafts. The token rolls back with the transaction.
CREATE FUNCTION bump_reader_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE reader_version SET token=gen_random_uuid();
 RETURN NULL;
END $$;
CREATE TRIGGER public_story_changed AFTER UPDATE OF current_version, state, slug ON stories
 FOR EACH ROW WHEN (
 (OLD.state IN ('PUBLISHED','DEVELOPING') OR NEW.state IN ('PUBLISHED','DEVELOPING'))
 AND (OLD.current_version,OLD.state,OLD.slug) IS DISTINCT FROM (NEW.current_version,NEW.state,NEW.slug)
 ) EXECUTE FUNCTION bump_reader_version();
CREATE TRIGGER public_story_added AFTER INSERT ON stories
 FOR EACH ROW WHEN (NEW.state IN ('PUBLISHED','DEVELOPING')) EXECUTE FUNCTION bump_reader_version();
CREATE TRIGGER public_story_removed AFTER DELETE ON stories
 FOR EACH ROW WHEN (OLD.state IN ('PUBLISHED','DEVELOPING')) EXECUTE FUNCTION bump_reader_version();

CREATE FUNCTION refresh_source_readers() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (
 SELECT 1 FROM source_items i JOIN source_revisions o ON o.item_id=i.id
 JOIN revision_sources l ON l.revision_id=o.id
 JOIN stories s ON (s.id,s.current_version)=(l.story_id,l.version)
 WHERE i.source_id=NEW.id AND s.state IN ('PUBLISHED','DEVELOPING')
 ) THEN UPDATE reader_version SET token=gen_random_uuid(); END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER public_source_changed AFTER UPDATE ON sources
 FOR EACH ROW WHEN (
 (OLD.enabled,OLD.review_state,OLD.allow_links,OLD.allow_headline,OLD.allow_summary,OLD.publisher,OLD.method)
 IS DISTINCT FROM
 (NEW.enabled,NEW.review_state,NEW.allow_links,NEW.allow_headline,NEW.allow_summary,NEW.publisher,NEW.method)
 ) EXECUTE FUNCTION refresh_source_readers();
