-- 퇴근 서바이버 랭킹 서버 표 (D1). 처음 한 번: npx wrangler d1 execute toegeun-rank --remote --file schema.sql
-- 비밀번호·이메일은 받지 않는다. 기기 열쇠(token)와 사원증 코드(code)는 원문이 아니라 해시만 저장한다

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,      -- 같은 닉네임 막기 (소문자, 띄어쓰기 없앰)
  token_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE,
  salary INTEGER NOT NULL DEFAULT 0,  -- 번 연봉 합계 (랭킹 "돈")
  welfare INTEGER NOT NULL DEFAULT 0, -- 번 복지포인트 합계
  xp INTEGER NOT NULL DEFAULT 0,      -- 근속 경험치 (랭킹 "레벨")
  runs INTEGER NOT NULL DEFAULT 0,
  clears INTEGER NOT NULL DEFAULT 0,
  best_floor INTEGER,                 -- 가장 아래까지 클리어한 층
  last_attend TEXT,                   -- 마지막 출석 날짜 (한국 시각)
  medals TEXT NOT NULL DEFAULT '[]',  -- 3단계: 받은 메달
  badge TEXT,                         -- 3단계: 프로필에 단 메달
  test INTEGER NOT NULL DEFAULT 0,    -- 개발 서버에서 만든 시험 사원 (랭킹에서 뺀다)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS users_token ON users (token_hash);
CREATE INDEX IF NOT EXISTS users_salary ON users (test, salary DESC);
CREATE INDEX IF NOT EXISTS users_welfare ON users (test, welfare DESC);
CREATE INDEX IF NOT EXISTS users_xp ON users (test, xp DESC);

-- 판 기록: 시작할 때 서버가 출발 도장(started_at)을 찍고, 끝날 때 한 번만 받는다
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  floor INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  result TEXT,
  minutes REAL,
  salary INTEGER,
  welfare INTEGER,
  xp INTEGER,
  rejected TEXT                       -- 말이 안 되는 기록이면 이유 (랭킹에 안 넣음)
);
CREATE INDEX IF NOT EXISTS runs_user ON runs (user_id, started_at DESC);

-- 다 본 업데이트 공지 (공지마다 보상 한 번)
CREATE TABLE IF NOT EXISTS notices (
  user_id INTEGER NOT NULL,
  notice_id TEXT NOT NULL,
  PRIMARY KEY (user_id, notice_id)
);
