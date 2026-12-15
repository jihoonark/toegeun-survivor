import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { getEnemy } from '../data/enemies.js';
import { getElite } from '../data/elites.js';
import Enemy from '../entities/Enemy.js';
import { ENEMY_ART } from '../art/enemies.js';

// 적 등장: 카메라 화면 바로 바깥에서 몬스터를 꺼낸다. 무엇이 언제 나오는지는 층 데이터(src/data/floors.js)
// - 시간대별 난이도(floor.stages): 시간이 갈수록 자주, 여러 마리씩, 튼튼하고 빠르게
// - 저절로 나오는 몬스터(floor.enemies): from 분이 지나야 나온다
// - 몰려오는 패턴(floor.waves): 정해진 시각에 "전체 회신 폭탄"(빙 둘러) 또는 한쪽에서 줄지어
// - 엘리트(floor.elites): 정해진 시각에 한 마리
// - splitInto 가 있는 몬스터는 처치하면 다음 프레임에 그 자리에서 쪼개져 나온다
//
// 장면 이벤트
//   'mail-bomb'     { count }   전체 회신 폭탄(ring)이 터질 때 (경고 글자에서 쓴다)
//   'wave-warning'  { text }    웨이브에 warning 글자가 있을 때 ("팀장님 등장!", "퇴근 5분 전!")
//   'boss-spawned'  { enemy }   보스가 나왔을 때 (체력 막대에서 쓴다)
//   'elite-spawned' { enemy }   엘리트가 나왔을 때 (체력 막대에서 쓴다)
export default class Spawner {
  constructor(scene, floor) {
    this.scene = scene;
    this.floor = floor;
    this.pool = floor.enemies.map(({ id, weight, from }) => ({ def: getEnemy(id), weight, from: from ?? 0 }));
    this.timeLeft = CONFIG.spawn.firstDelay;
    this.enemies = scene.physics.add.group({ classType: Enemy, maxSize: CONFIG.spawn.maxAlive });
    this.wavesDone = new Set();
    this.splits = [];

    if (CONFIG.enemy.separate) scene.physics.add.collider(this.enemies, this.enemies);
    // 처치 이벤트를 듣는 다른 곳(타격감 등)이 같은 몬스터 오브젝트를 읽은 뒤에 꺼내도록 모아 두었다가 다음 update 에서 꺼낸다
    // 전체 회신 폭탄으로 처치된 것은 쪼개지지 않는다 (한 번에 날려버린다)
    scene.events.on('enemy-killed', ({ enemy, def, x, y }) => {
      if (def.splitInto && !enemy.bombed) this.splits.push({ def: getEnemy(def.splitInto.id), count: def.splitInto.count, x, y });
    });
  }

  // 지금 시각의 난이도: 앞뒤 단계 사이를 부드럽게 잇는다 (batch 는 지난 단계 값)
  difficulty(minutes) {
    const stages = this.floor.stages;
    let i = stages.length - 1;
    while (i > 0 && stages[i].at > minutes) i--;
    const a = stages[i];
    const b = stages[i + 1];
    const t = b ? Phaser.Math.Clamp((minutes - a.at) / (b.at - a.at), 0, 1) : 0;
    const mix = (key) => (b ? Phaser.Math.Linear(a[key], b[key], t) : a[key]);
    return { interval: mix('interval'), batch: a.batch, boost: { hp: mix('hp'), speed: mix('speed') } };
  }

  update(delta, minutes) {
    const level = this.difficulty(minutes);
    this.boost = level.boost;
    this.releaseSplits();

    for (const wave of this.floor.waves) {
      if (minutes < wave.at || this.wavesDone.has(wave)) continue;
      this.wavesDone.add(wave);
      if (wave.warning) this.scene.events.emit('wave-warning', { text: wave.warning });
      if (wave.type === 'ring') this.mailBomb(wave.count, minutes, !wave.warning);
      else if (wave.type === 'line') this.line(wave, minutes);
      else if (wave.type === 'boss') this.boss(getEnemy(wave.enemy));
    }
    for (const entry of this.floor.elites) {
      if (minutes < entry.at || this.wavesDone.has(entry)) continue;
      this.wavesDone.add(entry);
      this.elite(getElite(entry.id));
    }
    this.summons(delta);

    this.timeLeft -= delta;
    if (this.timeLeft > 0) return;
    this.timeLeft += level.interval * CONFIG.spawn.intervalMultiplier;
    const [min, max] = level.batch;
    const count = Phaser.Math.Between(min, max);
    for (let i = 0; i < count; i++) this.spawnOne(minutes);
  }

