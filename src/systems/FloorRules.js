import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { getEnemy } from '../data/enemies.js';
import { BENEFITS } from '../data/benefits.js';
import { addText } from './Text.js';
import { s2 } from './View.js';

// 층 특별 규칙 (GAME_SPEC.md 12장 "층 구성"). 층 데이터 rules 의 type 으로 부른다
// 새 규칙은 RULES 에 클래스를 추가하면 된다: new Rule(scene, 데이터 항목), update(delta, minutes, player)
//
// 장면 이벤트
//   'meeting-door'  { room, count }   회의실 문이 열려 몬스터가 쏟아질 때
//   'meeting-stop'  { room }          주인공이 회의실에 들어가 붙잡혔을 때
export const RULES = {
  // 회의실 문이 수시로 열리며 몬스터가 쏟아진다
  // 문이 먼저 번쩍이며 "회의 끝!"이 뜨고, config rooms.doorOpenTime 뒤에 몬스터가 나온다 (피할 틈)
  //   { type: 'meetingDoors', first, every(ms), count: [최소, 최대], enemy,
  //     range(px): 주인공에게서 이 거리 안 회의실만, minDistance(px): 이보다 가까운 문은 열지 않는다 (주인공이 있는 회의실도),
  //     push: { strength(px/초), duration(ms), spread: 부채꼴 벌어짐 } 문 밖으로 튀어 나가는 세기,
  //     inset(px): 문에서 이만큼 안쪽에서 나온다, label: 문 위 글자 }
  meetingDoors: class {
    constructor(scene, rule) {
      this.scene = scene;
      this.rule = rule;
      this.left = rule.first;
    }

    update(delta, _minutes, player) {
      this.left -= delta;
      if (this.left > 0) return;
      this.left += this.rule.every;
      const { rooms } = this.scene;
      const inside = rooms.roomAt(player.x, player.y);
      const near = rooms.rooms.filter((r) => {
        const d = Phaser.Math.Distance.Between(r.door.x, r.door.y, player.x, player.y);
        return r !== inside && d <= this.rule.range && d >= this.rule.minDistance;
      });
      const room = Phaser.Utils.Array.GetRandom(near);
      if (!room) return;
      rooms.openDoor(room, this.rule.label);
      this.scene.time.delayedCall(CONFIG.rooms.doorOpenTime, () => this.release(room));
    }

    release(room) {
      if (this.scene.ended) return;
      const def = getEnemy(this.rule.enemy);
      const count = Phaser.Math.Between(...this.rule.count);
      const { strength, duration, spread: fan } = this.rule.push;
      const inset = this.rule.inset;
      for (let i = 0; i < count; i++) {
        // 문 바로 안쪽에서 나와 문 밖으로 부채꼴로 튀어 나간다
        const spread = (i - (count - 1) / 2) * fan;
        const dx = room.out[0] + (room.out[1] ? spread : 0);
        const dy = room.out[1] + (room.out[0] ? spread : 0);
        const enemy = this.scene.spawner.spawnAt(def, room.door.x - room.out[0] * inset, room.door.y - room.out[1] * inset);
        enemy?.knockback(dx, dy, strength, duration);
      }
      this.scene.events.emit('meeting-door', { room, count });
    }
  },

  // 회의실 안에 들어가면 hold(ms) 동안 못 움직인다 ("회의 중"). 나왔다 다시 들어가면 또 붙잡힌다
  //   { type: 'meetingStop', hold, label }
  meetingStop: class {
    constructor(scene, rule) {
      this.scene = scene;
      this.rule = rule;
      this.inside = null;
    }

    update(_delta, _minutes, player) {
      const room = this.scene.rooms.roomAt(player.x, player.y);
      if (room && room !== this.inside) {
        player.freeze(this.rule.hold, this.rule.label);
        this.scene.events.emit('meeting-stop', { room });
      }
      this.inside = room;
    }
  },
};

