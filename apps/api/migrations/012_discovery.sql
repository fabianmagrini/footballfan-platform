CREATE TABLE follows(actor text,interest text,frequency text NOT NULL CHECK(frequency IN ('all','major','mute')),PRIMARY KEY(actor,interest));
CREATE TRIGGER open_follower BEFORE INSERT ON follows FOR EACH ROW EXECUTE FUNCTION ensure_open_member('actor');
CREATE FUNCTION story_text(document jsonb) RETURNS tsvector LANGUAGE sql IMMUTABLE STRICT AS $$
 SELECT to_tsvector('simple',concat_ws(' ',document->>'headline',document->>'category',
 (SELECT string_agg(x->>'name',' ') FROM jsonb_array_elements(document->'entities') x),
 (SELECT string_agg(x->>'text',' ') FROM jsonb_array_elements(document->'summary') x)))
$$;
CREATE INDEX revision_search ON story_revisions USING gin(story_text(body)) WHERE approved_at IS NOT NULL;
