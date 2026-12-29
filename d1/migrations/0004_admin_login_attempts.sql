-- Counts wrong admin passwords per network address (stored as a keyed hash, never the address).
-- Additive: no existing table or row is changed.
CREATE TABLE IF NOT EXISTS admin_login_attempts (
  attempt_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