// 17:59 최종 보스 (5화 13층): 시계가 at(분)에서 멈추고 보스가 나온다. 보스를 퇴근시켜야 18:00 이 되어 계단이 열린다
//   { type: 'finalBoss', at, enemy, warning, phases: [{ below, line, warning, skill, spawn: { id, count, radius } }], tempo }
//   phases: 보스 체력 비율이 below 아래로 내려가면 그 단계 (기술은 systems/Elites.js SKILLS, 데이터 모양은 data/elites.js skill)
//           summon 이 단계부터 부르는 몬스터 { id, count, every, line } (없으면 그대로)
//           line 말풍선, warning 화면 글자, spawn 단계에 들어갈 때 보스 둘레에 한 번 불러내는 몬스터
//   clearField: true 면 보스가 나올 때 일반 몬스터를 모두 치운다 (보스 기술이 잘 보이게)
//   phaseGuard(ms): 있으면 단계를 건너뛸 만큼 세게 때려도 단계 경계에서 멈추고, 그 시간 동안 피해를 안 받는다 (강한 무기로도 모든 단계를 본다)
//   tempo: 보스가 있는 동안 음악 빠르기 배율
RULES.finalBoss = class {
  constructor(scene, rule) {
    this.scene = scene;
    this.rule = rule;
    this.boss = null;
    this.done = false;
    this.phase = -1;
    scene.events.on('enemy-killed', ({ enemy }) => {
      if (!this.boss || enemy !== this.boss || enemy.spawnId !== this.bossSpawnId) return;
      this.done = true;
      this.boss = null;
      scene.clockHold = null;
      scene.musicBoost = 1;
      scene.skipClockTo(scene.shiftEnd());
    });
  }

  // 다음 단계 경계 아래로는 체력이 안 깎인다 (phaseGuard 가 있을 때만)
  holdPhase() {
    if (!this.rule.phaseGuard) return;
    const next = this.rule.phases[this.phase + 1];
    this.boss.hpFloor = next ? Math.max(1, Math.floor(this.boss.maxHp * next.below)) : 0;
  }

  update(delta, minutes) {
    if (this.done) return;
    const scene = this.scene;
    if (!this.boss) {
      if (minutes < this.rule.at) return;
      scene.clockHold = this.rule.at;
      this.boss = scene.spawner.spawnImportant(getEnemy(this.rule.enemy));
      if (!this.boss) return; // 몬스터가 꽉 찼으면 다음 프레임에 다시
      this.bossSpawnId = this.boss.spawnId;
      if (this.rule.clearField) {
        for (const e of [...scene.enemies.getChildren()]) if (e.active && !e.def.boss && !e.def.elite) e.remove();
      }
      scene.events.emit('boss-spawned', { enemy: this.boss });
      scene.hud.showWarning(this.rule.warning, CONFIG.colors.danger);
      scene.musicBoost = this.rule.tempo ?? 1;
      return;
    }
    if (this.boss.guardLeft > 0) this.boss.guardLeft -= delta;
    const ratio = this.boss.hp / this.boss.maxHp;
    const next = this.rule.phases.findIndex((p, i) => i > this.phase && ratio <= p.below);
    if (next < 0) return;
    this.phase = next;
    const p = this.rule.phases[next];
    this.holdPhase();
    if (next > 0) this.boss.guardLeft = this.rule.phaseGuard ?? 0;
    this.boss.skill = p.skill;
    this.boss.skillLeft = p.skill.first ?? p.skill.every;
    this.boss.cast = null;
    if (p.summon) {
      this.boss.summon = p.summon;
      this.boss.summonLeft = p.summon.every;
    }
    if (p.line) scene.elites.say(this.boss, p.line);
    if (p.warning) scene.hud.showWarning(p.warning, CONFIG.colors.accent);
    if (p.spawn) {
      this.boss.act?.('summon');
      const def = getEnemy(p.spawn.id);
      for (let i = 0; i < p.spawn.count; i++) {
        const a = (i / p.spawn.count) * Math.PI * 2;
        scene.spawner.spawnAt(def, this.boss.x + Math.cos(a) * p.spawn.radius, this.boss.y + Math.sin(a) * p.spawn.radius);
      }
    }
  }
};

