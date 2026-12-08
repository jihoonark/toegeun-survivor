// 퇴근 서바이버 랭킹 서버 (시즌 2, 12-08). 클라우드플레어 워커스 + D1 (표는 ../schema.sql)
// 로그인: 비밀번호 없음. 닉네임으로 등록하면 기기 열쇠(token)와 사원증 코드(code)를 준다
//   기기 열쇠: 그 기기에 저장, 요청마다 Authorization: Bearer <token>
//   사원증 코드: 휴대폰을 바꿀 때 새 기기에서 입력하면 같은 사원으로 이어진다
// 조작 막기: 판 시작 때 서버가 출발 도장을 찍고, 끝날 때 걸린 실제 시간·번 돈이 말이 되는지 본다. 랭킹은 서버 장부 기준
// 게임 쪽 숫자(닉네임 규칙, 레벨 경험치, 보상, 공지 목록)는 게임 코드에서 그대로 가져온다 → 바뀌면 서버도 다시 올린다
import { CONFIG } from '../../src/config.js';
import { checkName } from '../../src/systems/Profile.js';
import { UPDATES } from '../../src/data/updates.js';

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

  if (request.method === 'GET' && path === '/') return ok({ name: '퇴근 서바이버 랭킹 서버' });
  if (request.method === 'POST' && path === '/register') return register(env, body);
  if (request.method === 'POST' && path === '/recover') return recover(env, body);
  if (request.method === 'GET' && path === '/rank') return rank(env, url, await auth(env, request));
  if (request.method === 'GET' && path === '/search') return search(env, url);
  if (request.method === 'GET' && path.startsWith('/user/')) return userPage(env, Number(path.slice(6)));

  // 여기부터는 기기 열쇠가 있어야 한다
  const me = await auth(env, request);
  if (!me) return fail(401, '사원 등록이 필요해요');
  if (request.method === 'GET' && path === '/me') return ok({ user: publicUser(me, true) });
  if (request.method === 'POST' && path === '/rename') return rename(env, me, body);
  if (request.method === 'POST' && path === '/run/start') return runStart(env, me, body);
  if (request.method === 'POST' && path === '/run/end') return runEnd(env, me, body);
  if (request.method === 'POST' && path === '/attend') return attend(env, me);
  if (request.method === 'POST' && path === '/notice') return notice(env, me, body);
  return fail(404, '없는 주소');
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

async function auth(env, request) {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  return env.DB.prepare('SELECT * FROM users WHERE token_hash = ?').bind(await sha(token)).first();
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
    badge: u.badge,
  };
  if (mine) out.attendedToday = u.last_attend === koreaDay();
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
  const elapsed = t - run.started_at;

  let rejected = null;
  if (elapsed > RUN.expireMs) rejected = '시간 초과';
  else if (elapsed < minutes * RUN.msPerMinute * RUN.minTimeRatio) rejected = '너무 빠름';
  else if (salary > RUN.maxSalary || welfare > RUN.maxWelfare) rejected = '금액 초과';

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
  ]);
  return ok({ accepted: !rejected, reason: rejected, xp, ...got });
}

// ---------- 출석·공지 보상 (서버 장부에도 넣는다) ----------

async function attend(env, me) {
  const today = koreaDay();
  if (me.last_attend === today) return ok({ granted: 0 });
  const amount = CONFIG.attendance.reward;
  await env.DB.prepare('UPDATE users SET last_attend = ?, salary = salary + ?, updated_at = ? WHERE id = ? AND (last_attend IS NULL OR last_attend != ?)')
    .bind(today, amount, now(), me.id, today)
    .run();
  return ok({ granted: amount });
}

async function notice(env, me, body) {
  const id = String(body.id ?? '');
  if (!NOTICE_IDS.has(id)) return fail(400, '없는 공지예요');
  const res = await env.DB.prepare('INSERT OR IGNORE INTO notices (user_id, notice_id) VALUES (?, ?)').bind(me.id, id).run();
  if (!res.meta.changes) return ok({ granted: 0 });
  const amount = CONFIG.notice.reward;
  await env.DB.prepare('UPDATE users SET salary = salary + ?, updated_at = ? WHERE id = ?').bind(amount, now(), me.id).run();
  return ok({ granted: amount });
}

// ---------- 랭킹·프로필·검색 ----------

async function rank(env, url, me) {
  const board = BOARDS[url.searchParams.get('board')] ? url.searchParams.get('board') : 'salary';
  const col = BOARDS[board];
  const test = url.searchParams.get('test') === '1' ? 1 : 0;
  const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit')) || 30));
  const { results } = await env.DB.prepare(`SELECT * FROM users WHERE test = ? ORDER BY ${col} DESC, updated_at ASC LIMIT ?`).bind(test, limit).all();
  // 같은 값이면 같은 등수
  let place = 0;
  let prev = null;
  const list = results.map((u, i) => {
    if (u[col] !== prev) place = i + 1;
    prev = u[col];
    return { place, ...publicUser(u) };
  });
  let mine = null;
  if (me) {
    const above = await env.DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE test = ? AND ${col} > ?`).bind(me.test, me[col]).first();
    mine = { place: above.n + 1, ...publicUser(me) };
  }
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE test = ?').bind(test).first();
  return ok({ board, list, mine, total: total.n });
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
  return ok({ user: publicUser(u), places });
}

async function search(env, url) {
  const q = nameKey(String(url.searchParams.get('q') ?? '').trim()).slice(0, 8);
  if (!q) return ok({ list: [] });
  const test = url.searchParams.get('test') === '1' ? 1 : 0;
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const { results } = await env.DB.prepare('SELECT * FROM users WHERE test = ? AND name_key LIKE ? ORDER BY xp DESC LIMIT 20').bind(test, like).all();
  return ok({ list: results.map((u) => publicUser(u)) });
}
