import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { addButton } from '../systems/Button.js';
import Sfx from '../systems/Sfx.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 엘리베이터 위에 뜨는 알림 판 (시즌 2, 12-08): 업데이트 공지, 출석 도장
// 받는 값: { header, pages: [{ title, lines }], doneLabel, closable, onDone(finished) }
//   마지막 장에서 doneLabel 버튼을 누르면 onDone(true). closable 이면 "나중에"로 닫을 수 있고 onDone(false)
// 닫으면 엘리베이터(Title) 장면을 다시 움직인다
export default class NoticeScene extends Phaser.Scene {
  constructor() {
    super('Notice');
  }

  create({ header = '', pages = [], doneLabel = '확인', closable = false, onDone, page = 0, stamp = null }) {
    fitCamera(this);
    this.closing = false;
    this.data_ ={ header, pages, doneLabel, closable, onDone, stamp };
    this.sfx = new Sfx(this);
    const P = CONFIG.noticePanel;
    const { ui, colors } = CONFIG;
    const { width, height } = CONFIG.screen;
    this.page = Phaser.Math.Clamp(page, 0, Math.max(0, pages.length - 1));
    const current = pages[this.page] ?? { title: '', lines: [] };

    this.add.rectangle(0, 0, width, height, toColor(colors.outline), 0.75).setOrigin(0).setInteractive();
    this.add.rectangle(P.x, P.y, P.width, P.height, 0x2a2238).setOrigin(0).setStrokeStyle(ui.bodyStroke, toColor(colors.accent));

    if (header) addText(this, width / 2, P.y + P.pageY - 10, header, { size: ui.smallFontSize, color: colors.textDim });
    // 몇 번째 장인지는 장 제목 줄 오른쪽 (맨 위는 긴 공지 제목, 아래는 버튼이 차지)
    if (pages.length > 1) addText(this, P.x + P.width - 12, P.y + P.titleY, `${this.page + 1} / ${pages.length}`, { size: ui.smallFontSize, color: colors.textDim }).setOrigin(1, 0.5);
    addText(this, width / 2, P.y + P.titleY, current.title, { color: colors.accent });
    addText(this, width / 2, P.y + P.bodyY, current.lines.map((l) => `· ${l}`).join('\n'), {
      size: ui.smallFontSize,
      wrap: P.bodyWrap,
      align: 'left',
    }).setOrigin(0.5, 0).setLineSpacing(8);

    if (stamp) this.drawStamp(stamp);

    const last = this.page >= pages.length - 1;
    const by = P.y + P.buttonY - P.button.height / 2 - 8;
    const step = P.button.width + P.buttonGap;
    const buttons = [];
    if (this.page > 0) buttons.push(['◀ 이전', () => this.go(-1)]);
    buttons.push(last ? [doneLabel, () => this.finish(true)] : ['다음 ▶', () => this.go(1)]);
    if (closable) buttons.push(['나중에', () => this.finish(false)]);
    const startX = width / 2 - ((buttons.length - 1) * step) / 2;
    buttons.forEach(([label, fn], i) => addButton(this, startX + i * step, by, label, fn, P.button));

    const keys = this.input.keyboard;
    const once = (fn) => (e) => !e.repeat && fn();
    keys?.on('keydown-ENTER', once(() => (last ? this.finish(true) : this.go(1))));
    keys?.on('keydown-SPACE', once(() => (last ? this.finish(true) : this.go(1))));
    keys?.on('keydown-RIGHT', once(() => !last && this.go(1)));
    keys?.on('keydown-LEFT', once(() => this.page > 0 && this.go(-1)));
    if (closable) keys?.on('keydown-ESC', once(() => this.finish(false)));
  }

  // 출석 도장: 최근 7일 칸, 오늘 칸에 도장이 쾅
  drawStamp({ days, today }) {
    const P = CONFIG.noticePanel;
    const { width } = CONFIG.screen;
    const { colors } = CONFIG;
    const size = 38;
    const gap = 8;
    const y = P.y + P.height - 92;
    const startX = width / 2 - (7 * size + 6 * gap) / 2 + size / 2;
    const names = ['일', '월', '화', '수', '목', '금', '토'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - 6 + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const x = startX + i * (size + gap);
      this.add.rectangle(x, y, size, size, 0x3a3048).setStrokeStyle(1, toColor(colors.textDim));
      addText(this, x, y - size / 2 - 7, names[d.getDay()], { size: 10, color: colors.textDim });
      if (!days.includes(key)) continue;
      const isToday = i === 6;
      const mark = addText(this, x, y, '출근', { size: 12, color: '#ff5a5a', stroke: 0 }).setAngle(-12);
      const ring = this.add.circle(x, y, size / 2 - 4).setStrokeStyle(2, 0xff5a5a);
      if (isToday) {
        // 도장 쾅: 크게 시작해서 줄어든다
        [mark, ring].forEach((o) => o.setScale(2.4).setAlpha(0));
        this.tweens.add({ targets: [mark, ring], scale: 1, alpha: 1, duration: 260, delay: 350, ease: 'Back.easeOut', onStart: () => this.sfx.play('ping') });
      }
    }
  }

  go(step) {
    this.sfx.play('ping');
    this.scene.restart({ ...this.data_, page: this.page + step });
  }

  finish(done) {
    if (this.closing) return;
    this.closing = true;
    if (done) this.sfx.play('levelUp');
    const { onDone } = this.data_;
    this.scene.stop();
    this.scene.resume('Title');
    onDone?.(done);
  }
}
