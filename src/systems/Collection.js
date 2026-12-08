import { CONFIG } from '../config.js';
import { FLOORS } from '../data/floors.js';
import { ENEMIES } from '../data/enemies.js';
import { WEAPONS } from '../data/weapons.js';
import { progress } from './Progress.js';

// 사내 도감 기록 (이 기기 localStorage). 만난 몬스터, 얻은 무기·아이템, 진화 힌트·성공
//   kind: 'enemies' | 'weapons' | 'items' | 'hints' | 'evolutions'
// 처음 본 날짜(YYYY-MM-DD)를 남긴다. 시뮬 봇이 도는 동안(window.__simRunning)은 남기지 않는다
const KINDS = ['enemies', 'weapons', 'items', 'hints', 'evolutions'];

function clean(saved) {
  const out = {};
  for (const k of KINDS) out[k] = saved && typeof saved[k] === 'object' && !Array.isArray(saved[k]) ? { ...saved[k] } : {};
  return out;
}

let memory = null;

function load() {
  if (memory) return memory;
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(CONFIG.collection.storageKey));
  } catch {
    saved = null;
  }
  memory = clean(saved);
  if (!saved) seed();
  return memory;
}

// 도감이 생기기 전부터 하던 사람: 이미 깬 층에서 나오는 몬스터·엘리트와 시작 무기는 만난 것으로 채운다
function seed() {
  const day = new Date().toISOString().slice(0, 10);
  const ids = new Set();
  for (const floor of FLOORS) {
    if (!progress.isCleared(floor.id)) continue;
    floor.enemies?.forEach((e) => ids.add(e.id));
    floor.waves?.forEach((w) => w.enemy && ids.add(w.enemy));
    floor.elites?.forEach((e) => ids.add(e.id));
    floor.rules?.forEach((r) => [r.enemy, r.penalty?.enemy].forEach((id) => id && ids.add(id)));
  }
  // 쪼개져 나오는 몬스터까지
  for (const id of [...ids]) {
    let next = ENEMIES.find((e) => e.id === id)?.splitInto;
    while (next) {
      ids.add(next.id);
      next = ENEMIES.find((e) => e.id === next.id)?.splitInto;
    }
  }
  ids.forEach((id) => (memory.enemies[id] = day));
  WEAPONS.filter((w) => w.starter).forEach((w) => (memory.weapons[w.id] = day));
  save();
}

function save() {
  try {
    localStorage.setItem(CONFIG.collection.storageKey, JSON.stringify(memory));
  } catch {
    // 저장소가 막혀 있으면 이번 판만 기억한다
  }
}

export const collection = {
  // 처음이면 true
  see(kind, id) {
    const m = load();
    if (!id || m[kind]?.[id] || (typeof window !== 'undefined' && window.__simRunning)) return false;
    m[kind][id] = new Date().toISOString().slice(0, 10);
    save();
    return true;
  },
  has(kind, id) {
    return Boolean(load()[kind]?.[id]);
  },
  count(kind) {
    return Object.keys(load()[kind] ?? {}).length;
  },
  reload() {
    memory = null;
    return load();
  },
};