// "전화 받으세요" (시즌 2 12층 콜센터): 책상 전화가 수시로 울린다
// 울리는 책상 앞(answerRadius)에 answerTime(ms) 동안 서 있으면 "통화 완료" (경험치 reward.xp), ring(ms) 안에 못 받으면 진상 고객이 튀어나온다
//   { type: 'phoneCalls', first, every(ms), ring(ms), maxRinging, range(px), minDistance(px), answerRadius(px), answerTime(ms),
//     penalty: { enemy, count: [최소, 최대] }, reward: { xp } }
// 장면 이벤트 'phone-ring' { x, y }, 'phone-answered' { x, y }, 'phone-missed' { x, y, count }
RULES.phoneCalls = class {
  constructor(scene, rule) {
    this.scene = scene;
    this.rule = rule;
    this.left = rule.first;
    this.calls = [];
    this.gfx = scene.add.graphics().setDepth(CONFIG.depth.flying - 3);
  }

  update(delta, _minutes, player) {
    const scene = this.scene;
    const r = this.rule;
    this.left -= delta;
    if (this.left <= 0) {
      this.left += r.every;
      if (this.calls.length < r.maxRinging) this.ring(player);
    }
    this.gfx.clear();
    this.calls = this.calls.filter((c) => {
      c.left -= delta;
      const near = Phaser.Math.Distance.Between(player.x, player.y, c.x, c.y + CONFIG.phone.frontY) <= r.answerRadius;
      c.answer = near ? c.answer + delta : Math.max(0, c.answer - delta * 0.5);
      // 남은 시간 고리(빨강) + 받는 중 고리(초록)
      const k = Math.max(0, c.left / r.ring);
      this.gfx.lineStyle(3, 0xe03a3a, 0.9).beginPath().arc(c.x, c.y - CONFIG.phone.ringY, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
      if (c.answer > 0) this.gfx.lineStyle(3, 0x5bd16a, 1).beginPath().arc(c.x, c.y - CONFIG.phone.ringY, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, c.answer / r.answerTime)).strokePath();
      this.gfx.lineStyle(1, 0xfff2c0, 0.5).strokeCircle(c.x, c.y + CONFIG.phone.frontY, r.answerRadius);
      c.label.setPosition(c.x, c.y - CONFIG.phone.ringY - 16 + Math.sin(c.left / 70) * 1.5);
      if (c.answer >= r.answerTime) return this.finish(c, true);
      if (c.left <= 0) return this.finish(c, false);
      return true;
    });
  }

  ring(player) {
    const scene = this.scene;
    const r = this.rule;
    const desks = (scene.deskImages ?? []).filter((d) => {
      const dist = Phaser.Math.Distance.Between(d.x, d.y, player.x, player.y);
      return dist <= r.range && dist >= r.minDistance && !this.calls.some((c) => c.desk === d);
    });
    const desk = Phaser.Utils.Array.GetRandom(desks);
    if (!desk) return;
    const ringingKey = s2(scene, 'desk-ringing');
    if (ringingKey) desk.image.setTexture(ringingKey);
    const label = addText(scene, desk.x, desk.y, '📞 따르릉', { size: CONFIG.ui.smallFontSize, color: CONFIG.colors.accent, stroke: CONFIG.ui.bodyStroke }).setDepth(CONFIG.depth.flying);
    scene.tweens.add({ targets: desk.image, x: desk.x + 0.8, duration: 40, yoyo: true, repeat: -1 });
    this.calls.push({ desk, x: desk.x, y: desk.y, left: r.ring, answer: 0, label });
    scene.juice?.sfx.play('alarm');
    scene.events.emit('phone-ring', { x: desk.x, y: desk.y });
  }

  finish(c, answered) {
    const scene = this.scene;
    const r = this.rule;
    scene.tweens.killTweensOf(c.desk.image);
    c.desk.image.setX(c.desk.x).setTexture(c.desk.key);
    c.label.destroy();
    if (answered) {
      scene.events.emit('xp-gained', { amount: r.reward.xp });
      scene.juice?.popText(c.x, c.y - CONFIG.phone.ringY - 10, '통화 완료!', CONFIG.colors.accent);
      scene.juice?.sfx.play('ping');
      scene.events.emit('phone-answered', { x: c.x, y: c.y });
      return false;
    }
    const def = getEnemy(r.penalty.enemy);
    const count = Phaser.Math.Between(...r.penalty.count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const e = scene.spawner.spawnAt(def, c.x + Math.cos(a) * 6, c.y + CONFIG.phone.frontY + Math.sin(a) * 6);
      e?.knockback(Math.cos(a), Math.sin(a) + 0.5, 140, 260);
    }
    scene.hud?.showWarning('전화 안 받았다! 진상 고객!', CONFIG.colors.danger);
    scene.events.emit('phone-missed', { x: c.x, y: c.y, count });
    return false;
  }
};

