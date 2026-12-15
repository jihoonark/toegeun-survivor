// 퇴근서바이벌 랭킹 서버 (시즌 2, 12-08). 클라우드플레어 워커스 + D1 (표는 ../schema.sql)
// 로그인: 비밀번호 없음. 닉네임으로 등록하면 기기 열쇠(token)와 사원증 코드(code)를 준다
//   기기 열쇠: 그 기기에 저장, 요청마다 Authorization: Bearer <token>
//   사원증 코드: 휴대폰을 바꿀 때 새 기기에서 입력하면 같은 사원으로 이어진다
// 조작 막기: 판 시작 때 서버가 출발 도장을 찍고, 끝날 때 걸린 실제 시간·번 돈이 말이 되는지 본다. 랭킹은 서버 장부 기준
// 게임 쪽 숫자(닉네임 규칙, 레벨 경험치, 보상, 공지 목록)는 게임 코드에서 그대로 가져온다 → 바뀌면 서버도 다시 올린다
import { CONFIG } from '../../src/config.js';
import { checkName } from '../../src/systems/Profile.js';
import { UPDATES } from '../../src/data/updates.js';
import { TROPHY_FLOOR, hasTrophy, weekKey, weeklyFloor, monthKey, previousMonthKey } from '../../src/data/challenge.js';

const ORIGINS = ['https://jihoonark.github.io', 'http://localhost:5180', 'http://127.0.0.1:5180'];

// 한 판 검사 기준
const RUN = {
  // 게임 1분이 실제로 몇 ms (17:00→18:00 이 realDuration)
  msPerMinute: CONFIG.clock.realDuration / 60,
  // 실제로 걸린 시간이 게임 시간의 이 비율보다 짧으면 거절 (빨리 감기·조작)
  minTimeRatio: 0.85,
  // 판 시작 뒤 이 시간이 지나면 기록을 안 받는다
  expireMs: 2 * 60 * 60 * 1000,
  // 한 판에 벌 수 있는 최대치 (넉넉하게)
  maxSalary: 60000,
  maxWelfare: 6000,
  // 한 판에 처리할 수 있는 업무 수 최대치 (주간 도전)
  maxTasks: 5000,
  // 다음 판 시작까지 최소 간격(ms)
  minGap: 5000,
};

const BOARDS = { salary: 'salary', welfare: 'welfare', level: 'xp' };
const NOTICE_IDS = new Set(UPDATES.map((u) => u.id));
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    try {
      const res = await route(request, env);
      return json(res.body, res.status, cors);
    } catch (e) {
      return json({ error: '서버 오류' }, 500, cors);
    }
  },
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra } });
}

const ok = (body) => ({ status: 200, body });
const fail = (status, error) => ({ status, body: { error } });

async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};

  // 달이 바뀌었으면 지난달 1~3등 메달·보상부터 나눠 준다 (처음 들어오는 요청이 한 번)
  await ensureAwards(env);

  if (request.method === 'GET' && path === '/') return ok({ name: '퇴근서바이벌 랭킹 서버', week: weekKey(), weeklyFloor: weeklyFloor() });
  if (request.method === 'POST' && path === '/register') return register(env, body);
  if (request.method === 'POST' && path === '/recover') return recover(env, body);
  if (request.method === 'POST' && path === '/signup') return signup(env, body, await auth(env, request));
  if (request.method === 'POST' && path === '/login') return login(env, body);
  if (request.method === 'GET' && path === '/rank') return rank(env, url, await auth(env, request));
  if (request.method === 'GET' && path === '/search') return search(env, url);
  if (request.method === 'GET' && path.startsWith('/user/')) return userPage(env, Number(path.slice(6)));

  // 여기부터는 기기 열쇠가 있어야 한다
  const me = await auth(env, request);
  if (!me) return fail(401, '사원 등록이 필요해요');
  if (request.method === 'GET' && path === '/me') return meInfo(env, me);
  if (request.method === 'POST' && path === '/claim') return claim(env, me);
  if (request.method === 'POST' && path === '/badge') return setBadge(env, me, body);
  if (request.method === 'POST' && path === '/rename') return rename(env, me, body);
  if (request.method === 'POST' && path === '/run/start') return runStart(env, me, body);
  if (request.method === 'POST' && path === '/run/end') return runEnd(env, me, body);
  if (request.method === 'POST' && path === '/attend') return attend(env, me);
  if (request.method === 'POST' && path === '/notice') return notice(env, me, body);
  if (request.method === 'POST' && path === '/logout') return logout(env, request);
  if (request.method === 'GET' && path === '/save') return loadSave(env, me);
  if (request.method === 'POST' && path === '/save') return storeSave(env, me, body);
  return fail(404, '없는 주소');
}

