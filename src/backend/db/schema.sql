
CREATE TABLE IF NOT EXISTS users (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  email        TEXT NOT NULL UNIQUE,
  role         TEXT NOT NULL CHECK (role IN ('CREATOR', 'APPROVER')),
  avatar_color TEXT NOT NULL DEFAULT '#1A1A1A'
);

CREATE TABLE IF NOT EXISTS markets (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS launches (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  launch_date TEXT NOT NULL,                       -- YYYY-MM-DD
  market      TEXT NOT NULL REFERENCES markets(code),
  status      TEXT NOT NULL DEFAULT 'DRAFT'
                CHECK (status IN ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED')),
  owner_id    TEXT NOT NULL REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assets (
  id         TEXT PRIMARY KEY,
  launch_id  TEXT NOT NULL REFERENCES launches(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('IMAGE', 'VIDEO', 'DOC', 'LINK')),
  url        TEXT NOT NULL,
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append-only: every transition is a historical fact. Never UPDATE or DELETE.
-- `launches.status` is the projection of this table's last row (INV-1).
CREATE TABLE IF NOT EXISTS status_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  launch_id   TEXT NOT NULL REFERENCES launches(id) ON DELETE CASCADE,
  from_status TEXT,                                -- NULL on creation
  to_status   TEXT NOT NULL,
  action      TEXT,                                -- submit | approve | reject | publish
  actor_id    TEXT NOT NULL REFERENCES users(id),
  comment     TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_launches_date   ON launches(launch_date);
CREATE INDEX IF NOT EXISTS idx_launches_status ON launches(status);
CREATE INDEX IF NOT EXISTS idx_launches_market ON launches(market);
CREATE INDEX IF NOT EXISTS idx_launches_owner  ON launches(owner_id);
CREATE INDEX IF NOT EXISTS idx_assets_launch   ON assets(launch_id);
CREATE INDEX IF NOT EXISTS idx_history_launch  ON status_history(launch_id, id DESC);
