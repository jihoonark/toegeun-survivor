import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { addButton } from '../systems/Button.js';
import Sfx from '../systems/Sfx.js';
import { server } from '../systems/Server.js';
import { levelOfXp } from '../systems/Profile.js';
import { openSearchDialog } from '../systems/SearchDialog.js';
import { formatAmount } from '../data/benefits.js';
import { MEDAL_MARKS, weeklyFloor } from '../data/challenge.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 랭킹 판 (시즌 2, 12-08). 서버(systems/Server.js)에서 받아 온다
//   탭: 💵 돈(번 연봉) · 💳 복지포인트 · ⭐ 레벨 · 🔥 주간 도전(이번 주 도전 층 처리한 업무 수 최고 기록)
//   돈·복지·레벨은 "이번 달"(매달 1~3등 메달)과 "전체" 중 고른다
//   이름을 누르면 그 사람 프로필, 🔎 로 닉네임 검색
// 받는 값: { board, period, back }. 닫으면 back 장면(엘리베이터)을 다시 움직인다
const BOARDS = [
  { id: 'salary', label: '💵 돈', value: (v) => formatAmount('salary', v) },
  { id: 'welfare', label: '💳 복지', value: (v) => formatAmount('welfare', v) },
  { id: 'level', label: '⭐ 레벨', value: (v, period) => (period === 'month' ? `+${v} 경험치` : `Lv ${levelOfXp(v)}`) },
  { id: 'weekly', label: '🔥 주간', value: (v) => `업무 ${v}건` },
];

export default class RankScene extends Phaser.Scene {
  constructor() {
    super('Rank');
  }

  create({ board = 'salary', period = 'month', back = 'Title' } = {}) {
    fitCamera(this);
    this.sfx = new Sfx(this);
    Object.assign(this, { board, period, back });
    const P = CONFIG.noticePanel;
    const R = CONFIG.rankPanel;
    const { ui, colors } = CONFIG;
    const { width, height } = CONFIG.screen;

    this.add.rectangle(0, 0, width, height, toColor(colors.outline), 0.75).setOrigin(0).setInteractive();
    this.add.rectangle(P.x, P.y, P.width, P.height, 0x2a2238).setOrigin(0).setStrokeStyle(ui.bodyStroke, toColor(colors.accent));
    addText(this, width / 2, R.titleY, `🏆 랭킹${server.isTest ? ' (시험)' : ''}`, { color: colors.accent });
    addButton(this, P.x + P.width - 36, R.titleY, '닫기', () => this.close(), { width: 52, height: 18 });
    addButton(this, P.x + 40, R.titleY, '🔎 검색', () => this.search(), { width: 64, height: 18 });

    // 탭
    const step = R.tab.width + R.tabGap;
    BOARDS.forEach((b, i) => {
      const x = width / 2 + (i - (BOARDS.length - 1) / 2) * step;
      const { box, text } = addButton(this, x, R.tabY, b.label, () => this.restart({ board: b.id }), R.tab);
      text.setFontSize(ui.smallFontSize);
      if (b.id !== board) box.setFillStyle(0x8f94a3);
    });

    // 이번 달 / 전체 (주간 도전은 설명)
    if (board === 'weekly') {
      addText(this, width / 2, R.periodY, `이번 주 도전 층 ${weeklyFloor()}층 · 한 판에 처리한 업무 최고 기록`, { size: ui.smallFontSize, color: colors.textDim });
    } else {
      [['month', '이번 달'], ['all', '전체']].forEach(([id, label], i) => {
        const x = P.x + 16 + R.period.width / 2 + i * (R.period.width + 6);
        const { box, text } = addButton(this, x, R.periodY, label, () => this.restart({ period: id }), R.period);
        text.setFontSize(10);
        if (id !== period) box.setFillStyle(0x8f94a3);
      });
      if (period === 'month') addText(this, P.x + P.width - 12, R.periodY, '매달 1~3등 메달·3,000원', { size: 10, color: colors.textDim }).setOrigin(1, 0.5);
    }

    this.status = addText(this, width / 2, R.listY + 40, '불러오는 중…', { size: ui.smallFontSize, color: colors.textDim });
    addText(this, width / 2, R.hintY, '이름을 누르면 프로필을 볼 수 있어요', { size: 10, color: colors.textDim });
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.fetchBoard();
  }

  restart(change) {
    this.sfx.play('ping');
    this.scene.restart({ board: this.board, period: this.period, back: this.back, ...change });
  }

  async fetchBoard() {
    const { board, period } = this;
    const res = await server.rank(board, period);
    if (!this.sys.isActive() || this.board !== board || this.period !== period) return;
    if (res.error) {
      this.status.setText(res.error);
      return;
    }
    this.status.setText(res.list.length ? '' : '아직 아무도 없어요. 첫 1등이 되어 보세요!');
    const R = CONFIG.rankPanel;
    const { colors, ui } = CONFIG;
    const def = BOARDS.find((b) => b.id === board);
    const myId = server.id();
    res.list.forEach((u, i) => this.row(R.listY + i * R.rowGap, u, def, u.id === myId ? colors.accent : colors.text));
    if (res.mine) {
      this.add.rectangle(CONFIG.screen.width / 2, R.mineY, CONFIG.noticePanel.width - 24, R.rowGap + 6, 0x3a3048);
      this.row(R.mineY, res.mine, def, colors.accent, res.mine.place ? `나 · ${res.total}명 중` : '나 · 아직 기록 없음');
    } else {
      addText(this, CONFIG.screen.width / 2, R.mineY, '닉네임을 등록하면 랭킹에 올라가요', { size: ui.smallFontSize, color: colors.textDim });
    }
  }

  row(y, u, def, color, note = '') {
    const R = CONFIG.rankPanel;
    const size = CONFIG.ui.smallFontSize;
    const place = u.place ? `${MEDAL_MARKS[u.place] ?? ''}${u.place}` : '-';
    const badge = u.badge ? `${MEDAL_MARKS[u.badge.place] ?? ''} ` : '';
    addText(this, R.placeX, y, place, { size, color }).setOrigin(1, 0.5);
    const name = addText(this, R.nameX, y, `${badge}${u.name}${note ? `  (${note})` : ''}`, { size, color }).setOrigin(0, 0.5);
    addText(this, R.valueX, y, def.value(u.value ?? 0, this.period), { size, color }).setOrigin(1, 0.5);
    // 이름 줄을 누르면 프로필
    const hit = this.add.rectangle(CONFIG.screen.width / 2, y, CONFIG.noticePanel.width - 24, R.rowGap, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => name.setColor(CONFIG.colors.buttonHover));
    hit.on('pointerout', () => name.setColor(color));
    hit.on('pointerup', () => this.openProfile(u.id));
  }

  openProfile(id) {
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Profile', { id, back: 'Rank' });
  }

  async search() {
    this.scene.pause();
    const id = await openSearchDialog();
    this.scene.resume();
    if (id) this.openProfile(id);
  }

  close() {
    this.scene.stop();
    this.scene.resume(this.back);
  }
}
