import { CONFIG } from '../config.js';
import { addText } from './Text.js';
import { s2, artScale } from './View.js';

// 필살기 "퇴근 각성" (시즌 2): 몬스터를 config awaken.need 마리 처치할 때마다 한 번 쓸 수 있다
// 버튼(휴대폰 오른쪽 아래 위쪽) 또는 Q 키 → 게임이 잠깐 멈추고 주인공 얼굴 컷인 "칼퇴!" → 화면 번쩍, 화면 안 몬스터를 한꺼번에
//   일반 몬스터는 모두 처치, 보스·엘리트는 최대 체력의 bossDamage 만큼 (전체 회신 폭탄처럼 연출은 정해진 수까지만)
export default class Awaken {
  constructor(scene) {
    this.scene = scene;
    this.kills = 0;
    this.using = false;
    const A = CONFIG.awaken;
    const { width, height } = CONFIG.screen;
    const x = width - A.button.right;
    const y = height - A.button.bottom;
    const fix = (o) => o.setScrollFactor(0).setDepth(CONFIG.depth.hud);
    this.gauge = fix(scene.add.graphics());
    this.circle = fix(scene.add.circle(x, y, A.button.radius, 0x2a2238, 0.85).setStrokeStyle(2, 0x1a1420));
    this.label = fix(addText(scene, x, y, '각성', { size: CONFIG.ui.smallFontSize, stroke: CONFIG.ui.bodyStroke }));
    this.pos = { x, y, r: A.button.radius };
    this.circle.setInteractive().on('pointerdown', () => this.use());
    scene.input.keyboard?.on('keydown-Q', (e) => !e.repeat && this.use());
    scene.events.on('enemy-killed', ({ enemy }) => {
      if (!this.using && !enemy.bombed) this.kills = Math.min(A.need, this.kills + 1);
    });
    this.draw();
  }

  get ready() {
    return this.kills >= CONFIG.awaken.need;
  }

  draw() {
    const A = CONFIG.awaken;
    const { x, y, r } = this.pos;
    const k = this.kills / A.need;
    this.gauge.clear();
    this.gauge.lineStyle(3, 0x3a3048, 1).beginPath().arc(x, y, r + 3, 0, Math.PI * 2).strokePath();
    this.gauge.lineStyle(3, A.gaugeColor, 1).beginPath().arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
    this.circle.setFillStyle(this.ready ? 0xe03a3a : 0x2a2238, this.ready ? 1 : 0.85);
    this.label.setAlpha(this.ready ? 1 : 0.6);
  }

  update(time) {
    this.draw();
    if (this.ready && !this.using) this.circle.setScale(1 + Math.sin(time / 120) * 0.08);
    else this.circle.setScale(1);
  }

  use() {
    const scene = this.scene;
    if (!this.ready || this.using || scene.ended) return;
    this.using = true;
    this.kills = 0;
    const A = CONFIG.awaken;
    const { width, height } = CONFIG.screen;
    scene.juice.hitStop(A.pause, true);
    scene.juice.sfx.play('levelUp');
    const fix = (o) => o.setScrollFactor(0).setDepth(CONFIG.depth.hud + 5);
    // 어두운 띠 + 사선 속도선 + 주인공 얼굴 + "칼퇴!"
    const band = fix(scene.add.rectangle(0, height / 2, width, height * 0.5, 0x1a1420, 0.88).setOrigin(0, 0.5));
    const lines = fix(scene.add.graphics());
    for (let i = 0; i < 26; i++) {
      const ly = height * 0.27 + Math.random() * height * 0.46;
      const lx = Math.random() * width;
      lines.lineStyle(1 + Math.random() * 2, 0xffd23f, 0.35 + Math.random() * 0.4).lineBetween(lx, ly, lx + 60 + Math.random() * 80, ly - 8);
    }
    const faceKey = s2(scene, 'cutin-hero');
    const parts = [band, lines];
    if (faceKey) {
      const face = fix(scene.add.image(-80, height / 2 + 6, faceKey).setScale(artScale(faceKey)));
      scene.tweens.add({ targets: face, x: width * 0.3, duration: A.slideTime, ease: 'Back.Out' });
      parts.push(face);
    }
    const text = fix(addText(scene, width * 0.66, height / 2, A.text, { size: CONFIG.ui.titleFontSize * 1.6, color: CONFIG.colors.accent }).setScale(2.4).setAlpha(0));
    scene.tweens.add({ targets: text, scale: 1, alpha: 1, delay: A.slideTime, duration: 180, ease: 'Quad.In' });
    parts.push(text);
    scene.time.delayedCall(A.pause * 0.75, () => {
      scene.juice.screenFlash(300, [255, 240, 200]);
      scene.juice.shake({ duration: 300, intensity: 0.012 });
      this.blast();
    });
    scene.time.delayedCall(A.pause, () => {
      scene.tweens.add({ targets: parts, alpha: 0, duration: 200, onComplete: () => parts.forEach((o) => o.destroy()) });
      this.using = false;
    });
  }

  // 화면 안(조금 넓게) 몬스터를 한꺼번에 (Bombs.explode 와 같은 방식, 연출은 bomb.fxLimit 마리까지)
  blast() {
    const scene = this.scene;
    const view = scene.cameras.main.worldView;
    const m = CONFIG.bomb.margin;
    const targets = scene.enemies.getChildren().filter((e) => e.active && e.x > view.x - m && e.x < view.right + m && e.y > view.y - m && e.y < view.bottom + m);
    scene.bombFxLeft = CONFIG.bomb.fxLimit;
    for (const e of targets) {
      if (!e.active) continue;
      e.bombed = true;
      e.takeDamage(e.def.boss || e.def.elite ? Math.ceil(e.maxHp * CONFIG.awaken.bossDamage) : e.hp);
      e.bombed = false;
    }
    scene.bombFxLeft = Infinity;
    scene.hud.showWarning('퇴근 각성!', CONFIG.colors.accent);
  }
}