  releaseSplits() {
    const { strength, duration } = CONFIG.spawn.splitPop;
    for (const { def, count, x, y } of this.splits.splice(0)) {
      for (let i = 0; i < count; i++) {
        // 원래 자리에서 서로 반대 방향으로 튀어 나간다
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        const enemy = this.spawnAt(def, x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
        enemy?.knockback(Math.cos(angle), Math.sin(angle), strength, duration);
      }
    }
  }

  // 지금 나올 수 있는 몬스터 중 하나 (없으면 null: 그번 등장은 건너뛴다)
  pickEnemy(minutes) {
    const pool = this.pool.filter((e) => e.weight > 0 && minutes >= e.from);
    if (pool.length === 0) return null;
    let roll = Math.random() * pool.reduce((sum, e) => sum + e.weight, 0);
    for (const e of pool) {
      roll -= e.weight;
      if (roll < 0) return e.def;
    }
    return pool[pool.length - 1].def;
  }

  spawnAt(def, x, y) {
    const enemy = this.enemies.get();
    if (!enemy) return null; // 최대 수에 도달
    enemy.spawn(def, x, y, this.boost);
    return enemy;
  }

  spawnOne(minutes) {
    const pos = this.offscreenPoint();
    if (!pos) return;
    const def = this.pickEnemy(minutes);
    if (!def) return;
    // group 이 있는 몬스터(포스트잇)는 한 자리에 여러 마리가 붙어서 나온다
    const n = def.group ?? 1;
    const gap = def.groupGap ?? 0;
    for (let i = 0; i < n; i++) this.spawnAt(def, pos.x + ((i % 2) - 0.5) * gap, pos.y + (Math.floor(i / 2) - 0.5) * gap);
  }

  // 보스: 화면 밖에서 나온다
  boss(def) {
    const enemy = this.spawnImportant(def);
    if (enemy) this.scene.events.emit('boss-spawned', { enemy });
  }

  // 엘리트: 경고 글자와 함께 화면 밖에서 나온다
  elite(def) {
    const enemy = this.spawnImportant(def);
    if (!enemy) return;
    this.scene.elites.prepare(enemy);
    this.scene.events.emit('wave-warning', { text: def.warning });
    this.scene.events.emit('elite-spawned', { enemy });
  }

  // 몬스터가 꽉 차 있어도 반드시 나오도록 가장 먼 일반 몬스터 하나를 치운다
  spawnImportant(def) {
    const pos = this.offscreenPoint();
    if (!pos) return null;
    if (this.enemies.countActive(true) >= CONFIG.spawn.maxAlive) {
      const { x, y } = this.scene.player;
      const far = this.enemies
        .getChildren()
        .filter((e) => e.active && !e.def.boss && !e.def.elite)
        .sort((a, b) => Phaser.Math.Distance.Between(b.x, b.y, x, y) - Phaser.Math.Distance.Between(a.x, a.y, x, y))[0];
      far?.remove();
    }
    return this.spawnAt(def, pos.x, pos.y);
  }

  // summon 이 있는 몬스터(보스)는 every 마다 둘레에 부하를 불러낸다
  summons(delta) {
    for (const e of this.enemies.getChildren()) {
      // 단계마다 부르는 몬스터가 바뀌는 보스는 enemy.summon (층 규칙 finalBoss)
      const s = e.active && (e.summon ?? e.def.summon);
      if (!s) continue;
      e.summonLeft -= delta;
      if (e.summonLeft > 0) continue;
      e.summonLeft += s.every;
      e.act?.('summon');
      if (s.line) this.scene.elites?.say(e, s.line);
      const def = getEnemy(s.id);
      const r = CONFIG.spawn.summonRadius;
      for (let i = 0; i < s.count; i++) {
        const angle = (Math.PI * 2 * i) / s.count + Math.random();
        this.spawnAt(def, e.x + Math.cos(angle) * r, e.y + Math.sin(angle) * r);
      }
    }
  }

  // 전체 회신 폭탄: 화면 바로 바깥 원 위에 고르게 늘어놓는다 (사무실 밖으로 나가면 안쪽으로 당긴다)
  // announce 가 false 면 "전체 회신 폭탄!" 대신 웨이브의 warning 글자가 이미 떠 있다
  mailBomb(count, minutes, announce = true) {
    const view = this.scene.cameras.main.worldView;
    const { width: W, height: H } = this.floor.map;
    const { x: px, y: py } = this.scene.player;
    const radius = Math.hypot(view.width, view.height) / 2 + CONFIG.spawn.offscreenMargin;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const x = Phaser.Math.Clamp(px + Math.cos(angle) * radius, 0, W);
      const y = Phaser.Math.Clamp(py + Math.sin(angle) * radius, 0, H);
      const def = this.pickEnemy(minutes);
      if (def) this.spawnAt(def, x, y);
    }
    if (announce) this.scene.events.emit('mail-bomb', { count });
  }

