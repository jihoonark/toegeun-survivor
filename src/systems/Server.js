import { CONFIG } from '../config.js';

// 랭킹 서버와 이야기하는 곳 (시즌 2, 12-08, 서버 코드는 server/src/index.js)
// - 기기 열쇠(token)·사원증 코드(code)·사원 번호(id)를 이 브라우저(localStorage)에 남긴다
// - 서버가 안 되거나 인터넷이 끊겨도 게임은 그대로 돌아간다 (실패하면 { error } 를 돌려줄 뿐)
// - 개발 서버(npm run dev)에서 만든 사원은 "시험 사원"으로 표시되어 진짜 랭킹에 안 나온다
// - 자동 시험 봇이 도는 동안(window.__simRunning)은 기록을 보내지 않는다

const TEST = import.meta.env.DEV;
let memory = null;

function load() {
  if (memory) return memory;
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.server.storageKey));
    memory = saved?.token ? { id: saved.id, token: saved.token, code: saved.code ?? '', email: saved.email ?? '' } : {};
  } catch {
    memory = {};
  }
  return memory;
}

function save(account) {
  memory = account;
  try {
    localStorage.setItem(CONFIG.server.storageKey, JSON.stringify(account));
  } catch {
    // 저장소를 못 쓰면 이번 실행 동안만
  }
}

async function call(method, path, body) {
  if (typeof window !== 'undefined' && window.__simRunning) return { error: '시험 중' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.server.timeout);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (load().token) headers.Authorization = `Bearer ${load().token}`;
    const res = await fetch(CONFIG.server.url + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error ?? '서버에 연결하지 못했어요', status: res.status };
    return data;
  } catch {
    return { error: '서버에 연결하지 못했어요 (인터넷 확인)', offline: true };
  } finally {
    clearTimeout(timer);
  }
}

export const server = {
  isTest: TEST,

  registered() {
    return !!load().token;
  },

  code() {
    return load().code ?? '';
  },

  id() {
    return load().id ?? null;
  },

  // 이메일 계정으로 로그인했으면 그 이메일 (닉네임만 등록한 예전 기기면 '')
  email() {
    return load().email ?? '';
  },

  // 서버에 없는 사원(서버 기록을 지웠을 때)의 기기 열쇠를 버린다 → 다시 가입·로그인할 수 있다
  forget() {
    save({});
  },

  // 이메일 가입 (12-10). 닉네임으로 등록한 기기면 서버가 그 사원에 이메일을 붙인다
  async signup({ email, password, name }) {
    const res = await call('POST', '/signup', { email, password, name, test: TEST ? 1 : 0 });
    if (!res.error) save({ id: res.user.id, token: res.token, code: '', email: res.user.email });
    return res;
  },

  async login({ email, password }) {
    const res = await call('POST', '/login', { email, password });
    if (!res.error) save({ id: res.user.id, token: res.token, code: '', email: res.user.email });
    return res;
  },

  async logout() {
    const res = await call('POST', '/logout');
    if (!res.error) save({});
    return res;
  },

  // 내 정보를 받아 이메일을 맞춰 둔다 (다른 기기에서 가입했을 수도 있다)
  rememberEmail(email) {
    if (load().token && email && load().email !== email) save({ ...load(), email });
  },

  async register(name) {
    const res = await call('POST', '/register', { name, test: TEST ? 1 : 0 });
    if (!res.error) save({ id: res.user.id, token: res.token, code: res.code });
    return res;
  },

  async rename(name) {
    return call('POST', '/rename', { name });
  },

  // 사원증 코드로 이어 받기. 성공하면 { user } (user.name 이 닉네임)
  async recover(code) {
    const res = await call('POST', '/recover', { code });
    if (!res.error) save({ id: res.user.id, token: res.token, code: String(code).toUpperCase().trim() });
    return res;
  },

  async me() {
    if (!this.registered()) return { error: '등록 전' };
    return call('GET', '/me');
  },

  // 판 시작: 서버 출발 도장. 등록 안 했으면 null
  async runStart(floor) {
    if (!this.registered()) return null;
    const res = await call('POST', '/run/start', { floor });
    return res.error ? null : res.runId;
  },

  // 판 끝: runIdPromise 는 runStart 가 돌려준 것
  async runEnd(runIdPromise, { result, minutes, salary, welfare, tasks }) {
    const runId = await runIdPromise;
    if (!runId) return null;
    return call('POST', '/run/end', { runId, result, minutes, salary, welfare, tasks });
  },

  async attend() {
    if (!this.registered()) return null;
    return call('POST', '/attend');
  },

  async notice(id) {
    if (!this.registered()) return null;
    return call('POST', '/notice', { id });
  },

  // board: salary | welfare | level | weekly, period: month | all
  async rank(board, period = 'month') {
    return call('GET', `/rank?board=${encodeURIComponent(board)}&period=${period}&limit=${CONFIG.rankPanel.rows}${TEST ? '&test=1' : ''}`);
  },

  // 아직 게임 지갑에 안 넣은 메달 보상을 받았다고 서버에 알림
  async claim() {
    return call('POST', '/claim');
  },

  // 프로필에 메달 달기 (index: 내 메달 번호, null 이면 떼기)
  async setBadge(index) {
    return call('POST', '/badge', { index });
  },

  // 이어하기 저장 (systems/CloudSave.js): data = { 저장소 키: 글자 }
  async saveUpload(data) {
    return call('POST', '/save', { data });
  },

  async saveDownload() {
    return call('GET', '/save');
  },

  async search(q) {
    return call('GET', `/search?q=${encodeURIComponent(q)}${TEST ? '&test=1' : ''}`);
  },

  async user(id) {
    return call('GET', `/user/${Number(id)}`);
  },
};
