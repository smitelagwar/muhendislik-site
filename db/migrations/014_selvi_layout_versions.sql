ALTER TABLE selvi_layouts ADD COLUMN IF NOT EXISTS last_room_id INTEGER;

CREATE TABLE IF NOT EXISTS selvi_layout_versions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES belge_account_users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  scene_version TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('named', 'recovery')),
  last_room_id INTEGER,
  change_count INTEGER NOT NULL DEFAULT 0,
  payload TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS selvi_layout_versions_user_project_idx
  ON selvi_layout_versions(user_id, project_id, created_at DESC);