// "실적 미달" (시즌 2 11층 실적 그래프): 시계 아래 실적 막대를 몬스터 처치로 채운다
// 마감 시각(checks[].at 분)에 이번 구간 처치 수가 target 이상이면 "목표 달성!" + 혜택(reward), 모자라면 "실적 미달!" + 실적 압박 떼(penalty)
// 마감이 지나면 막대는 0부터 다시 (다음 마감까지)
//   { type: 'salesTarget', checks: [{ at, target }], eliteBonus: 보스·엘리트 처치 한 번에 채우는 칸,
//     reward: [{ benefit: 혜택 id, count }], penalty: { enemy, count, radius(px) 주인공 둘레 이 거리에서 } }
// 장면 이벤트 'sales-check' { index, count, target, ok }
RULES.salesTarget = class {
  constructor(scene, rule) {
    this.scene = scene;
    this.rule = rule;
    this.index = 0;
    this.count = 0;
    this.view = null;
    scene.events.on('enemy-killed', ({ def }) => {
      if (this.index >= rule.checks.length || scene.ended) return;
      this.count += def.boss || def.elite ? rule.eliteBonus : 1;
    });
  }

  // 시계 바로 아래 막대 + 글자 (HUD 가 생긴 뒤에 처음 만든다)
  ensureView() {
    if (this.view || !this.scene.hud) return;
    const S = CONFIG.sales;
    const x = CONFIG.screen.width / 2;
    const fix = (o) => o.setScrollFactor(0).setDepth(CONFIG.depth.hud);
    this.view = {
      gfx: fix(this.scene.add.graphics()),
      label: fix(addText(this.scene, x, S.labelY, '', { size: 10, stroke: CONFIG.ui.bodyStroke })),
    };
    this.scene.hud.toastShift = S.toastShift;
  }

  draw(minutes) {
    const S = CONFIG.sales;
    const { gfx, label } = this.view;
    const x0 = CONFIG.screen.width / 2 - S.width / 2;
    gfx.clear();
    const check = this.rule.checks[this.index];
    if (!check) {
      label.setText('📊 이번 달 실적 마감 끝');
      return;
    }
    // 목표선은 막대의 targetAt 자리, 넘치면 끝까지
    const k = Math.min(1, (this.count / check.target) * S.targetAt);
    const ok = this.count >= check.target;
    gfx.fillStyle(0x1a1420, 0.85).fillRect(x0 - 1, S.y - 1, S.width + 2, S.height + 2);
    gfx.fillStyle(ok ? 0x5bd16a : 0xf0a040, 1).fillRect(x0, S.y, S.width * k, S.height);
    const tx = x0 + S.width * S.targetAt;
    gfx.fillStyle(0xe03a3a, 1).fillRect(tx - 1, S.y - 3, 2, S.height + 6);
    const left = Math.max(0, check.at - minutes);
    const clock = `17:${String(Math.floor(check.at)).padStart(2, '0')}`;
    label.setText(`📊 실적 ${this.count}/${check.target} · ${clock} 마감${left < 3 ? '!' : ''}`);
    label.setColor(ok ? CONFIG.colors.accent : left < 3 ? CONFIG.colors.danger : CONFIG.colors.text);
  }

  update(_delta, minutes, player) {
    this.ensureView();
    if (!this.view) return;
    const check = this.rule.checks[this.index];
    if (check && minutes >= check.at) this.settle(check, player);
    this.draw(minutes);
  }

  settle(check, player) {
    const scene = this.scene;
    const r = this.rule;
    const ok = this.count >= check.target;
    scene.events.emit('sales-check', { index: this.index, count: this.count, target: check.target, ok });
    if (ok) {
      scene.hud.showWarning('🎉 목표 달성!', CONFIG.colors.accent);
      scene.juice?.sfx.play('levelUp');
      for (const { benefit, count } of r.reward) {
        const def = BENEFITS.find((b) => b.id === benefit);
        for (let i = 0; i < count; i++) scene.benefits.drop(def, player.x, player.y - 10, CONFIG.pickup.bossScatter);
      }
    } else {
      scene.hud.showWarning('📉 실적 미달! 실적 압박 몰려온다', CONFIG.colors.danger, CONFIG.ui.bodyFontSize);
      scene.juice?.sfx.play('alarm');
      const def = getEnemy(r.penalty.enemy);
      const { width: W, height: H } = scene.floor.map;
      for (let i = 0; i < r.penalty.count; i++) {
        const a = (i / r.penalty.count) * Math.PI * 2;
        scene.spawner.spawnAt(def, Phaser.Math.Clamp(player.x + Math.cos(a) * r.penalty.radius, 8, W - 8), Phaser.Math.Clamp(player.y + Math.sin(a) * r.penalty.radius, 8, H - 8));
      }
    }
    this.index++;
    this.count = 0;
  }
};

export default class FloorRules {
  constructor(scene, floor) {
    this.rules = floor.rules.map((rule) => {
      const Rule = RULES[rule.type];
      if (!Rule) throw new Error(`알 수 없는 층 규칙: ${rule.type}`);
      return new Rule(scene, rule);
    });
  }

  update(delta, minutes, player) {
    for (const rule of this.rules) rule.update(delta, minutes, player);
  }
}