// ---------- 이어하기 저장 (12-09) ----------
// 깬 층·지갑·강화·도감·프로필. 게임이 저장소 글자를 그대로 보내고, 받을 때 게임이 합친다 (systems/CloudSave.js)
const SAVE_KEYS = new Set([
  CONFIG.progress.storageKey,
  CONFIG.benefits.storageKey,
  CONFIG.shop.storageKey,
  CONFIG.collection.storageKey,
  CONFIG.profile.storageKey,
]);
const SAVE_MAX = 64 * 1024;
// 저장한 날 기준으로 며칠치를 따로 보관하는지 (save_backups)
const BACKUP_DAYS = 7;

async function loadSave(env, me) {
  const row = await env.DB.prepare('SELECT data, updated_at FROM saves WHERE user_id = ?').bind(me.id).first();
  return ok({ data: row ? JSON.parse(row.data) : null, updatedAt: row?.updated_at ?? 0 });
}

async function storeSave(env, me, body) {
  const data = body.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, '저장할 것이 없어요');
  const clean = {};
  for (const [k, v] of Object.entries(data)) if (SAVE_KEYS.has(k) && typeof v === 'string') clean[k] = v;
  const text = JSON.stringify(clean);
  if (text.length > SAVE_MAX) return fail(413, '저장이 너무 커요');
  // 옮겨 넣은 기록을 게임이 아직 안 받아 갔으면 덮어쓰지 않는다 (/me 의 pull)
  const pending = await env.DB.prepare('SELECT key FROM meta WHERE key = ?').bind(`pull:${me.id}`).first();
  if (pending) return ok({ updatedAt: 0, pending: true });
  const t = now();
  await env.DB.prepare('INSERT INTO saves (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
    .bind(me.id, text, t)
    .run();
  await afterSave(env, me, clean, text, t);
  return ok({ updatedAt: t });
}

