import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { addButton } from '../systems/Button.js';
import Sfx from '../systems/Sfx.js';
import { server } from '../systems/Server.js';
import { levelOfXp } from '../systems/Profile.js';
import { formatAmount } from '../data/benefits.js';
import { TROPHY_MARK, hasTrophy, medalLabel, nameMarks, weeklyFloor } from '../data/challenge.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 사원 프로필 (시즌 2, 12-08): 랭킹·검색에서 이름을 누르면 뜬다
//   달고 있는 메달, 레벨, 번 돈·복지포인트와 전체 등수, 이번 달 기록, 칼퇴 횟수, 이번 주 도전 기록, 받은 메달
//   내 프로필이면 받은 메달을 눌러 프로필에 달거나 뗄 수 있다
// 받는 값: { id, back }. 닫으면 back 장면을 다시 움직인다
export default class ProfileScene extends Phaser.Scene {
  constructor() {
    super('Profile');
  }

  create({ id, back = 'Title' }) {
    fitCamera(this);
    this.sfx = new Sfx(this);
    Object.assign(this, { userId: id, back });
    const P = CONFIG.noticePanel;
    const { ui, colors } = CONFIG;
    const { width, height } = CONFIG.screen;
    this.add.rectangle(0, 0, width, height, toColor(colors.outline), 0.75).setOrigin(0).setInteractive();
    this.add.rectangle(P.x, P.y, P.width, P.height, 0x2a2238).setOrigin(0).setStrokeStyle(ui.bodyStroke, toColor(colors.accent));
    addButton(this, P.x + P.width - 36, CONFIG.rankPanel.titleY, '닫기', () => this.close(), { width: 52, height: 18 });
    this.status = addText(this, width / 2, height / 2, '불러오는 중…', { size: ui.smallFontSize, color: colors.textDim });
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.fetchUser();
  }

  async fetchUser() {
    const res = await server.user(this.userId);
    if (!this.sys.isActive()) return;
    if (res.error) {
      this.status.setText(res.error);
      return;
    }
    this.status.setText('');
    this.draw(res);
  }

  draw({ user: u, places, month, weekly }) {
    const P = CONFIG.noticePanel;
    const F = CONFIG.profilePanel;
    const { ui, colors } = CONFIG;
    const { width } = CONFIG.screen;
    const mine = u.id === server.id();
    const left = P.x + 24;

    const titles = [u.badge && medalLabel(u.badge), hasTrophy(u.bestFloor) && `${TROPHY_MARK} 실적왕 트로피`].filter(Boolean);
    addText(this, width / 2, F.nameY, `${nameMarks(u)}${u.name}${mine ? ' (나)' : ''}`, { color: colors.accent });
    if (titles.length) addText(this, width / 2, F.nameY + 16, titles.join('  ·  '), { size: 10, color: colors.textDim });

    const lines = [
      `⭐ 근속 Lv ${levelOfXp(u.xp)}  (경험치 ${u.xp.toLocaleString('ko-KR')} · 전체 ${places.level}등)`,
      `💵 번 돈 ${formatAmount('salary', u.salary)}  (전체 ${places.salary}등)`,
      `💳 복지포인트 ${formatAmount('welfare', u.welfare)}  (전체 ${places.welfare}등)`,
      `📅 이번 달: 돈 ${formatAmount('salary', month.salary)} · 복지 ${formatAmount('welfare', month.welfare)} · 경험치 ${month.xp}`,
      `🏢 칼퇴 ${u.clears}번 / ${u.runs}판${u.bestFloor ? ` · 가장 아래 ${u.bestFloor}층까지` : ''}`,
      `🔥 이번 주 도전(${weeklyFloor()}층): ${weekly ? `업무 ${weekly.tasks}건` : '아직 없음'}`,
    ];
    lines.forEach((line, i) => addText(this, left, F.statsY + i * F.lineGap, line, { size: ui.smallFontSize }).setOrigin(0, 0.5));

    // 받은 메달
    addText(this, left, F.medalsY - 4, `🏅 받은 메달 ${u.medals.length}개${mine && u.medals.length ? ' · 눌러서 프로필에 달기' : ''}`, { size: ui.smallFontSize, color: colors.accent }).setOrigin(0, 0.5);
    if (!u.medals.length) {
      addText(this, left, F.medalsY + F.medalGap, '매달 랭킹 1~3등이면 메달을 받아요', { size: 10, color: colors.textDim }).setOrigin(0, 0.5);
      return;
    }
    const colWidth = (P.width - 48) / F.medalColumns;
    const shown = u.medals.slice(-8).reverse();
    shown.forEach((m, i) => {
      const index = u.medals.indexOf(m);
      const x = left + (i % F.medalColumns) * colWidth;
      const y = F.medalsY + F.medalGap + Math.floor(i / F.medalColumns) * F.medalGap;
      const on = u.badge && u.badge.month === m.month && u.badge.board === m.board && u.badge.place === m.place;
      const t = addText(this, x, y, `${medalLabel(m)}${on ? ' ✔ 달았음' : ''}`, { size: ui.smallFontSize, color: on ? colors.accent : colors.text }).setOrigin(0, 0.5);
      if (!mine) return;
      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => t.setColor(colors.buttonHover));
      t.on('pointerout', () => t.setColor(on ? colors.accent : colors.text));
      t.on('pointerup', () => this.wear(on ? null : index));
    });
  }

  async wear(index) {
    this.sfx.play('levelUp');
    await server.setBadge(index);
    if (this.sys.isActive()) this.scene.restart({ id: this.userId, back: this.back });
  }

  close() {
    this.scene.stop();
    this.scene.resume(this.back);
  }
}