  // 한쪽 변 바깥에서 줄지어 나온다. 변은 사무실 안쪽으로 열린 곳 중에서 고른다
  line({ count, gap, enemy }, minutes) {
    const view = this.scene.cameras.main.worldView;
    const m = CONFIG.spawn.offscreenMargin;
    const { width: W, height: H } = this.floor.map;
    const length = (count - 1) * gap;
    const sides = [];
    if (view.left - m >= 0) sides.push({ x: view.left - m, y: view.centerY, dx: 0, dy: 1 });
    if (view.right + m <= W) sides.push({ x: view.right + m, y: view.centerY, dx: 0, dy: 1 });
    if (view.top - m >= 0) sides.push({ x: view.centerX, y: view.top - m, dx: 1, dy: 0 });
    if (view.bottom + m + ENEMY_ART.size <= H) sides.push({ x: view.centerX, y: view.bottom + m + ENEMY_ART.size, dx: 1, dy: 0 });
    const side = Phaser.Utils.Array.GetRandom(sides);
    if (!side) return;
    const def = enemy ? getEnemy(enemy) : this.pickEnemy(minutes);
    if (!def) return;
    for (let i = 0; i < count; i++) {
      const t = i * gap - length / 2;
      this.spawnAt(def, Phaser.Math.Clamp(side.x + side.dx * t, 0, W), Phaser.Math.Clamp(side.y + side.dy * t, 0, H));
    }
  }

  // 화면 밖이면서 사무실 안인 곳. 화면이 사무실 끝에 붙어 있으면 그쪽 변은 빼고 고른다
  offscreenPoint() {
    const view = this.scene.cameras.main.worldView;
    const m = CONFIG.spawn.offscreenMargin;
    const { width: W, height: H } = this.floor.map;
    const rnd = Phaser.Math.Between;
    // 변을 따라 고르는 범위도 화면 근처로 좁혀 너무 먼 곳에서 나오지 않게 한다
    const x0 = Math.max(0, view.left - m);
    const x1 = Math.min(W, view.right + m);
    const y0 = Math.max(0, view.top - m);
    const y1 = Math.min(H, view.bottom + m);
    // 좌표는 발밑이므로 아래쪽은 몸 높이만큼 더 내려야 머리가 보이지 않는다
    const below = view.bottom + m + ENEMY_ART.size;

    const sides = [];
    if (view.top - m >= 0) sides.push(() => ({ x: rnd(x0, x1), y: view.top - m }));
    if (below <= H) sides.push(() => ({ x: rnd(x0, x1), y: below }));
    if (view.left - m >= 0) sides.push(() => ({ x: view.left - m, y: rnd(y0, y1) }));
    if (view.right + m <= W) sides.push(() => ({ x: view.right + m, y: rnd(y0, y1) }));
    if (sides.length === 0) return null;
    return Phaser.Utils.Array.GetRandom(sides)();
  }
}
