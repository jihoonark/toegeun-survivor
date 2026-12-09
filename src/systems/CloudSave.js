import { CONFIG } from '../config.js';
import { server } from './Server.js';

// 이어하기 저장 (12-09): 깬 층·지갑·강화(가게)·사내 도감·프로필을 사원 계정(랭킹 서버)에 같이 둔다
// - 사원 등록한 사람만. 등록 전에는 지금처럼 이 브라우저에만 남는다
// - 올리기: 타이틀 화면에 올 때마다(판이 끝나거나 가게를 닫으면 타이틀로 돌아온다), 창을 닫거나 숨길 때.
//   바뀐 것이 없으면 안 보낸다. 인터넷이 끊겨 있으면 다음 기회에 보낸다
// - 받기: 사원증 코드로 다른 기기·브라우저에서 이어 받을 때. 서버 것과 이 기기 것을 합쳐서 저장한 뒤 화면을 새로 연다
//   깬 층·도감·다 본 공지는 둘을 합치고, 지갑·가게·근속 경험치는 더 많이 번(earned 합계) 쪽을 따른다
// 서버는 저장소 글자를 그대로 보관만 한다 (server/src/index.js /save)
const KEYS = {
  progress: CONFIG.progress.storageKey,
  wallet: CONFIG.benefits.storageKey,
  shop: CONFIG.shop.storageKey,
  collection: CONFIG.collection.storageKey,
  profile: CONFIG.profile.storageKey,
};

let lastSent = null;
let sending = null;
let state = 'idle'; // idle | saving | saved | offline | moved

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const parse = (text) => {
  try {
    return JSON.parse(text) ?? null;
  } catch {
    return null;
  }
};

function snapshot() {
  const data = {};
  for (const key of Object.values(KEYS)) {
    const v = read(key);
    if (v !== null) data[key] = v;
  }
  return data;
}

const total = (wallet) => Object.values(wallet?.earned ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);

// 서버 것(remote)과 이 기기 것(local)을 합친다. 둘 다 { 저장소 키: 글자 }
export function mergeSaves(remote, local) {
  const r = (k) => parse(remote?.[KEYS[k]]);
  const l = (k) => parse(local?.[KEYS[k]]);
  const out = {};
  const put = (k, v) => v && (out[KEYS[k]] = JSON.stringify(v));

  // 깬 층: 둘 다
  const cleared = [...new Set([...(r('progress')?.cleared ?? []), ...(l('progress')?.cleared ?? [])])];
  put('progress', { cleared });

  // 지갑·가게: 더 많이 번 쪽 (가게는 그 지갑으로 산 것이라 같이 따라간다)
  const remoteRicher = total(r('wallet')) >= total(l('wallet'));
  put('wallet', remoteRicher ? r('wallet') ?? l('wallet') : l('wallet'));
  put('shop', remoteRicher ? r('shop') ?? l('shop') : l('shop') ?? r('shop'));

  // 도감: 종류마다 둘 다 (먼저 본 날짜)
  const rc = r('collection') ?? {};
  const lc = l('collection') ?? {};
  const col = {};
  for (const kind of new Set([...Object.keys(rc), ...Object.keys(lc)])) {
    col[kind] = { ...(lc[kind] ?? {}) };
    for (const [id, day] of Object.entries(rc[kind] ?? {})) if (!col[kind][id] || day < col[kind][id]) col[kind][id] = day;
  }
  if (Object.keys(col).length) put('collection', col);

  // 프로필: 경험치는 큰 쪽, 출석은 최근 쪽, 다 본 공지는 둘 다. 닉네임은 이어 받을 때 서버 이름으로 따로 넣는다
  const rp = r('profile');
  const lp = l('profile');
  if (rp || lp) {
    const a = rp ?? {};
    const b = lp ?? {};
    const attendance = (a.attendance?.last ?? '') >= (b.attendance?.last ?? '') ? a.attendance : b.attendance;
    put('profile', {
      ...b,
      ...a,
      xp: Math.max(Number(a.xp) || 0, Number(b.xp) || 0),
      attendance: attendance ?? b.attendance,
      notices: [...new Set([...(a.notices ?? []), ...(b.notices ?? [])])],
    });
  }
  return out;
}

export const cloudSave = {
  state() {
    return state;
  },

  // 바뀐 것이 있으면 서버에 올린다. force 면 같아도 보낸다
  async upload(force = false) {
    if (!server.registered() || (typeof window !== 'undefined' && window.__simRunning)) return null;
    const data = snapshot();
    const text = JSON.stringify(data);
    if (!force && text === lastSent) return null;
    if (sending) return sending;
    state = 'saving';
    sending = server.saveUpload(data).then((res) => {
      sending = null;
      if (res.error) {
        // 401: 사원증 코드로 다른 기기에 옮겨서 이 기기 열쇠가 더는 안 된다
        state = res.status === 401 ? 'moved' : 'offline';
        return res;
      }
      lastSent = text;
      state = 'saved';
      return res;
    });
    return sending;
  },

  // 사원증 코드로 이어 받은 직후: 서버 저장을 받아 이 기기 것과 합치고, 합친 것을 다시 올린다
  // 돌려주는 값: true 면 바뀐 것이 있어 화면을 새로 열어야 한다
  // name: 서버에 등록된 닉네임 (프로필에 넣는다)
  async pull(name) {
    const res = await server.saveDownload();
    if (res.error || !res.data) return false;
    const merged = mergeSaves(res.data, snapshot());
    const p = parse(merged[KEYS.profile]);
    if (p && name) merged[KEYS.profile] = JSON.stringify({ ...p, name });
    try {
      for (const [key, value] of Object.entries(merged)) localStorage.setItem(key, value);
    } catch {
      return false;
    }
    await this.upload(true);
    return true;
  },

  // 로그아웃: 마지막으로 올린 뒤 이 브라우저의 게임 기록을 지운다 (다음 사람 계정에 섞이지 않게)
  // 올리기에 실패하면 지우지 않고 이유를 돌려준다
  async clearAfterUpload() {
    const res = await this.upload(true);
    if (res?.error) return res.error;
    try {
      for (const key of Object.values(KEYS)) localStorage.removeItem(key);
    } catch {
      // 저장소가 막혀 있으면 지울 것도 없다
    }
    lastSent = null;
    return null;
  },

  // 창을 닫거나 다른 앱으로 갈 때도 올린다 (한 번만 건다)
  watch() {
    if (typeof document === 'undefined' || this.watching) return;
    this.watching = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.upload();
    });
  },
};
