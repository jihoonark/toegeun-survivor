import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { addButton } from '../systems/Button.js';
import Sfx from '../systems/Sfx.js';
import { server } from '../systems/Server.js';
import { xpToNext } from '../systems/Profile.js';
import { formatAmount } from '../data/benefits.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 경험치 합계 → 레벨 (systems/Profile.js 와 같은 식)
function levelOf(xp) {
  let level = 1;
  let rest = xp;
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  return level;
}

// 랭킹 판 (시즌 2, 12-08): 💵 돈(번 연봉 합계), 💳 복지포인트(번 합계), ⭐ 레벨. 서버(systems/Server.js)에서 받아 온다
// 받는 값: { board }. 닫으면 엘리베이터(Title) 장면을 다시 움직인다
const BOARDS = [
  { id: 'salary', label: '💵 돈', value: (u) => formatAmount('salary', u.salary) },
  { id: 'welfare', label: '💳 복지포인트', value: (u) => formatAmount('welfare', u.welfare) },
  { id: 'level', label: '⭐ 레벨', value: (u) => `Lv ${levelOf(u.xp)}` },
];
const PLACE_MARK = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default class RankScene extends Phaser.Scene {
  constructor() {
    super('Rank');
  }

  create({ board = 'salary' } = {}) {
    fitCamera(this);
    this.sfx = new Sfx(this);
    this.board = board;
    const P = CONFIG.noticePanel;
    const R = CONFIG.rankPanel;
    const { ui, colors } = CONFIG;
    const { width, height } = CONFIG.screen;

    this.add.rectangle(0, 0, width, height, toColor(colors.outline), 0.75).setOrigin(0).setInteractive();
    this.add.rectangle(P.x, P.y, P.width, P.height, 0x2a2238).setOrigin(0).setStrokeStyle(ui.bodyStroke, toColor(colors.accent));
    addText(this, width / 2, P.y + 18, `🏆 랭킹${server.isTest ? ' (시험 서버)' : ''}`, { color: colors.accent });

    // 위쪽 탭
    const step = R.tab.width + R.tabGap;
    BOARDS.forEach((b, i) => {
      const x = width / 2 + (i - 1) * step;
      const { box, text } = addButton(this, x, R.tabY, b.label, () => this.scene.restart({ board: b.id }), R.tab);
      text.setFontSize(ui.smallFontSize);
      if (b.id !== board) box.setFillStyle(0x8f94a3);
    });

    this.status = addText(this, width / 2, R.listY + 60, '불러오는 중…', { size: ui.smallFontSize, color: colors.textDim });
    this.rows = this.add.container(0, 0);
    addButton(this, P.x + P.width - 40, P.y + 18, '닫기', () => this.close(), { width: 56, height: 18 });
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.fetchBoard(board);
  }

  async fetchBoard(board) {
    const res = await server.rank(board);
    if (!this.sys.isActive() || this.board !== board) return;
    if (res.error) {
      this.status.setText(res.error);
      return;
    }
    this.status.setText(res.list.length ? '' : '아직 아무도 없어요. 첫 1등이 되어 보세요!');
    const R = CONFIG.rankPanel;
    const { ui, colors } = CONFIG;
    const def = BOARDS.find((b) => b.id === board);
    const myId = server.id();
    res.list.forEach((u, i) => {
      const y = R.listY + i * R.rowGap;
      const color = u.id === myId ? colors.accent : colors.text;
      this.row(y, u, def, color);
    });
    // 맨 아래: 내 등수
    if (res.mine) {
      this.rows.add(this.add.rectangle(CONFIG.screen.width / 2, R.mineY, CONFIG.noticePanel.width - 24, R.rowGap + 4, 0x3a3048));
      this.row(R.mineY, res.mine, def, colors.accent, `나 · 전체 ${res.total}명 중`);
    } else {
      this.rows.add(addText(this, CONFIG.screen.width / 2, R.mineY, '닉네임을 등록하면 랭킹에 올라가요', { size: ui.smallFontSize, color: colors.textDim }));
    }
  }

  row(y, u, def, color, note = '') {
    const R = CONFIG.rankPanel;
    const size = CONFIG.ui.smallFontSize;
    const place = `${PLACE_MARK[u.place] ?? ''}${u.place}`;
    this.rows.add(addText(this, R.placeX, y, place, { size, color }).setOrigin(1, 0.5));
    this.rows.add(addText(this, R.nameX, y, `${u.name}${note ? `  (${note})` : ''}`, { size, color }).setOrigin(0, 0.5));
    this.rows.add(addText(this, R.valueX, y, def.value(u), { size, color }).setOrigin(1, 0.5));
  }

  close() {
    this.scene.stop();
    this.scene.resume('Title');
  }
}
