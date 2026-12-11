import { CONFIG } from '../config.js';
import { addText } from './Text.js';

// 점프 (점프 슬리퍼, 무기 데이터 kind 'stomp'): 이 무기를 얻으면 점프 버튼(휴대폰 오른쪽 아래)·스페이스가 생긴다
// 공중에선 몬스터에 안 맞고(player.airborne), 착지하면 둘레에 충격파 (radius, damage). 다음 점프까지 cooldown
export default class Jump {
  constructor(scene, combat) {
    this.scene = scene;
    this.combat = combat;
    this.player = combat.player;
    this.air = 0;
    this.cooldown = 0;
    this.button = null;
    this.rings = [];
    this.gfx = scene.add.graphics().setDepth(CONFIG.depth.floor + 3);
    scene.input.keyboard?.on('keydown-SPACE', (e) => !e.repeat && this.jump());
  }

  slot() {
    return this.combat.weapons.find((s) => s.def.kind === 'stomp');
  }

  // 버튼은 무기를 얻은 뒤에 처음 만든다
  ensureButton() {
    if (this.button || !this.slot()) return;
    const b = CONFIG.jump.button;
    const { width, height } = CONFIG.screen;
    const x = width - b.right;
    const y = height - b.bottom;
    const fix = (o) => o.setScrollFactor(0).setDepth(CONFIG.depth.hud);
    const circle = fix(this.scene.add.circle(x, y, b.radius, 0x3f8fe0, 0.85).setStrokeStyle(2, 0x1a1420));
    const label = fix(addText(this.scene, x, y, '점프', { size: CONFIG.ui.smallFontSize, stroke: CONFIG.ui.bodyStroke }));
    circle.setInteractive().on('pointerdown', () => this.jump());
    this.button = { circle, label };
  }

  jump() {
    const slot = this.slot();
    if (!slot || this.air > 0 || this.cooldown > 0 || this.scene.ended || this.player.frozen) return;
    this.stats = slot.stats;
    this.cooldown = slot.stats.cooldown;
    // 진화 "출근길 3연속 점프": 착지한 뒤 chain-1 번 더 작게 뛰고, 충격파가 갈수록 커진다
    this.chainLeft = (slot.stats.chain ?? 1) - 1;
    this.grow = 1;
    this.hop(slot.stats.airTime, slot.stats.height);
  }

  hop(airTime, height) {
    this.air = airTime;
    this.airTotal = airTime;
    this.hopHeight = height;
    this.player.airborne = true;
    this.scene.juice?.sfx.play('pickup');
  }

  update(delta) {
    this.ensureButton();
    if (this.cooldown > 0) this.cooldown -= delta;
    if (this.button) this.button.circle.setAlpha(this.cooldown > 0 || this.air > 0 ? 0.45 : 1);
    if (this.air > 0) {
      this.air -= delta;
      const k = 1 - Math.max(0, this.air) / this.airTotal;
      this.player.jumpLift = Math.sin(Math.PI * k) * this.hopHeight;
      if (this.air <= 0) this.land();
    }
    // 충격파 고리
    this.gfx.clear();
    const J = CONFIG.jump;
    this.rings = this.rings.filter((r) => {
      r.t += delta;
      const k = Math.min(1, r.t / J.ringTime);
      this.gfx.lineStyle(J.ringWidth * (1 - k) + 1, J.ringColor, 1 - k).strokeEllipse(r.x, r.y, r.r * 2 * k, r.r * k);
      return k < 1;
    });
  }

  land() {
    const p = this.player;
    p.jumpLift = 0;
    p.airborne = false;
    const w = this.stats;
    const damage = w.damage * CONFIG.combat.damageMultiplier + (this.scene.awaken?.attackBonus ?? 0);
    const radius = w.radius * this.grow;
    for (const e of this.combat.enemiesNear(p.x, p.y, radius)) {
      this.combat.strike(e, damage, w, p.x, p.y);
      if (e.active) e.knockback?.(e.x - p.x, e.y - p.y, CONFIG.weaponMoves.sweepKnockback, CONFIG.weaponMoves.sweepKnockTime);
    }
    this.rings.push({ x: p.x, y: p.y, r: radius, t: 0 });
    this.scene.juice?.shake(CONFIG.jump.landShake);
    this.scene.juice?.paper.explode(8, p.x, p.y);
    this.scene.juice?.sfx.play('kill');
    if (this.chainLeft > 0 && !this.scene.ended) {
      this.chainLeft--;
      this.grow *= w.chainGrow ?? 1;
      this.hop(w.chainAir, w.chainHeight);
    }
  }
}
