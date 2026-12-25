CREATE TABLE closed_accounts(subject_hash text PRIMARY KEY, closed_at timestamptz NOT NULL DEFAULT now());
CREATE FUNCTION ensure_open_member() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(to_jsonb(NEW)->>TG_ARGV[0],1));
 IF EXISTS (SELECT FROM closed_accounts WHERE subject_hash=encode(sha256(convert_to(to_jsonb(NEW)->>TG_ARGV[0],'UTF8')),'hex')) THEN
 RAISE EXCEPTION 'Account closed';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER open_voter BEFORE INSERT ON votes FOR EACH ROW EXECUTE FUNCTION ensure_open_member('user_id');
CREATE TRIGGER open_author BEFORE INSERT ON comments FOR EACH ROW EXECUTE FUNCTION ensure_open_member('user_id');
CREATE TRIGGER open_submitter BEFORE INSERT ON suggestions FOR EACH ROW EXECUTE FUNCTION ensure_open_member('owner_id');
