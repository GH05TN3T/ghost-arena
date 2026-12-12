-- Ajustes (ej. id del mensaje de la tienda en Discord)
CREATE TABLE IF NOT EXISTS settings (
  key     TEXT PRIMARY KEY,
  value   TEXT NOT NULL DEFAULT '',
  updated INTEGER NOT NULL DEFAULT 0
);
