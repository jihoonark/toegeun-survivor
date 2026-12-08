import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { artOr, artScale, s2 } from '../systems/View.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import Sfx from '../systems/Sfx.js';
import { music } from '../systems/Music.js';
import { projectileTexture } from '../art/projectiles.js';
import { itemTexture } from '../art/items.js';
import { getWeapon } from '../data/weapons.js';
import { UPGRADES } from '../data/upgrades.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 승진 화면: 게임 위에 겹쳐 뜨고, 카드 3장 중 하나를 고르면 닫힌다 (Promotion 이 띄운다)
// 받는 값: { promoted(직급이 바뀌었나), fromRank, toRank, choices, onPick }
//   choice = { type: 'new' | 'upgrade', weapon, level, desc } 또는 { type: 'upgrade-item', item, desc }
// 카드는 마우스·터치로 누르거나 1·2·3 키로 고른다
export default class LevelUpScene extends Phaser.Scene {
  constructor() {
    super('LevelUp');
  }

  create({ promoted, fromRank, toRank, choices, onPick, evolution }) {
    fitCamera(this); // 시즌 2: 960x540 화면에 게임 좌표 480x270 을 꽉 채운다
    const { width, height } = CONFIG.screen;
    const L = CONFIG.levelUp;
    const { colors, ui } = CONFIG;
    this.onPick = onPick;
    this.choices = choices;
    this.picked = false;
    this.ready = false;

    this.add.rectangle(0, 0, width, height, toColor(colors.outline), L.dimAlpha).setOrigin(0);
    music.use(this).duck(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => music.duck(false));
    if (evolution) {
      this.showEvolution(evolution, choices[0]);
      return;
    }
    addText(this, width / 2, height * L.titleY, promoted ? '승진!' : '호봉 UP!', { size: ui.titleFontSize, color: colors.accent });
    addText(this, width / 2, height * L.titleY + ui.titleFontSize * 0.9, `${fromRank} → ${toRank}`, { color: colors.text });

    const { width: cw, height: ch, gap } = L.card;
    const total = choices.length * cw + (choices.length - 1) * gap;
    const cards = choices.map((choice, i) => this.addCard(width / 2 - total / 2 + cw / 2 + i * (cw + gap), height * L.cardsY, choice, i));

    // 카드가 살짝 튀어 오르며 나타난다
    cards.forEach((parts, i) => {
      parts.forEach((p) => {
        const y = p.y;
        p.setAlpha(0).setY(y + 10);
        this.tweens.add({ targets: p, alpha: 1, y, delay: i * 60, duration: 180, ease: 'Back.Out' });
      });
    });
    this.time.delayedCall(L.inputDelay, () => (this.ready = true));

    const keys = ['ONE', 'TWO', 'THREE', 'FOUR'];
    choices.forEach((choice, i) => this.input.keyboard?.on(`keydown-${keys[i]}`, (e) => !e.repeat && this.choose(choice)));

    // 카드를 고르는 동안 배경음악을 줄였다가 닫히면 되돌린다 (위에서 duck)
    new Sfx(this).play('levelUp');
  }

