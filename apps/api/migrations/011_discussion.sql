CREATE TABLE account_limits(actor text, bucket text, started timestamptz NOT NULL, used integer NOT NULL, PRIMARY KEY(actor,bucket));
CREATE TABLE rank_events(story_id text PRIMARY KEY REFERENCES stories, queued timestamptz NOT NULL DEFAULT now());
CREATE INDEX rank_pending ON rank_events(queued);
CREATE TABLE discussion_rank(story_id text PRIMARY KEY REFERENCES stories, contributors int NOT NULL, voters int NOT NULL, burst boolean NOT NULL, latest timestamptz, computed timestamptz NOT NULL DEFAULT now());
CREATE FUNCTION queue_rank() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO rank_events(story_id) VALUES(coalesce(NEW.story_id,OLD.story_id))
 ON CONFLICT(story_id) DO UPDATE SET queued=rank_events.queued;
 RETURN NULL;
END $$;
CREATE TRIGGER vote_rank AFTER INSERT OR DELETE ON votes FOR EACH ROW EXECUTE FUNCTION queue_rank();
CREATE TRIGGER comment_rank AFTER INSERT OR UPDATE OF hidden,user_id OR DELETE ON comments FOR EACH ROW EXECUTE FUNCTION queue_rank();
INSERT INTO rank_events(story_id) SELECT story_id FROM votes UNION SELECT story_id FROM comments;
CREATE INDEX vote_arrival ON votes(story_id,created_at);
