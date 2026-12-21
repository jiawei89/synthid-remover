-- Visitor messages from the contact form: one row per /api/_site/contact
-- submission (backend/api.mjs), payload holds name, email and message.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT NOT NULL
);
