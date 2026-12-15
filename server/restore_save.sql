-- 저장 되돌리기 (사람이 요청할 때만). 사원번호와 날짜를 바꿔서 실행한다
-- 1) 남은 날 보기
--    npx wrangler d1 execute toegeun-rank --remote --command "SELECT day, length(data) AS n, updated_at FROM save_backups WHERE user_id = 사원번호 ORDER BY day DESC"
-- 2) 아래 두 줄의 0 과 2026-01-01 을 바꾸고 실행
--    npx wrangler d1 execute toegeun-rank --remote --file restore_save.sql
-- 되돌린 저장은 그 사원이 다음에 엘리베이터를 열 때 받아 간다 (meta pull 표시).
-- 게임은 기기 기록과 합친다: 깬 층·도감은 둘 다, 지갑·가게는 더 많이 번 쪽
UPDATE saves SET data = (SELECT data FROM save_backups WHERE user_id = 0 AND day = '2026-01-01'), updated_at = unixepoch() * 1000
  WHERE user_id = 0 AND EXISTS (SELECT 1 FROM save_backups WHERE user_id = 0 AND day = '2026-01-01');
INSERT OR IGNORE INTO meta (key, value)
  SELECT 'pull:0', '1' WHERE EXISTS (SELECT 1 FROM save_backups WHERE user_id = 0 AND day = '2026-01-01');