// 저장한 뒤 곁일: 오늘 치 백업, 실적왕 트로피. 여기서 잘못돼도 저장은 이미 끝났으므로 게임에는 성공으로 답한다
async function afterSave(env, me, clean, text, t) {
  try {
    // 오늘 줄은 마지막 저장으로 덮고, 저장한 날이 7일을 넘으면 오래된 날부터 지운다
    // (며칠 쉬어도 마지막 7일치가 남게 날짜가 아니라 저장한 날 수로 센다)
    await env.DB.batch([
      env.DB.prepare('INSERT INTO save_backups (user_id, day, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, day) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
        .bind(me.id, koreaDay(t), text, t),
      env.DB.prepare('DELETE FROM save_backups WHERE user_id = ?1 AND day NOT IN (SELECT day FROM save_backups WHERE user_id = ?1 ORDER BY day DESC LIMIT ?2)').bind(me.id, BACKUP_DAYS),
    ]);
  } catch (e) {
    console.error('저장 백업 실패', e);
  }
  try {
    // 판 기록이 인터넷 끊김 등으로 빠졌어도, 저장에 10층을 깬 것이 있으면 트로피가 붙게 (가장 아래 층을 맞춘다)
    const cleared = JSON.parse(clean[CONFIG.progress.storageKey] ?? '{}').cleared;
    if (!hasTrophy(me.best_floor) && Array.isArray(cleared) && cleared.includes(TROPHY_FLOOR)) {
      await env.DB.prepare('UPDATE users SET best_floor = ? WHERE id = ?').bind(TROPHY_FLOOR, me.id).run();
    }
  } catch (e) {
    console.error('트로피 확인 실패', e);
  }
}

// ---------- 도우미 ----------

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// 사원증 코드 "TG-7K3M-Q9XA"
function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
  return `TG-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

const normalizeCode = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^TG/, '');
const nameKey = (name) => name.toLowerCase().replace(/\s/g, '');
const now = () => Date.now();

// 한국 시각 날짜 "2026-12-08"
function koreaDay(ms = now()) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

const bearer = (request) => {
  const header = request.headers.get('Authorization') ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
};

// 기기 열쇠로 사원 찾기: 이메일 로그인 열쇠(sessions) 먼저, 없으면 예전 닉네임 등록 열쇠(users.token_hash)
async function auth(env, request) {
  const token = bearer(request);
  if (!token) return null;
  const hash = await sha(token);
  const viaSession = await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').bind(hash).first();
  return viaSession ?? env.DB.prepare('SELECT * FROM users WHERE token_hash = ?').bind(hash).first();
}

// ---------- 이메일 계정 (12-10) ----------
// 비밀번호는 PBKDF2(SHA-256, 10만 번) 해시와 소금만 저장한다. 비밀번호 찾기는 없다 (메일 보내는 곳이 없다)
// 5번 연속 틀리면 5분 잠근다
const ACCOUNT = { pwMin: 6, pwMax: 64, emailMax: 80, iterations: 100000, maxFails: 5, lockMs: 5 * 60 * 1000 };
const emailKey = (email) => String(email ?? '').trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function pbkdf2(password, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ACCOUNT.iterations }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function checkAccount(email, password) {
  if (!EMAIL_RE.test(email) || email.length > ACCOUNT.emailMax) return '이메일 주소를 확인해 주세요';
  if (typeof password !== 'string' || password.length < ACCOUNT.pwMin) return `비밀번호는 ${ACCOUNT.pwMin}글자 이상이에요`;
  if (password.length > ACCOUNT.pwMax) return '비밀번호가 너무 길어요';
  return null;
}

async function newSession(env, userId) {
  const token = randomToken();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)').bind(await sha(token), userId, now()).run();
  return token;
}

// 가입. 이미 닉네임으로 등록한 기기(열쇠가 있고 이메일이 없는 사원)면 그 사원에 이메일을 붙인다 → 기록이 그대로 이어진다
async function signup(env, body, me) {
  const email = emailKey(body.email);
  const password = body.password;
  const problem = checkAccount(email, password);
  if (problem) return fail(400, problem);
  const taken = await env.DB.prepare('SELECT id FROM users WHERE email_key = ?').bind(email).first();
  if (taken) return fail(409, '이미 가입한 이메일이에요. 로그인해 주세요');
  const salt = randomToken().slice(0, 32);
  const hash = await pbkdf2(password, salt);
  const t = now();
  let user;
  if (me && !me.email_key) {
    await env.DB.prepare('UPDATE users SET email_key = ?, pw_hash = ?, pw_salt = ?, updated_at = ? WHERE id = ?').bind(email, hash, salt, t, me.id).run();
    user = { ...me, email_key: email };
  } else {
    const name = String(body.name ?? '').trim();
    const nameProblem = checkName(name);
    if (nameProblem) return fail(400, nameProblem);
    const nameTaken = await env.DB.prepare('SELECT id FROM users WHERE name_key = ?').bind(nameKey(name)).first();
    if (nameTaken) return fail(409, '이미 있는 닉네임이에요');
    user = await env.DB.prepare(
      'INSERT INTO users (name, name_key, token_hash, code_hash, test, email_key, pw_hash, pw_salt, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
    )
      .bind(name, nameKey(name), await sha(randomToken()), await sha(normalizeCode(randomCode())), body.test ? 1 : 0, email, hash, salt, t, t)
      .first();
  }
  const token = await newSession(env, user.id);
  return ok({ token, user: publicUser(user, true) });
}

async function login(env, body) {
  const email = emailKey(body.email);
  const password = String(body.password ?? '');
  const user = await env.DB.prepare('SELECT * FROM users WHERE email_key = ?').bind(email).first();
  if (!user?.pw_hash) return fail(401, '이메일이나 비밀번호가 맞지 않아요');
  if (user.locked_until > now()) return fail(429, '여러 번 틀려서 5분 동안 잠겼어요');
  if ((await pbkdf2(password, user.pw_salt)) !== user.pw_hash) {
    const fails = user.fails + 1;
    const lock = fails >= ACCOUNT.maxFails ? now() + ACCOUNT.lockMs : 0;
    await env.DB.prepare('UPDATE users SET fails = ?, locked_until = ? WHERE id = ?').bind(lock ? 0 : fails, lock, user.id).run();
    return fail(401, lock ? '여러 번 틀려서 5분 동안 잠겼어요' : '이메일이나 비밀번호가 맞지 않아요');
  }
  await env.DB.prepare('UPDATE users SET fails = 0, locked_until = 0 WHERE id = ?').bind(user.id).run();
  const token = await newSession(env, user.id);
  return ok({ token, user: publicUser(user, true) });
}

async function logout(env, request) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha(bearer(request))).run();
  return ok({});
}

// 다른 사람이 볼 수 있는 값만
function publicUser(u, mine = false) {
  const out = {
    id: u.id,
    name: u.name,
    salary: u.salary,
    welfare: u.welfare,
    xp: u.xp,
    runs: u.runs,
    clears: u.clears,
    bestFloor: u.best_floor,
    medals: JSON.parse(u.medals || '[]'),
    badge: u.badge ? JSON.parse(u.badge) : null,
  };
  if (mine) {
    out.attendedToday = u.last_attend === koreaDay();
    out.email = u.email_key ?? null;
  }
  return out;
}

// ---------- 등록·이름 ----------

async function register(env, body) {
  const name = String(body.name ?? '').trim();
  const problem = checkName(name);
  if (problem) return fail(400, problem);
  const taken = await env.DB.prepare('SELECT id FROM users WHERE name_key = ?').bind(nameKey(name)).first();
  if (taken) return fail(409, '이미 있는 닉네임이에요');
  const token = randomToken();
  const code = randomCode();
  const t = now();
  const row = await env.DB.prepare(
    'INSERT INTO users (name, name_key, token_hash, code_hash, test, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *',
  )
    .bind(name, nameKey(name), await sha(token), await sha(normalizeCode(code)), body.test ? 1 : 0, t, t)
    .first();
  return ok({ token, code, user: publicUser(row, true) });
}

async function rename(env, me, body) {
  const name = String(body.name ?? '').trim();
  const problem = checkName(name);
  if (problem) return fail(400, problem);
  const taken = await env.DB.prepare('SELECT id FROM users WHERE name_key = ? AND id != ?').bind(nameKey(name), me.id).first();
  if (taken) return fail(409, '이미 있는 닉네임이에요');
  await env.DB.prepare('UPDATE users SET name = ?, name_key = ?, updated_at = ? WHERE id = ?').bind(name, nameKey(name), now(), me.id).run();
  return ok({ user: publicUser({ ...me, name }, true) });
}

// 사원증 코드로 새 기기에 이어 받기: 새 기기 열쇠를 준다 (예전 기기 열쇠는 더는 안 된다)
async function recover(env, body) {
  const key = normalizeCode(body.code);
  if (key.length !== 8) return fail(400, '사원증 코드를 확인해 주세요');
  const user = await env.DB.prepare('SELECT * FROM users WHERE code_hash = ?').bind(await sha(key)).first();
  if (!user) return fail(404, '그런 사원증 코드가 없어요');
  const token = randomToken();
  await env.DB.prepare('UPDATE users SET token_hash = ?, updated_at = ? WHERE id = ?').bind(await sha(token), now(), user.id).run();
  return ok({ token, user: publicUser(user, true) });
}

// ---------- 판 기록 ----------

async function runStart(env, me, body) {
  const floor = Math.floor(Number(body.floor));
  if (!Number.isFinite(floor) || floor < 1 || floor > 15) return fail(400, '층 번호가 이상해요');
  const last = await env.DB.prepare('SELECT started_at FROM runs WHERE user_id = ? ORDER BY started_at DESC LIMIT 1').bind(me.id).first();
  if (last && now() - last.started_at < RUN.minGap) return fail(429, '너무 빨라요');
  const id = randomToken().slice(0, 24);
  await env.DB.prepare('INSERT INTO runs (id, user_id, floor, started_at) VALUES (?, ?, ?, ?)').bind(id, me.id, floor, now()).run();
  return ok({ runId: id });
}

// 칼퇴 경험치: 첫 층(15층) clearXp, 한 층 내려갈 때마다 clearStep 더 (게임 ResultScene 과 같은 식)
function xpFor(floor, clear) {
  const L = CONFIG.level;
  return clear ? L.clearXp + L.clearStep * Math.max(0, 15 - floor) : L.overtimeXp;
}

async function runEnd(env, me, body) {
  const run = await env.DB.prepare('SELECT * FROM runs WHERE id = ? AND user_id = ?').bind(String(body.runId ?? ''), me.id).first();
  if (!run) return fail(404, '없는 판이에요');
  if (run.ended_at) return fail(409, '이미 끝난 판이에요');
  const t = now();
  const clear = body.result === 'clear';
  const minutes = Math.max(0, Math.min(60, Number(body.minutes) || 0));
  const salary = Math.max(0, Math.floor(Number(body.salary) || 0));
  const welfare = Math.max(0, Math.floor(Number(body.welfare) || 0));
  const tasks = Math.max(0, Math.floor(Number(body.tasks) || 0));
  const elapsed = t - run.started_at;

  let rejected = null;
  if (elapsed > RUN.expireMs) rejected = '시간 초과';
  else if (elapsed < minutes * RUN.msPerMinute * RUN.minTimeRatio) rejected = '너무 빠름';
  else if (salary > RUN.maxSalary || welfare > RUN.maxWelfare || tasks > RUN.maxTasks) rejected = '금액 초과';

  const xp = rejected ? 0 : xpFor(run.floor, clear);
  const got = rejected ? { salary: 0, welfare: 0 } : { salary, welfare };
  await env.DB.batch([
    env.DB.prepare('UPDATE runs SET ended_at = ?, result = ?, minutes = ?, salary = ?, welfare = ?, xp = ?, rejected = ? WHERE id = ?').bind(
      t, clear ? 'clear' : 'overtime', minutes, got.salary, got.welfare, xp, rejected, run.id,
    ),
    env.DB.prepare(
      `UPDATE users SET salary = salary + ?, welfare = welfare + ?, xp = xp + ?, runs = runs + 1, clears = clears + ?,
        best_floor = CASE WHEN ? = 1 AND (best_floor IS NULL OR ? < best_floor) THEN ? ELSE best_floor END, updated_at = ? WHERE id = ?`,
    ).bind(got.salary, got.welfare, xp, clear && !rejected ? 1 : 0, clear && !rejected ? 1 : 0, run.floor, run.floor, t, me.id),
    addMonthly(env, me.id, { ...got, xp }),
  ]);
  // 주간 도전: 이번 주 도전 층이면 처리한 업무 수 최고 기록
  let weekly = null;
  if (!rejected && run.floor === weeklyFloor(run.started_at)) {
    const week = weekKey(run.started_at);
    await env.DB.prepare(
      `INSERT INTO weekly (user_id, week, floor, tasks, result) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, week) DO UPDATE SET tasks = excluded.tasks, result = excluded.result WHERE excluded.tasks > weekly.tasks`,
    ).bind(me.id, week, run.floor, tasks, clear ? 'clear' : 'overtime').run();
    weekly = { week, floor: run.floor, tasks };
  }
  return ok({ accepted: !rejected, reason: rejected, xp, ...got, weekly });
}

// 이번 달 기록에 더하기 (매달 1~3등 메달). 보상으로 받은 돈은 넣지 않는다 (1등이 계속 1등 하지 않게)
function addMonthly(env, userId, { salary = 0, welfare = 0, xp = 0 }) {
  return env.DB.prepare(
    `INSERT INTO monthly (user_id, month, salary, welfare, xp) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, month) DO UPDATE SET salary = salary + excluded.salary, welfare = welfare + excluded.welfare, xp = xp + excluded.xp`,
  ).bind(userId, monthKey(), salary, welfare, xp);
}

// ---------- 매달 메달·보상 ----------

let awardedChecked = ''; // 이 서버 조각이 이미 확인한 달 (매 요청마다 표를 읽지 않게)

async function ensureAwards(env) {
  const prev = previousMonthKey();
  if (awardedChecked === prev) return;
  const done = await env.DB.prepare("SELECT value FROM meta WHERE key = 'awarded'").first();
  if (done?.value >= prev) {
    awardedChecked = prev;
    return;
  }
  // 먼저 표시해서 두 요청이 같이 나눠 주지 않게 (awards 표의 UNIQUE 도 한 번 더 막는다)
  await env.DB.prepare("INSERT INTO meta (key, value) VALUES ('awarded', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(prev).run();
  const R = CONFIG.ranking;
  for (const test of [0, 1]) {
    for (const [board, col] of Object.entries(BOARDS)) {
      const { results } = await env.DB.prepare(
        `SELECT m.user_id, m.${col} AS v FROM monthly m JOIN users u ON u.id = m.user_id
         WHERE m.month = ? AND u.test = ? AND m.${col} > 0 ORDER BY m.${col} DESC LIMIT ?`,
      ).bind(prev, test, R.places).all();
      for (let i = 0; i < results.length; i++) {
        const place = i + 1;
        const userId = results[i].user_id;
        const res = await env.DB.prepare('INSERT OR IGNORE INTO awards (user_id, month, board, place, test, reward) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(userId, prev, board, place, test, R.reward)
          .run();
        if (!res.meta.changes) continue;
        const user = await env.DB.prepare('SELECT medals FROM users WHERE id = ?').bind(userId).first();
        const medals = [...JSON.parse(user?.medals || '[]'), { month: prev, board, place }];
        await env.DB.prepare('UPDATE users SET medals = ?, salary = salary + ? WHERE id = ?').bind(JSON.stringify(medals), R.reward, userId).run();
      }
    }
  }
  awardedChecked = prev;
}

// 내 정보 + 아직 게임 지갑에 안 넣은 메달 보상
async function meInfo(env, me) {
  const { results } = await env.DB.prepare('SELECT id, month, board, place, reward FROM awards WHERE user_id = ? AND claimed = 0').bind(me.id).all();
  // 관리자가 서버 저장을 바꿔 넣었으면(예전 기록 옮기기) 한 번 pull: true → 게임이 받아서 합친다 (meta 'pull:<id>')
  const flag = await env.DB.prepare('DELETE FROM meta WHERE key = ? RETURNING key').bind(`pull:${me.id}`).first();
  return ok({ user: publicUser(me, true), awards: results, pull: !!flag });
}

async function claim(env, me) {
  await env.DB.prepare('UPDATE awards SET claimed = 1 WHERE user_id = ? AND claimed = 0').bind(me.id).run();
  return ok({ done: true });
}

// 프로필에 메달 달기 (index: 내 메달 목록 번호, null 이면 떼기)
async function setBadge(env, me, body) {
  const medals = JSON.parse(me.medals || '[]');
  const index = body.index;
  if (index === null || index === undefined) {
    await env.DB.prepare('UPDATE users SET badge = NULL WHERE id = ?').bind(me.id).run();
    return ok({ badge: null });
  }
  const medal = medals[Math.floor(Number(index))];
  if (!medal) return fail(400, '없는 메달이에요');
  await env.DB.prepare('UPDATE users SET badge = ? WHERE id = ?').bind(JSON.stringify(medal), me.id).run();
  return ok({ badge: medal });
}

// ---------- 출석·공지 보상 (서버 장부에도 넣는다) ----------

async function attend(env, me) {
  const today = koreaDay();
  if (me.last_attend === today) return ok({ granted: 0 });
  const amount = CONFIG.attendance.reward;
  const res = await env.DB.prepare('UPDATE users SET last_attend = ?, salary = salary + ?, updated_at = ? WHERE id = ? AND (last_attend IS NULL OR last_attend != ?)')
    .bind(today, amount, now(), me.id, today)
    .run();
  if (res.meta.changes) await addMonthly(env, me.id, { salary: amount }).run();
  return ok({ granted: amount });
}

async function notice(env, me, body) {
  const id = String(body.id ?? '');
  if (!NOTICE_IDS.has(id)) return fail(400, '없는 공지예요');
  const res = await env.DB.prepare('INSERT OR IGNORE INTO notices (user_id, notice_id) VALUES (?, ?)').bind(me.id, id).run();
  if (!res.meta.changes) return ok({ granted: 0 });
  const amount = CONFIG.notice.reward;
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET salary = salary + ?, updated_at = ? WHERE id = ?').bind(amount, now(), me.id),
    addMonthly(env, me.id, { salary: amount }),
  ]);
  return ok({ granted: amount });
}

// ---------- 랭킹·프로필·검색 ----------

// 랭킹 출처: period 'all'(전체 합계) | 'month'(이번 달) , board 'weekly'(이번 주 도전 층 업무 수)
function rankSource(board, period) {
  if (board === 'weekly') return { from: 'weekly w JOIN users u ON u.id = w.user_id', where: 'w.week = ?', key: weekKey(), value: 'w.tasks' };
  const col = BOARDS[board];
  if (period === 'month') return { from: 'monthly m JOIN users u ON u.id = m.user_id', where: `m.month = ? AND m.${col} > 0`, key: monthKey(), value: `m.${col}` };
  return { from: 'users u', where: '1 = 1', key: null, value: `u.${col}` };
}

async function rank(env, url, me) {
  const raw = url.searchParams.get('board');
  const board = raw === 'weekly' || BOARDS[raw] ? raw : 'salary';
  const period = url.searchParams.get('period') === 'month' ? 'month' : 'all';
  const test = url.searchParams.get('test') === '1' ? 1 : 0;
  const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit')) || 30));
  const s = rankSource(board, period);
  const args = (...rest) => (s.key ? [test, s.key, ...rest] : [test, ...rest]);
  const base = `FROM ${s.from} WHERE u.test = ? AND ${s.where}`;
  const { results } = await env.DB.prepare(`SELECT u.*, ${s.value} AS v ${base} ORDER BY v DESC, u.updated_at ASC LIMIT ?`).bind(...args(limit)).all();
  // 같은 값이면 같은 등수
  let place = 0;
  let prev = null;
  const list = results.map((u, i) => {
    if (u.v !== prev) place = i + 1;
    prev = u.v;
    return { place, value: u.v, ...publicUser(u) };
  });
  let mine = null;
  if (me) {
    const row = await env.DB.prepare(`SELECT ${s.value} AS v ${base} AND u.id = ?`).bind(...(s.key ? [me.test, s.key, me.id] : [me.test, me.id])).first();
    const v = row?.v ?? 0;
    const above = row ? await env.DB.prepare(`SELECT COUNT(*) AS n ${base} AND ${s.value} > ?`).bind(...(s.key ? [me.test, s.key, v] : [me.test, v])).first() : null;
    mine = { place: row ? above.n + 1 : null, value: v, ...publicUser(me) };
  }
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n ${base}`).bind(...args()).first();
  return ok({ board, period, list, mine, total: total.n, week: weekKey(), weeklyFloor: weeklyFloor(), month: monthKey() });
}

