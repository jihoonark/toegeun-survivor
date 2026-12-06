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
    this.gfx = scene.add.graphics().setDepth(CONFIG.depth.flying - 2);
    // 빛 번짐 (WebGL 에서만, 휴대폰이 느리면 config 로 끈다)
    if (CONFIG.weaponMoves.glow && this.gfx.postFX) this.gfx.postFX.addGlow(0xffffff, 4, 0, false, 0.1, 10);
    this.cards = [];
  }

  trigger(w, damage) {
    if (w.kind === 'sweep') return this.sweep(w, damage);
    if (w.kind === 'beam') return this.beam(w, damage);
    return false;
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
