import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera, artScale, s2 } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { addButton } from '../systems/Button.js';
import Sfx from '../systems/Sfx.js';
import { collection } from '../systems/Collection.js';
import { ENEMIES } from '../data/enemies.js';
import { ELITES } from '../data/elites.js';
import { WEAPONS, statsAt, maxLevelOf } from '../data/weapons.js';
import { SLOT_ITEMS, UPGRADES } from '../data/upgrades.js';
import { EVOLUTIONS } from '../data/evolutions.js';
import { enemyTexture } from '../art/enemies.js';
import { projectileTexture } from '../art/projectiles.js';
import { itemTexture } from '../art/items.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 사내 도감 (시즌 2, GAME_SPEC.md "사내 도감"). 엘리베이터 [📖 도감] 버튼으로 연다
//   탭: 몬스터 · 무기 · 아이템 · 진화. 만난(얻은) 것만 그림과 설명이 보이고, 아직이면 "???"
//   진화는 짝 아이템을 얻으면 힌트, 진화에 성공하면 조합이 공개된다
//   시청자 아이디어 항목은 닉네임과 댓글 원문 (상품 이름이 든 댓글은 screenComment 로 가린 것)
// 기록은 systems/Collection.js (이 기기)
const TABS = [
  { id: 'enemies', label: '👾 몬스터' },
  { id: 'weapons', label: '⚔️ 무기' },
  { id: 'items', label: '🎒 아이템' },
  { id: 'evolutions', label: '✨ 진화' },
];

const weaponIcon = (scene, w) => projectileTexture(scene, w.projectile);

// 탭마다 칸 목록: { id, key(그림), state('open'|'hint'|'locked'), name, lines[], desc, credit }
function entries(scene, tab) {
  if (tab === 'enemies') {
    return [...ENEMIES, ...ELITES].map((d) => {
      const open = collection.has('enemies', d.id);
      const lines = [`체력 ${d.hp}${d.boss ? ' · 보스' : ''}${ELITES.includes(d) ? ' · 엘리트' : ''}`];
      const talk = [d.label, ...(d.attack?.lines ?? d.skill?.lines ?? [])].filter((t) => t && t !== d.name).slice(0, 3);
      if (talk.length) lines.push(`대사: ${talk.map((t) => `"${t}"`).join(' ')}`);
      if (d.defeat?.text) lines.push(`처치하면: ${d.defeat.text}`);
      if (d.splitInto) lines.push('잡으면 쪼개진다');
      // 걷기 그림만 있는 상사는 정면 서 있는 그림
      const key = s2(scene, `enemy-${d.art}-walk-down-3`) ?? enemyTexture(scene, d.art);
      return { id: d.id, key, state: open ? 'open' : 'locked', name: d.fixedHp ? `${d.name} (최종)` : d.name, lines, credit: d.credit };
    });
  }
  if (tab === 'weapons') {
    return WEAPONS.map((w) => {
      const max = maxLevelOf(w);
      const lines = [`데미지 ${w.damage} → Lv${max} ${statsAt(w, max).damage}`];
      if (w.shopOnly) lines.push('엘리베이터 "연봉 협상"에서 산다');
      const evo = EVOLUTIONS.find((e) => e.weapon === w.id);
      if (evo) lines.push(collection.has('evolutions', evo.id) ? `진화: ${evo.evolved.name}` : '진화: ???');
      return { id: w.id, key: weaponIcon(scene, w), state: collection.has('weapons', w.id) ? 'open' : 'locked', name: w.name, desc: w.description, lines, credit: w.credit };
    });
  }
  if (tab === 'items') {
    return SLOT_ITEMS.map((u) => ({
      id: u.id,
      key: itemTexture(scene, u.icon),
      state: collection.has('items', u.id) ? 'open' : 'locked',
      name: u.name,
      desc: u.description,
      lines: [`최대 Lv${u.maxLevel ?? CONFIG.items.maxLevel} · 강화: ${u.levelDesc}`],
      credit: u.credit,
    }));
  }
  return EVOLUTIONS.map((e) => {
    const weapon = WEAPONS.find((w) => w.id === e.weapon);
    const item = UPGRADES.find((u) => u.id === e.item);
    const done = collection.has('evolutions', e.id);
    const hint = collection.has('hints', e.id);
    if (done) {
      return {
        id: e.id,
        key: s2(scene, `evo-${e.evolved.projectile}`) ?? weaponIcon(scene, e.evolved),
        state: 'open',
        name: e.evolved.name,
        desc: e.evolved.description,
        lines: [`조합: ${weapon.name} Lv${maxLevelOf(weapon)} + ${item.name}`, `데미지 ${e.evolved.damage}`],
        credit: e.credit,
      };
    }
    // 힌트만: 짝 아이템 그림 + 물음표
    return { id: e.id, key: hint ? itemTexture(scene, item.icon) : null, state: hint ? 'hint' : 'locked', name: '???', desc: hint ? `💡 ${e.hint}` : '짝 아이템을 얻으면 힌트가 열린다', lines: [] };
  });
}

export default class CodexScene extends Phaser.Scene {
  constructor() {
    super('Codex');
  }