async function userPage(env, id) {
  if (!Number.isInteger(id) || id < 1) return fail(400, '사원 번호가 이상해요');
  const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!u) return fail(404, '없는 사원이에요');
  const places = {};
  for (const [board, col] of Object.entries(BOARDS)) {
    const above = await env.DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE test = ? AND ${col} > ?`).bind(u.test, u[col]).first();
    places[board] = above.n + 1;
  }
  const month = await env.DB.prepare('SELECT salary, welfare, xp FROM monthly WHERE user_id = ? AND month = ?').bind(id, monthKey()).first();
  const weekly = await env.DB.prepare('SELECT floor, tasks, result FROM weekly WHERE user_id = ? AND week = ?').bind(id, weekKey()).first();
  return ok({ user: publicUser(u), places, month: month ?? { salary: 0, welfare: 0, xp: 0 }, weekly });
}
async function search(env, url) {
  const q = nameKey(String(url.searchParams.get('q') ?? '').trim()).slice(0, 8);
  if (!q) return ok({ list: [] });
  const test = url.searchParams.get('test') === '1' ? 1 : 0;
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const { results } = await env.DB.prepare('SELECT * FROM users WHERE test = ? AND name_key LIKE ? ORDER BY xp DESC LIMIT 20').bind(test, like).all();
  return ok({ list: results.map((u) => publicUser(u)) });
}
