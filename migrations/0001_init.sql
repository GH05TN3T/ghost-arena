-- GHOST ARENA · D1
CREATE TABLE IF NOT EXISTS players (
  identifier  TEXT PRIMARY KEY,
  discord     TEXT,
  name        TEXT NOT NULL DEFAULT '',
  points      INTEGER NOT NULL DEFAULT 0,
  xp          INTEGER NOT NULL DEFAULT 0,
  kills       INTEGER NOT NULL DEFAULT 0,
  deaths      INTEGER NOT NULL DEFAULT 0,
  wins        INTEGER NOT NULL DEFAULT 0,
  losses      INTEGER NOT NULL DEFAULT 0,
  matches     INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  modes       TEXT NOT NULL DEFAULT '{}',
  updated     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS players_points  ON players(points DESC);
CREATE INDEX IF NOT EXISTS players_discord ON players(discord);

CREATE TABLE IF NOT EXISTS live (
  id        INTEGER PRIMARY KEY CHECK (id = 1),
  online    INTEGER NOT NULL DEFAULT 0,
  players   INTEGER NOT NULL DEFAULT 0,
  max       INTEGER NOT NULL DEFAULT 0,
  in_match  INTEGER NOT NULL DEFAULT 0,
  hostname  TEXT NOT NULL DEFAULT '',
  updated   INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO live (id) VALUES (1);

CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  discord       TEXT NOT NULL,
  discord_name  TEXT NOT NULL DEFAULT '',
  pack          TEXT NOT NULL,
  tokens        INTEGER NOT NULL,
  price         TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'pending',
  note          TEXT NOT NULL DEFAULT '',
  created       INTEGER NOT NULL,
  reviewed_by   TEXT,
  reviewed      INTEGER,
  delivered     INTEGER,
  delivered_to  TEXT
);
CREATE INDEX IF NOT EXISTS orders_status  ON orders(status);
CREATE INDEX IF NOT EXISTS orders_discord ON orders(discord);
