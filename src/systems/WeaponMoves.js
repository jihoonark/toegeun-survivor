import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { artScale } from './View.js';
import { projectileTexture } from '../art/projectiles.js';

// 시즌 2 동작 무기 (무기 데이터 kind). Combat 이 쿨다운이 차면 trigger 를 부른다
//   sweep (사원증 줄 휘두르기): 주인공 둘레를 크게 돌며 지나가는 몬스터를 맞히고 멀리 튕긴다. 호 모양 잔상
//   beam  (레이저 안경): 안경이 번쩍(예고) → 가장 가까운 적 쪽으로 굵은 빛줄기가 일직선으로 뚫는다
// 화려함 수치는 config weaponMoves
export default class WeaponMoves {
  constructor(scene, combat) {
    this.scene = scene;
    this.combat = combat;
    this.player = combat.player;
    this.sweeps = [];
    this.beams = [];
    // 진화 무기: 커피 파도, 회오리, 회전 레이저
    this.waves = [];
    this.vortexes = [];
    this.spins = [];
    this.gfx = scene.add.graphics().setDepth(CONFIG.depth.flying - 2);
    // 빛 번짐 (WebGL 에서만, 휴대폰이 느리면 config 로 끈다)
    if (CONFIG.weaponMoves.glow && this.gfx.postFX) this.gfx.postFX.addGlow(0xffffff, 4, 0, false, 0.1, 10);
    this.cards = [];
  }

  trigger(w, damage) {
    if (w.kind === 'sweep') return this.sweep(w, damage);
    if (w.kind === 'beam') return this.beam(w, damage);
    if (w.kind === 'wave') return this.wave(w, damage);
    if (w.kind === 'vortex') return this.vortex(w, damage);
    if (w.kind === 'spin-beam') return this.spinBeam(w, damage);
    return false;
  }

  // ── 진화 무기 (data/evolutions.js) ──

  // 콜드브루 폭포: 화면 한쪽 끝에서 반대쪽 끝까지 커피 파도가 지나간다. 가장 가까운 적 쪽으로
  wave(w, damage) {
    const target = this.combat.nearestEnemy(w.range);
    if (!target) return false;
    const view = this.scene.cameras.main.worldView;
    const dir = target.x >= this.player.x ? 1 : -1;
    const from = dir > 0 ? view.x - w.width : view.right + w.width;
    const to = dir > 0 ? view.right + w.width : view.x - w.width;
    this.waves.push({ w, damage, dir, x: from, to, hit: new Set(), t: 0 });
    this.scene.juice?.sfx.play('splash');
    return true;
  }

