-- 12-10 이메일 계정: 이미 있는 운영 DB에 한 번만 실행
-- npx wrangler d1 execute toegeun-rank --remote --file migrate_2026-12-10.sql
ALTER TABLE users ADD COLUMN email_key TEXT;
ALTER TABLE users ADD COLUMN pw_hash TEXT;
ALTER TABLE users ADD COLUMN pw_salt TEXT;
ALTER TABLE users ADD COLUMN fails INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN locked_until INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email_key);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);