-- 12-15 저장 백업 표: 운영 DB에 한 번 (서버를 올리기 전에 먼저)
-- npx wrangler d1 execute toegeun-rank --remote --file migrate_2026-12-15.sql
CREATE TABLE IF NOT EXISTS save_backups (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
-- 지금 저장을 첫 백업으로 (마지막으로 저장한 날짜 줄)
INSERT OR IGNORE INTO save_backups (user_id, day, data, updated_at)
  SELECT user_id, strftime('%Y-%m-%d', updated_at / 1000 + 9 * 3600, 'unixepoch'), data, updated_at FROM saves;
