-- Avatar y nombre de Discord de cada jugador (para los rankings)
CREATE TABLE IF NOT EXISTS discord_users (
  id       TEXT PRIMARY KEY,
  username TEXT NOT NULL DEFAULT '',
  avatar   TEXT NOT NULL DEFAULT '',
  updated  INTEGER NOT NULL DEFAULT 0
);
