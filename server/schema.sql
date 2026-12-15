-- 퇴근 서바이버 랭킹 서버 표 (D1). 처음 한 번: npx wrangler d1 execute toegeun-rank --remote --file schema.sql
-- 기기 열쇠(token)와 사원증 코드(code)는 원문이 아니라 해시만 저장한다
-- 12-10부터 이메일+비밀번호 계정: 비밀번호는 PBKDF2 해시와 소금만 저장한다 (원문 없음)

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

-- 3단계 (12-08): 달별 기록(매달 1~3등 메달), 주간 도전 기록, 메달 보상, 서버 메모
CREATE TABLE IF NOT EXISTS monthly (
  user_id INTEGER NOT NULL,
  month TEXT NOT NULL,                -- 한국 시각 "2026-12"
  salary INTEGER NOT NULL DEFAULT 0,
  welfare INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, month)
);
CREATE INDEX IF NOT EXISTS monthly_month ON monthly (month);

CREATE TABLE IF NOT EXISTS weekly (
  user_id INTEGER NOT NULL,
  week TEXT NOT NULL,                 -- 그 주 월요일 "2026-12-07"
  floor INTEGER NOT NULL,
  tasks INTEGER NOT NULL DEFAULT 0,   -- 도전 층에서 처리한 업무 수 최고 기록
  result TEXT,
  PRIMARY KEY (user_id, week)
);
CREATE INDEX IF NOT EXISTS weekly_week ON weekly (week, tasks DESC);

CREATE TABLE IF NOT EXISTS awards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  month TEXT NOT NULL,
  board TEXT NOT NULL,
  place INTEGER NOT NULL,
  test INTEGER NOT NULL DEFAULT 0,
  reward INTEGER NOT NULL DEFAULT 0,
  claimed INTEGER NOT NULL DEFAULT 0, -- 게임 지갑에 넣었으면 1
  UNIQUE (test, month, board, place)
);
CREATE INDEX IF NOT EXISTS awards_user ON awards (user_id, claimed);

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT
);

-- 12-09 이어하기 저장: 깬 층·지갑·강화·도감·프로필을 사원 계정에 (기기·브라우저를 바꿔도 이어진다)
-- data 는 게임이 보낸 JSON 그대로 (게임 저장소 키 → 저장된 글자)
CREATE TABLE IF NOT EXISTS saves (
  user_id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 12-15 저장 백업: 사원마다 저장한 날(한국 시각)의 마지막 기록을 최근 7일치 (되돌리는 법은 restore_save.sql)
CREATE TABLE IF NOT EXISTS save_backups (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,                  -- "2026-12-15"
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);

-- 12-10 이메일 계정 (이미 있는 표에는 아래 ALTER 를 한 번만 실행: migrate_2026-12-10.sql)
-- users 에 email_key(소문자 이메일, 겹치면 안 됨)·pw_hash·pw_salt·fails(연속 틀린 수)·locked_until 을 더한다
-- sessions: 로그인한 기기마다 열쇠 하나 (여러 기기에서 동시에 로그인)
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);