  // 출입 통제 회오리: 둘레의 적을 끌어당겨 감아 돌리다가 한꺼번에 날린다 (보스·엘리트는 끌려오지 않고 맞기만)
  vortex(w, damage) {
    const p = this.player;
    if (!this.combat.enemiesNear(p.x, p.y, w.trigger).length) return false;
    const caught = this.combat.enemiesNear(p.x, p.y, w.pull).map((e) => ({
      e,
      id: e.spawnId,
      heavy: Boolean(e.def.boss || e.def.elite),
      a: Phaser.Math.Angle.Between(p.x, p.y, e.x, e.y),
      d: Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y),
    }));
    // 사원증 카드 세 장이 소용돌이를 따라 돈다
    const key = projectileTexture(this.scene, 'lanyard');
    const cards = [0, 1, 2].map(() => {
      const card = this.cards.find((c) => !c.visible) ?? this.cards[this.cards.push(this.scene.add.image(0, 0, key)) - 1];
      return card.setTexture(key).setScale(artScale(key) * CONFIG.weaponMoves.sweepCardScale).setVisible(true).setDepth(CONFIG.depth.flying - 1);
    });
    this.vortexes.push({ w, damage, caught, t: 0, tickLeft: w.tick, spin: 0, cards });
    this.scene.juice?.sfx.play('guard');
    return true;
  }

  // 야근 각성 안경: 예고 뒤 count 갈래 빛줄기가 주인공 둘레를 한 바퀴 돈다
  spinBeam(w, damage) {
    const target = this.combat.nearestEnemy(w.trigger);
    if (!target) return false;
    const p = this.player;
    const start = Phaser.Math.Angle.Between(p.x, p.y, target.x, target.y);
    this.spins.push({ w, damage, start, dir: Math.random() < 0.5 ? -1 : 1, charge: w.charge, t: 0, prev: null, hit: new Set() });
    return true;
  }

  updateEvolved(delta) {
    const M = CONFIG.weaponMoves;
    const p = this.player;
    const g = this.gfx;
    const view = this.scene.cameras.main.worldView;

    // 커피 파도
    this.waves = this.waves.filter((v) => {
      const step = (v.w.speed * delta) / 1000;
      const prev = v.x;
      v.x += v.dir * step;
      v.t += delta;
      const lo = Math.min(prev, v.x) - v.w.width;
      const hi = Math.max(prev, v.x);
      for (const e of this.combat.enemies.getChildren()) {
        if (!e.active || e.flight || v.hit.has(e.spawnId) || e.x < lo || e.x > hi) continue;
        v.hit.add(e.spawnId);
        this.combat.strike(e, v.damage, v.w, e.x - v.dir * 10, e.y);
        if (e.active) e.knockback?.(v.dir, 0, v.w.knockback, M.sweepKnockTime);
      }
      // 파도 그림: 진한 커피 몸통 + 연한 앞물결 + 하얀 거품 줄
      const back = v.x - v.dir * v.w.width;
      const left = Math.min(back, v.x);
      g.fillStyle(M.waveColor, 0.35).fillRect(left, view.y, v.w.width, view.height);
      g.fillStyle(M.waveColor, 0.6).fillRect(v.dir > 0 ? v.x - v.w.width * 0.55 : v.x, view.y, v.w.width * 0.55, view.height);
      g.fillStyle(M.waveLight, 0.7).fillRect(v.dir > 0 ? v.x - 10 : v.x, view.y, 10, view.height);
      for (let y = view.y; y < view.bottom + M.waveFoam; y += M.waveFoam) {
        const wob = Math.sin(y * 0.15 + v.t * 0.02) * 4;
        const size = M.waveFoam * (0.5 + 0.25 * Math.sin(y * 0.4 + v.t * 0.03));
        g.fillStyle(0xffffff, 0.9).fillCircle(v.x + wob, y, size);
        // 앞으로 튀는 물방울
        g.fillStyle(M.waveLight, 0.8).fillCircle(v.x + v.dir * (8 + 6 * Math.abs(Math.sin(y + v.t * 0.01))) + wob, y + 4, 2);
      }
      return v.dir > 0 ? v.x < v.to : v.x > v.to;
    });

    // 회오리
    this.vortexes = this.vortexes.filter((v) => {
      const w = v.w;
      v.t += delta;
      const total = w.pullTime + w.spinTime;
      const k = Math.min(1, v.t / total);
      v.spin += (delta / 1000) * M.vortexSpin * (0.4 + k);
      // 끌어당겨 돌리기
      for (const c of v.caught) {
        const e = c.e;
        if (!e.active || e.spawnId !== c.id || c.heavy) continue;
        const pk = Math.min(1, v.t / w.pullTime);
        const d = Phaser.Math.Linear(c.d, w.ring, pk * pk);
        const a = c.a + v.spin;
        e.body.reset(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.6);
        e.stunLeft = Math.max(e.stunLeft, 60);
        e.held = true; // 감겨 도는 동안은 주인공에게 닿아도 멘탈이 안 깎인다 (GameScene)
      }
      // 도는 동안 조금씩 깎는다
      if (v.t > w.pullTime) {
        v.tickLeft -= delta;
        if (v.tickLeft <= 0) {
          v.tickLeft += w.tick;
          for (const c of v.caught) if (c.e.active && c.e.spawnId === c.id) this.combat.strike(c.e, w.tickDamage, w, p.x, p.y);
        }
      }
      // 소용돌이 그림: 줄 색 호가 여러 겹 돈다
      for (let i = 0; i < M.vortexArms; i++) {
        const a0 = v.spin * 1.5 + (i / M.vortexArms) * Math.PI * 2;
        const r = Phaser.Math.Linear(w.pull, w.ring, Math.min(1, v.t / w.pullTime)) * (0.6 + 0.4 * (i % 2));
        g.lineStyle(M.sweepWidth * 0.6, M.lanyardColor, 0.7 * (1 - k * 0.5));
        g.beginPath();
        g.arc(p.x, p.y - M.sweepLift, r, a0, a0 + 1.6, false);
        g.strokePath();
      }
      const cardR = Phaser.Math.Linear(w.pull, w.ring, Math.min(1, v.t / w.pullTime)) * 0.85;
      v.cards.forEach((card, i) => {
        const a = v.spin * 1.5 + (i / v.cards.length) * Math.PI * 2;
        card.setPosition(p.x + Math.cos(a) * cardR, p.y - M.sweepLift + Math.sin(a) * cardR * 0.6).setRotation(a + Math.PI / 2);
      });
      if (k < 1) return true;
      v.cards.forEach((card) => card.setVisible(false));
      // 한꺼번에 날린다
      for (const c of v.caught) {
        if (!c.e.active || c.e.spawnId !== c.id) continue;
        c.e.held = false;
        this.combat.strike(c.e, v.damage, w, p.x, p.y);
        if (c.e.active) {
          c.e.stunLeft = 0;
          c.e.knockback?.(c.e.x - p.x, c.e.y - p.y, w.knockback, M.sweepKnockTime * 1.5);
        }
      }
      this.scene.juice?.shake(CONFIG.jump.landShake);
      this.scene.juice?.sfx.play('kill');
      return false;
    });

    // 회전 레이저
    const eyeY = p.y - M.eyeHeight;
    this.spins = this.spins.filter((s) => {
      const w = s.w;
      if (s.charge > 0) {
        s.charge -= delta;
        const pulse = 1 - Math.max(0, s.charge) / w.charge;
        g.fillStyle(M.spinColor, 0.5 + 0.5 * pulse).fillCircle(p.x, eyeY, 2 + 4 * pulse);
        g.lineStyle(1, M.spinColor, 0.3 + 0.4 * pulse).strokeCircle(p.x, eyeY, w.range * pulse);
        return true;
      }
      s.t += delta;
      const k = Math.min(1, s.t / w.spinTime);
      const base = s.start + s.dir * Math.PI * 2 * k;
      const prev = s.prev ?? base;
      s.prev = base;
      for (let i = 0; i < w.count; i++) {
        const off = (i / w.count) * Math.PI * 2;
        const a = base + off;
        for (const e of this.combat.enemiesNear(p.x, eyeY, w.range)) {
          const key = `${e.spawnId}:${i}`;
          if (s.hit.has(key)) continue;
          const aim = e.getAimPoint ? e.getAimPoint() : e;
          if (passed(prev + off, a, Phaser.Math.Angle.Between(p.x, eyeY, aim.x, aim.y), s.dir)) {
            s.hit.add(key);
            this.combat.strike(e, s.damage, w, p.x, eyeY);
          }
        }
        const ex = p.x + Math.cos(a) * w.range;
        const ey = eyeY + Math.sin(a) * w.range;
        g.lineStyle(w.width + 2, M.spinColor, 0.5).lineBetween(p.x, eyeY, ex, ey);
        g.lineStyle(Math.max(1, w.width * 0.4), 0xffffff, 0.95).lineBetween(p.x, eyeY, ex, ey);
      }
      if (k >= 1) {
        this.scene.juice?.sfx.play('staple');
        return false;
      }
      return true;
    });
  }

  sweep(w, damage) {
    const p = this.player;
    if (!this.combat.enemiesNear(p.x, p.y, w.radius + w.trigger).length) return false;
    const key = projectileTexture(this.scene, w.projectile);
    const card = this.cards.find((c) => !c.visible) ?? this.cards[this.cards.push(this.scene.add.image(0, 0, key)) - 1];
    card.setTexture(key).setScale(artScale(key) * CONFIG.weaponMoves.sweepCardScale).setVisible(true).setDepth(CONFIG.depth.flying - 1);
    this.sweeps.push({ w, damage, t: 0, start: Math.random() * Math.PI * 2, dir: Math.random() < 0.5 ? -1 : 1, prev: null, hit: new Set(), card });
    this.scene.juice?.sfx.play('guard');
    return true;
  }

  beam(w, damage) {
    const target = this.combat.nearestEnemy(w.range);
    if (!target) return false;
    const p = this.player;
    const eyeY = p.y - CONFIG.weaponMoves.eyeHeight;
    const aim = target.getAimPoint ? target.getAimPoint() : target;
    const base = Phaser.Math.Angle.Between(p.x, eyeY, aim.x, aim.y);
    const angles = Array.from({ length: w.count }, (_, i) => base + Phaser.Math.DegToRad((i - (w.count - 1) / 2) * w.spread));
    this.beams.push({ w, damage, angles, charge: w.charge, left: w.charge + w.beamTime, fired: false });
    return true;
  }

  update(delta) {
    const M = CONFIG.weaponMoves;
    const p = this.player;
    this.gfx.clear();

    this.sweeps = this.sweeps.filter((s) => {
      const total = s.w.sweepTime * s.w.spins;
      s.t += delta;
      const k = Math.min(1, s.t / total);
      const angle = s.start + s.dir * Math.PI * 2 * s.w.spins * k;
      const prev = s.prev ?? angle;
      s.prev = angle;
      const r = s.w.radius;
      // 지나간 각도 사이에 있는 몬스터를 맞힌다 (한 바퀴에 한 번)
      const lap = Math.floor((s.w.spins * k) - 1e-6);
      for (const e of this.combat.enemiesNear(p.x, p.y, r)) {
        const id = `${e.spawnId}:${lap}`;
        if (s.hit.has(id)) continue;
        const a = Phaser.Math.Angle.Between(p.x, p.y, e.x, e.y);
        if (passed(prev, angle, a, s.dir)) {
          s.hit.add(id);
          this.combat.strike(e, s.damage, s.w, p.x, p.y);
          if (e.active) e.knockback?.(e.x - p.x, e.y - p.y, M.sweepKnockback, M.sweepKnockTime);
        }
      }
      // 호 모양 잔상: 지나온 쪽으로 여러 겹, 끝으로 갈수록 흐리게
      const trail = M.sweepTrail;
      for (let i = 0; i < M.sweepLayers; i++) {
        const from = angle - s.dir * trail * ((i + 1) / M.sweepLayers);
        const to = angle - s.dir * trail * (i / M.sweepLayers);
        this.gfx.lineStyle(M.sweepWidth * (1 - i / M.sweepLayers), M.sweepColor, M.sweepAlpha * (1 - i / M.sweepLayers));
        this.gfx.beginPath();
        this.gfx.arc(p.x, p.y - M.sweepLift, r, Math.min(from, to), Math.max(from, to), false);
        this.gfx.strokePath();
      }
      // 줄과 사원증
      const cx = p.x + Math.cos(angle) * r;
      const cy = p.y - M.sweepLift + Math.sin(angle) * r;
      this.gfx.lineStyle(M.lanyardWidth, M.lanyardColor, 1).lineBetween(p.x, p.y - M.sweepLift, cx, cy);
      s.card.setPosition(cx, cy).setRotation(angle + Math.PI / 2);
      if (k >= 1) {
        s.card.setVisible(false);
        return false;
      }
      return true;
    });

    this.beams = this.beams.filter((b) => {
      b.left -= delta;
      b.charge -= delta;
      const eyeY = p.y - M.eyeHeight;
      if (b.charge > 0) {
        // 예고: 눈가 번쩍 + 가는 조준선
        const pulse = 1 - b.charge / b.w.charge;
        this.gfx.fillStyle(M.beamColor, 0.5 + 0.5 * pulse).fillCircle(p.x, eyeY, 2 + 3 * pulse);
        for (const a of b.angles) {
          this.gfx.lineStyle(1, M.beamColor, 0.25 + 0.35 * pulse).lineBetween(p.x, eyeY, p.x + Math.cos(a) * b.w.range, eyeY + Math.sin(a) * b.w.range);
        }
        return true;
      }
      if (!b.fired) {
        b.fired = true;
        this.fire(b, p.x, eyeY);
      }
      // 빛줄기: 굵은 바깥 빛 + 하얀 심, 사라지며 가늘어진다
      const fade = Math.max(0, b.left / b.w.beamTime);
      for (const a of b.angles) {
        const ex = p.x + Math.cos(a) * b.w.range;
        const ey = eyeY + Math.sin(a) * b.w.range;
        this.gfx.lineStyle(b.w.width * fade + 2, M.beamColor, 0.55 * fade).lineBetween(p.x, eyeY, ex, ey);
        this.gfx.lineStyle(Math.max(1, b.w.width * 0.4 * fade), 0xffffff, fade).lineBetween(p.x, eyeY, ex, ey);
      }
      return b.left > 0;
    });
    this.updateEvolved(delta);
  }

  fire(b, x, y) {
    const enemies = this.combat.enemies.getChildren();
    for (const a of b.angles) {
      const line = new Phaser.Geom.Line(x, y, x + Math.cos(a) * b.w.range, y + Math.sin(a) * b.w.range);
      for (const e of enemies) {
        if (!e.active || e.flight) continue;
        const aim = e.getAimPoint ? e.getAimPoint() : e;
        const reach = b.w.width / 2 + (e.def?.hitRadius ?? 8);
        const near = Phaser.Geom.Line.GetNearestPoint(line, new Phaser.Geom.Point(aim.x, aim.y));
        const onSegment = Phaser.Math.Distance.Between(near.x, near.y, x, y) <= b.w.range && (near.x - x) * Math.cos(a) + (near.y - y) * Math.sin(a) >= 0;
        if (onSegment && Phaser.Math.Distance.Between(near.x, near.y, aim.x, aim.y) <= reach) this.combat.strike(e, b.damage, b.w, x, y);
      }
    }
    this.scene.juice?.shake(CONFIG.weaponMoves.beamShake);
    this.scene.juice?.sfx.play('staple');
  }
}

// 각도 a 가 prev → cur (dir 방향)로 지나간 사이에 있는지
function passed(prev, cur, a, dir) {
  const span = Phaser.Math.Angle.Wrap((cur - prev) * dir);
  const off = Phaser.Math.Angle.Wrap((a - prev) * dir);
  return off >= 0 && off <= Math.max(span, 0) + 0.05;
}