  // "진화!" 화면: 무기 + 짝 아이템이 가운데로 모여 번쩍 → 진화 무기가 빛줄기와 함께 커진다
  // 아무 데나 누르거나 Enter·Space·1 이면 받는다 (화면이 다 나온 뒤)
  showEvolution(evolution, choice) {
    const { width, height } = CONFIG.screen;
    const E = CONFIG.levelUp.evolve;
    const { colors, ui } = CONFIG;
    const sfx = new Sfx(this);
    const cx = width / 2;
    const cy = height * E.pairY;
    const weapon = getWeapon(evolution.weapon);
    const item = UPGRADES.find((u) => u.id === evolution.item);
    const title = addText(this, cx, height * CONFIG.levelUp.titleY, '진화!', { size: ui.titleFontSize, color: E.color });
    this.tweens.add({ targets: title, scale: 1.15, duration: 300, yoyo: true, repeat: -1 });
    addText(this, cx, height * E.comboY, `${weapon.name} + ${item?.name ?? '?'}`, { size: ui.smallFontSize, color: colors.text });

    const icon = (key, x, scale) => this.add.image(x, cy, key).setScale(scale * artScale(key));
    const a = icon(projectileTexture(this, weapon.projectile), cx - E.pairGap, E.iconScale);
    const b = icon(itemTexture(this, item?.icon ?? ''), cx + E.pairGap, CONFIG.levelUp.itemIconScale);
    const plus = addText(this, cx, cy, '+', { size: ui.titleFontSize, color: E.color });
    sfx.play('levelUp');

    this.time.delayedCall(E.mergeDelay, () => {
      plus.destroy();
      this.tweens.add({ targets: [a, b], x: cx, scale: 0, angle: 360, duration: E.mergeTime, ease: 'Back.In' });
      this.time.delayedCall(E.mergeTime, () => {
        a.destroy();
        b.destroy();
        this.cameras.main.flash(260, 255, 240, 200);
        this.cameras.main.shake(220, 0.01);
        sfx.play('kill');
        // 뒤에서 도는 빛줄기
        const rays = this.add.graphics({ x: cx, y: cy });
        for (let i = 0; i < 12; i++) {
          const t = (i / 12) * Math.PI * 2;
          rays.fillStyle(toColor(E.color), i % 2 ? 0.18 : 0.32).beginPath();
          rays.slice(0, 0, E.raysRadius * 1.6, t, t + Math.PI / 12, false).fillPath();
        }
        this.tweens.add({ targets: rays, angle: 360, duration: E.raysSpin, repeat: -1 });
        // 큰 그림(s2 evo-<id>)이 있으면 그대로, 없으면 아이콘을 키운다
        const evoKey = s2(this, `evo-${evolution.evolved.projectile}`);
        const key = evoKey ?? projectileTexture(this, evolution.evolved.projectile);
        const big = icon(key, cx, 0.02);
        this.tweens.add({ targets: big, scale: (evoKey ? 1 : E.bigScale) * artScale(key), duration: 420, ease: 'Back.Out' });
        this.tweens.add({ targets: big, y: cy - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 420 });
        const name = addText(this, cx, height * E.nameY, evolution.evolved.name, { size: ui.titleFontSize, color: E.color });
        name.setScale(0);
        this.tweens.add({ targets: name, scale: 1, duration: 300, delay: 200, ease: 'Back.Out' });
        addText(this, cx, height * E.descY, choice.desc, { color: colors.text, wrap: width - 60 });
        const hint = addText(this, cx, height * E.hintY, '누르면 진화 무기를 받는다', { size: ui.smallFontSize, color: colors.textDim, stroke: 0 });
        this.tweens.add({ targets: hint, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
        this.time.delayedCall(CONFIG.levelUp.inputDelay + 300, () => (this.ready = true));
      });
    });

    const take = () => this.choose(choice);
    this.input.on('pointerup', take);
    ['ONE', 'ENTER', 'SPACE'].forEach((k) => this.input.keyboard?.on(`keydown-${k}`, (e) => !e.repeat && take()));
  }

  addCard(x, y, choice, index) {
    const { width: cw, height: ch } = CONFIG.levelUp.card;
    const { colors, ui } = CONFIG;
    const isNew = choice.type === 'new' || choice.type === 'new-item';
    const weapon = choice.weapon;
    const name = weapon?.name ?? choice.item.name;
    const iconKey = weapon ? projectileTexture(this, weapon.projectile) : itemTexture(this, choice.item.icon);
    const badgeText = { new: '새 무기', 'new-item': '새 아이템', 'upgrade-item': '복지' }[choice.type] ?? `Lv ${choice.level}`;
    const credit = (weapon ?? choice.item).credit;
    const top = y - ch / 2;
    const rows = CONFIG.levelUp.cardRows;

    const box = this.add.rectangle(x, y, cw, ch, toColor('#2a2238')).setStrokeStyle(2, toColor(isNew ? colors.accent : colors.textDim));
    const badge = addText(this, x, top + rows.badge, badgeText, {
      size: ui.smallFontSize,
      color: isNew ? colors.accent : colors.textDim,
      stroke: 0,
    });
    const iconScale = weapon ? CONFIG.levelUp.iconScale : CONFIG.levelUp.itemIconScale;
    const icon = this.add.image(x, top + rows.icon, iconKey).setScale(iconScale * artScale(iconKey));
    const title = addText(this, x, top + rows.name, name, { size: ui.smallFontSize, wrap: cw - 12 });
    const desc = addText(this, x, top + rows.desc, choice.desc, { size: ui.smallFontSize, color: colors.textDim, stroke: 0, wrap: cw - 14 });
    const parts = [box, badge, icon, title, desc];
    // 닉네임이 길면 두 줄로 (카드 밖으로 넘치지 않게 아래쪽에 붙인다)
    if (credit) {
      const nick = credit.nickname.replace(/^@/, '');
      const line = addText(this, x, top + ch - rows.credit, `${nick}님의 아이디어`, { size: ui.smallFontSize, color: colors.accent, stroke: 0, wrap: cw - 10 });
      parts.push(line.setOrigin(0.5, 1).setY(top + ch - rows.creditBottom));
    }
    parts.push(addText(this, x - cw / 2 + 8, top + 8, String(index + 1), { size: ui.smallFontSize, color: colors.textDim, origin: 0, stroke: 0 }));

    // 카드 위에서 누르고 카드 위에서 뗀 경우에만 고른다 (Button.js 와 같은 규칙)
    let pressed = false;
    box.setInteractive({ useHandCursor: true });
    box.on('pointerover', () => box.setFillStyle(toColor('#3a3050')));
    box.on('pointerout', () => {
      pressed = false;
      box.setFillStyle(toColor('#2a2238'));
    });
    box.on('pointerdown', () => (pressed = this.ready));
    box.on('pointerup', () => {
      if (pressed) this.choose(choice);
      pressed = false;
    });
    return parts;
  }

  choose(choice) {
    if (!this.ready || this.picked) return;
    this.picked = true;
    this.scene.stop();
    this.onPick(choice);
  }
}