  create({ tab = 'enemies', pick = 0, back = 'Title' } = {}) {
    fitCamera(this);
    this.sfx = new Sfx(this);
    Object.assign(this, { tab, back });
    const C = CONFIG.codexPanel;
    const P = CONFIG.noticePanel;
    const { ui, colors } = CONFIG;
    const { width, height } = CONFIG.screen;

    this.add.rectangle(0, 0, width, height, toColor(colors.outline), 0.75).setOrigin(0).setInteractive();
    this.add.rectangle(P.x, P.y, P.width, P.height, 0x2a2238).setOrigin(0).setStrokeStyle(ui.bodyStroke, toColor(colors.accent));
    const total = TABS.reduce((n, t) => n + entries(this, t.id).length, 0);
    const open = TABS.reduce((n, t) => n + entries(this, t.id).filter((e) => e.state === 'open').length, 0);
    addText(this, width / 2, C.titleY, `📖 사내 도감  ${open}/${total}`, { color: colors.accent });
    addButton(this, P.x + P.width - 36, C.titleY, '닫기', () => this.close(), { width: 52, height: 18 });

    // 탭
    const step = C.tab.width + C.tabGap;
    TABS.forEach((t, i) => {
      const x = width / 2 + (i - (TABS.length - 1) / 2) * step;
      const list = entries(this, t.id);
      const label = `${t.label} ${list.filter((e) => e.state === 'open').length}/${list.length}`;
      const { box, text } = addButton(this, x, C.tabY, label, () => this.restart({ tab: t.id, pick: 0 }), C.tab);
      text.setFontSize(10);
      if (t.id !== tab) box.setFillStyle(0x8f94a3);
    });

    // 칸
    this.list = entries(this, tab);
    this.cells = this.list.map((entry, i) => this.addCell(entry, i));
    // 오른쪽 설명 칸
    this.add.rectangle(C.detailX, C.gridY - C.cell / 2, C.detailWidth, C.detailHeight, 0x1f1a2b).setOrigin(0).setStrokeStyle(1, toColor(colors.textDim));
    this.detail = this.add.container(0, 0);
    this.show(Math.min(pick, this.list.length - 1));
    this.input.keyboard?.on('keydown-ESC', () => this.close());
  }

  addCell(entry, i) {
    const C = CONFIG.codexPanel;
    const x = C.gridX + (i % C.columns) * (C.cell + C.cellGap);
    const y = C.gridY + Math.floor(i / C.columns) * (C.cell + C.cellGap);
    const box = this.add.rectangle(x, y, C.cell, C.cell, entry.state === 'locked' ? 0x3a3448 : 0x4a4060).setStrokeStyle(1, toColor(CONFIG.colors.textDim));
    if (entry.key && entry.state !== 'locked') {
      const img = this.add.image(x, y, entry.key);
      fit(img, C.cell - 6, C.cell - 6);
      if (entry.state === 'hint') img.setAlpha(0.6);
    }
    if (entry.state !== 'open') addText(this, x, y + (entry.state === 'hint' ? 8 : 0), entry.state === 'hint' ? '?' : '???', { size: 10, color: CONFIG.colors.textDim, stroke: 0 });
    box.setInteractive({ useHandCursor: true }).on('pointerup', () => this.show(i));
    return box;
  }

  show(i) {
    const C = CONFIG.codexPanel;
    const { colors, ui } = CONFIG;
    const entry = this.list[i];
    if (!entry) return;
    this.cells.forEach((c, j) => c.setStrokeStyle(j === i ? 2 : 1, toColor(j === i ? colors.accent : colors.textDim)));
    this.detail.removeAll(true);
    const cx = C.detailX + C.detailWidth / 2;
    const left = C.detailX + 8;
    const wrap = C.detailWidth - 16;
    let y = C.gridY + 2;
    const add = (o) => {
      this.detail.add(o);
      if (o.originX === 0) o.setAlign?.('left'); // 왼쪽 정렬 글은 여러 줄도 왼쪽으로
      return o;
    };
    if (entry.state === 'locked') {
      add(addText(this, cx, y + 30, '???', { size: ui.titleFontSize, color: colors.textDim }));
      add(addText(this, cx, y + 70, entry.desc ?? '아직 만나지 못했다', { size: ui.smallFontSize, color: colors.textDim, wrap }));
      return;
    }
    if (entry.key) {
      const img = add(this.add.image(cx, y + C.imageSize / 2, entry.key));
      fit(img, C.imageSize, C.imageSize);
      if (entry.state === 'hint') img.setAlpha(0.6);
    }
    y += C.imageSize + 10;
    add(addText(this, cx, y, entry.name, { color: entry.state === 'open' ? colors.accent : colors.textDim }));
    y += 16;
    if (entry.desc) {
      const t = add(addText(this, left, y, entry.desc, { size: 11, wrap, origin: 0 }));
      y += t.height + 4;
    }
    for (const line of entry.lines ?? []) {
      const t = add(addText(this, left, y, line, { size: 10, color: colors.textDim, wrap, origin: 0, stroke: 0 }));
      y += t.height + 2;
    }
    if (entry.credit) {
      const nick = entry.credit.nickname.replace(/^@/, '');
      const t = add(addText(this, left, y + 2, `💡 ${nick}님의 아이디어`, { size: 10, color: colors.accent, wrap, origin: 0, stroke: 0 }));
      add(addText(this, left, y + 4 + t.height, `"${entry.credit.screenComment ?? entry.credit.comment}"`, { size: 10, color: colors.text, wrap, origin: 0, stroke: 0 }));
    }
  }

  restart(change) {
    this.sfx.play('ping');
    this.scene.restart({ tab: this.tab, back: this.back, ...change });
  }

  close() {
    this.sfx.play('ping');
    this.scene.stop();
    this.scene.resume(this.back);
  }
}

// 그림을 (w, h) 상자 안에 맞춘다 (작은 도트는 키우고 큰 그림은 줄인다)
function fit(img, w, h) {
  const s = Math.min(w / img.width, h / img.height);
  img.setScale(Math.min(s, 4 * artScale(img.texture.key) * 2));
  return img;
}
