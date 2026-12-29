CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 2000),
  reply_email TEXT CHECK (length(reply_email) BETWEEN 3 AND 254)
);
