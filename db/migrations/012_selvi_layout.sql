CREATE TABLE IF NOT EXISTS selvi_layouts (
 user_id UUID PRIMARY KEY REFERENCES belge_account_users(id) ON DELETE CASCADE,
 version INTEGER NOT NULL,
 payload TEXT NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
