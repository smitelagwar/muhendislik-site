CREATE TABLE tour_sessions (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES belge_account_users(id) ON DELETE CASCADE,
 title text NOT NULL,
 imported_at timestamptz,
 import_id uuid,
 UNIQUE(owner_id,import_id),
 state text NOT NULL CHECK(state IN ('live','closed')),
 scene_version text NOT NULL,
 scope jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 0,
 host_epoch integer NOT NULL DEFAULT 1,
 host_hash text,
 encrypted_document text NOT NULL,
 started_at timestamptz NOT NULL,
 ended_at timestamptz,
 review_policy text NOT NULL DEFAULT 'private' CHECK(review_policy IN ('private','places','free')),
 CHECK ((state='closed')=(ended_at IS NOT NULL))
);
CREATE INDEX tour_owner ON tour_sessions(owner_id);
CREATE TABLE tour_invites (
 id uuid PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES tour_sessions ON DELETE CASCADE,
 token_hash text UNIQUE NOT NULL,
 expires_at timestamptz NOT NULL,
 claimed_by uuid REFERENCES belge_account_users(id) ON DELETE CASCADE,
 claimed_at timestamptz,
 revoked_at timestamptz
);
CREATE TABLE tour_members (
 session_id uuid REFERENCES tour_sessions ON DELETE CASCADE,
 user_id uuid REFERENCES belge_account_users(id) ON DELETE CASCADE,
 role text NOT NULL DEFAULT 'viewer' CHECK(role='viewer'),
 review_access boolean NOT NULL DEFAULT false,
 revoked_at timestamptz,
 PRIMARY KEY(session_id,user_id)
);
CREATE TABLE tour_operations (
 session_id uuid REFERENCES tour_sessions ON DELETE CASCADE,
 operation_id uuid,
 revision integer NOT NULL,
 result jsonb NOT NULL,
 PRIMARY KEY(session_id,operation_id), UNIQUE(session_id,revision)
);
CREATE FUNCTION lock_closed_tour() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.state='closed' AND (to_jsonb(NEW)-'review_policy') IS DISTINCT FROM (to_jsonb(OLD)-'review_policy') THEN
   RAISE EXCEPTION 'closed';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER tour_lock BEFORE UPDATE ON tour_sessions FOR EACH ROW EXECUTE FUNCTION lock_closed_tour();

ALTER TABLE tour_members ADD COLUMN muted boolean NOT NULL DEFAULT false;
CREATE TABLE tour_peers (
 id uuid PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES tour_sessions ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES belge_account_users(id) ON DELETE CASCADE,
 epoch integer NOT NULL,
 token_hash text NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '25 seconds',
 signals jsonb NOT NULL DEFAULT '{}',
 fallback text
);
CREATE INDEX tour_peer_session ON tour_peers(session_id,epoch);
CREATE INDEX tour_peer_expiry ON tour_peers(expires_at);
CREATE FUNCTION clear_tour_peers() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='tour_sessions' THEN
   DELETE FROM tour_peers WHERE session_id=NEW.id;
 ELSE
   DELETE FROM tour_peers WHERE session_id=NEW.session_id AND user_id=NEW.user_id;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER tour_peer_epoch AFTER UPDATE OF state,host_epoch ON tour_sessions
 FOR EACH ROW WHEN (OLD.state<>NEW.state OR OLD.host_epoch<>NEW.host_epoch) EXECUTE FUNCTION clear_tour_peers();
CREATE TRIGGER tour_peer_revoke AFTER UPDATE OF revoked_at ON tour_members
 FOR EACH ROW WHEN (NEW.revoked_at IS NOT NULL) EXECUTE FUNCTION clear_tour_peers();
