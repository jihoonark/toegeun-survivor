import { CONFIG } from '../config.js';

// 내 프로필 저장 (시즌 2, 12-08): 닉네임, 근속 레벨·경험치, 출석, 다 본 업데이트 공지
// 이 브라우저(localStorage)에 남긴다 (Wallet.js 와 같은 방식). 나중에 랭킹 서버가 생기면 여기 값을 보낸다
// 저장이 막힌 브라우저에서도 게임은 돌아가고, 그 실행 동안만 기억한다

let memory = null;

const int = (v) => Math.max(0, Math.floor(Number(v) || 0));

function clean(saved) {
  return {
    name: typeof saved?.name === 'string' ? saved.name : '',
    xp: int(saved?.xp),
    attendance: {
      last: typeof saved?.attendance?.last === 'string' ? saved.attendance.last : '',
      days: Array.isArray(saved?.attendance?.days) ? saved.attendance.days.filter((d) => typeof d === 'string').slice(-62) : [],
      streak: int(saved?.attendance?.streak),
    },
    notices: Array.isArray(saved?.notices) ? saved.notices.filter((n) => typeof n === 'string') : [],
  };
}

function load() {
  if (memory) return memory;
  try {
    memory = clean(JSON.parse(localStorage.getItem(CONFIG.profile.storageKey)));
  } catch {
    memory = clean(null);
  }
  return memory;
}

function save() {
  try {
    localStorage.setItem(CONFIG.profile.storageKey, JSON.stringify(memory));
  } catch {
    // 저장소를 못 쓰면 이번 실행 동안만 기억한다
  }
}

// 이 기기 시각 기준 날짜 "2026-12-08"
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// 레벨 n → n+1 에 필요한 경험치
export function xpToNext(level) {
  const L = CONFIG.level;
  return L.firstNeed + L.needStep * (level - 1);
}

// 경험치 합계 → 레벨 (랭킹·프로필에서 남의 레벨을 셀 때)
export function levelOfXp(xp) {
  let level = 1;
  let rest = Math.max(0, Number(xp) || 0);
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  return level;
}

// 닉네임 검사: 문제가 없으면 null, 있으면 이유 글
export function checkName(raw) {
  const N = CONFIG.profile.name;
  const name = String(raw ?? '').trim();
  const length = [...name].length;
  if (length < N.min) return `${N.min}글자 이상 적어 주세요`;
  if (length > N.max) return `${N.max}글자까지만 쓸 수 있어요`;
  if (!N.allowed.test(name)) return '한글·영어·숫자만 쓸 수 있어요';
  const flat = name.toLowerCase().replace(/\s/g, '');
  if (N.banned.some((w) => flat.includes(w))) return '쓸 수 없는 낱말이 들어 있어요';
  return null;
}

export const profile = {
  reload() {
    memory = null;
  },

  name() {
    return load().name;
  },

  setName(raw) {
    const name = String(raw ?? '').trim();
    if (checkName(name)) return false;
    load().name = name;
    save();
    return true;
  },

  // 지금 레벨과 그 레벨 안에서 모은 경험치 { level, xp, need, total }
  level() {
    let level = 1;
    let rest = load().xp;
    while (rest >= xpToNext(level)) {
      rest -= xpToNext(level);
      level++;
    }
    return { level, xp: rest, need: xpToNext(level), total: load().xp };
  },

  // 경험치 더하기. { before, after, gained } (레벨이 올랐으면 after.level > before.level)
  addXp(amount) {
    const before = this.level();
    load().xp += int(amount);
    save();
    return { before, after: this.level(), gained: int(amount) };
  },

  // 오늘 출석을 아직 안 했으면 도장을 찍고 { streak, monthCount, days } 를 돌려준다. 이미 했으면 null
  checkIn(date = new Date()) {
    const a = load().attendance;
    const today = dayKey(date);
    if (a.last === today) return null;
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    a.streak = a.last === dayKey(yesterday) ? a.streak + 1 : 1;
    a.last = today;
    a.days = [...a.days, today].slice(-62);
    save();
    return this.attendance(date);
  },

  attendance(date = new Date()) {
    const a = load().attendance;
    const month = dayKey(date).slice(0, 7);
    return { streak: a.streak, monthCount: a.days.filter((d) => d.startsWith(month)).length, days: [...a.days], today: a.last === dayKey(date) };
  },

  noticeSeen(id) {
    return load().notices.includes(id);
  },

  markNoticeSeen(id) {
    const data = load();
    if (data.notices.includes(id)) return false;
    data.notices.push(id);
    save();
    return true;
  },
};
