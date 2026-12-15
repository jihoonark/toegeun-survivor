import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { fitCamera } from '../systems/View.js';
import { addText } from '../systems/Text.js';
import { requestFullscreen } from '../systems/Fullscreen.js';
import { music } from '../systems/Music.js';
import Sfx from '../systems/Sfx.js';
import { progress } from '../systems/Progress.js';
import { FLOORS } from '../data/floors.js';
import { addButton } from '../systems/Button.js';
import { wallet } from '../systems/Wallet.js';
import { WALLETS, formatAmount } from '../data/benefits.js';
import { SHOPS } from '../data/shop.js';
import { profile } from '../systems/Profile.js';
import { openNameDialog } from '../systems/NameDialog.js';
import { openAccountDialog } from '../systems/AccountDialog.js';
import { UPDATES } from '../data/updates.js';
import { server } from '../systems/Server.js';
import { cloudSave } from '../systems/CloudSave.js';
import { TROPHY_FLOOR, TROPHY_MARK, medalLabel, weeklyFloor } from '../data/challenge.js';

const toColor = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

// 시작 화면 = 엘리베이터 버튼판 (GAME_SPEC.md 12장 "판 구조")
// 1~15층 버튼 중 열린 층만 불이 들어오고 누를 수 있다. 앞 층을 클리어하면 다음 층 버튼에 불이 들어온다 (systems/Progress.js)
// 층 버튼을 누르면 바로 출발. 키보드는 ↑↓(←→)로 열린 층을 고르고 Enter·Space 로 출발
export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    fitCamera(this); // 시즌 2: 960x540 화면에 게임 좌표 480x270 을 꽉 채운다
    // 브라우저는 첫 클릭·터치 전까지 소리를 막아 두므로, 누르는 순간부터 들린다
    music.use(this).play('title');
    this.sfx = new Sfx(this);
    const { width, height } = CONFIG.screen;
    const { ui, colors } = CONFIG;
    const E = ui.elevator;

    addText(this, width / 2, E.titleY, '퇴근서바이벌', { size: ui.titleFontSize, color: colors.accent });
    addText(this, width / 2, E.hintY, '엘리베이터 버튼을 눌러 출발', { size: ui.smallFontSize, color: colors.textDim });

    // 버튼판과 층 표시창
    const p = E.panel;
    const g = this.add.graphics();
    const o = p.outline;
    g.fillStyle(toColor(colors.outline)).fillRoundedRect(p.x - o, p.y - o, p.width + o * 2, p.height + o * 2, p.radius + o);
    g.fillStyle(E.colors.panel).fillRoundedRect(p.x, p.y, p.width, p.height, p.radius);
    const sh = p.shade;
    g.fillStyle(E.colors.panelDark).fillRect(p.x + sh.inset, p.y + p.height - sh.bottom, p.width - sh.inset * 2, sh.height);
    const d = E.display;
    const cx = p.x + p.width / 2;
    g.fillStyle(E.colors.display).fillRect(cx - d.width / 2, d.y, d.width, d.height);
    this.displayText = addText(this, cx, d.y + d.height / 2, '', { size: ui.bodyFontSize, color: E.colors.displayText, stroke: 0 });

    this.buttons = [];
    const b = E.button;
    for (let row = 0; row < E.rows; row++) {
      for (let col = 0; col < E.columns; col++) {
        const id = E.rows * E.columns - E.columns * (row + 1) + col + 1;
        this.buttons.push(this.addFloorButton(id, b.startX + col * b.gapX, b.startY + row * b.gapY));
      }
    }

    // 오른쪽: 고른 층 설명
    const info = E.info;
    this.infoName = addText(this, info.x, info.nameY, '', { size: ui.bodyFontSize });
    this.infoStatus = addText(this, info.x, info.statusY, '', { size: ui.smallFontSize, wrap: info.wrap });
    this.infoIntro = addText(this, info.x, info.introY, '', { size: ui.smallFontSize, color: colors.textDim, wrap: info.wrap });
    const prompt = addText(this, info.x, info.promptY, '버튼을 누르거나 Enter', { size: ui.smallFontSize });
    this.tweens.add({ targets: prompt, alpha: ui.blinkMinAlpha, duration: ui.blinkDuration, yoyo: true, repeat: -1 });

    // 왼쪽: 지갑과 두 가게 (5화, scenes/ShopScene.js)
    const T = CONFIG.shop.title;
    this.walletText = addText(this, T.x, T.walletY, '', { size: ui.smallFontSize, color: colors.accent });
    this.refreshWallet();
    Object.keys(SHOPS).forEach((shopId, i) => {
      addButton(this, T.x, T.firstY + i * T.gap, SHOPS[shopId].name, () => this.openShop(shopId), T.button);
    });
    // 가게 아래: 📖 사내 도감 (시즌 2, scenes/CodexScene.js)
    addButton(this, T.x, T.firstY + Object.keys(SHOPS).length * T.gap, '📖 사내 도감', () => this.openCodex(), T.button);
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.refreshWallet();
      this.refreshProfile();
      this.saveToCloud(); // 가게에서 샀거나 도감을 봤다
    });

    // 왼쪽 위: 내 프로필 칸 (닉네임 ✎, 근속 레벨, 출석), 오른쪽 위: 📢 공지 (시즌 2, 12-08)
    this.addProfileCard();
    const NB = CONFIG.profile.noticeButton;
    addButton(this, NB.x, NB.y, '📢 공지', () => this.openNotice(this.pickNotice(), true), NB);
    addButton(this, NB.x, NB.y + NB.height + 6, '🏆 랭킹', () => this.openRank(), NB);
    addText(this, NB.x + NB.width / 2, NB.y + (NB.height + 6) * 2, `🔥 이번 주 도전 ${weeklyFloor()}층`, { size: 10, color: colors.accent }).setOrigin(1, 0.5);

    // 그림 출처 표기 자리 (GAME_SPEC.md 5장). 시즌 2는 AI로 그린 만화풍 그림 (art_src/season2)
    addText(this, width / 2, height - ui.title.creditBottom, '그림: AI로 그린 만화풍 그래픽', { size: ui.smallFontSize, color: colors.textDim });

    this.leaving = false;
    // 지금 누르고 있는 버튼과 손가락 (같은 손가락으로 같은 버튼에서 뗐을 때만 출발)
    this.pressing = null;
    this.select(progress.suggested());

    const keys = this.input.keyboard;
    const move = (step) => (e) => !e.repeat && this.moveSelection(step);
    keys?.on('keydown-UP', move(1));
    keys?.on('keydown-RIGHT', move(1));
    keys?.on('keydown-DOWN', move(-1));
    keys?.on('keydown-LEFT', move(-1));
    const go = (e) => !e.repeat && this.depart(this.selected);
    keys?.on('keydown-ENTER', go);
    keys?.on('keydown-SPACE', go);

    // 들어오자마자 차례로: 로그인 안 했으면 가입·로그인 → 오늘 첫 방문이면 출석 도장 → 안 본 업데이트 공지 (오래된 것부터)
    this.popups = [];
    if (!server.registered()) this.popups.push(() => this.openAccount(profile.name() ? 'login' : 'signup'));
    const checked = profile.checkIn();
    if (checked) {
      const A = CONFIG.attendance;
      wallet.grant(A.wallet, A.reward);
      this.refreshWallet();
      this.refreshProfile();
      this.popups.push(() => this.showAttendance(checked));
    }
    UPDATES.filter((u) => !profile.noticeSeen(u.id)).reverse().forEach((u) => this.popups.push(() => this.openNotice(u, true)));
    this.time.delayedCall(250, () => this.nextPopup());
    cloudSave.watch();
    this.syncServer();
  }

  // 이어하기 저장 (systems/CloudSave.js): 바뀐 것이 있으면 서버에 올리고 프로필 칸의 ☁️ 표시를 고친다
  async saveToCloud() {
    await cloudSave.upload();
    if (this.sys.isActive() || this.scene.isPaused()) this.refreshProfile();
  }

  nextPopup() {
    if (this.leaving) return;
    const next = this.popups?.shift();
    next?.();
  }

  // 팝업을 닫으면 다음 팝업
  afterPopup() {
    this.refreshWallet();
    this.refreshProfile();
    this.time.delayedCall(200, () => this.nextPopup());
  }

  addProfileCard() {
    const C = CONFIG.profile.card;
    const { ui, colors } = CONFIG;
    this.nameText = addText(this, C.x, C.nameY, '', { size: ui.smallFontSize, origin: 0 }).setOrigin(0, 0.5);
    // 로그인 안 했으면 가입·로그인 창, 했으면 닉네임 바꾸기 (이메일·로그아웃)
    this.nameText.setInteractive({ useHandCursor: true }).on('pointerup', () => (server.registered() ? this.editName(false) : this.openAccount('signup')));
    this.levelText = addText(this, C.x, C.levelY, '', { size: ui.smallFontSize, color: colors.accent }).setOrigin(0, 0.5);
    // 레벨 줄을 누르면 내 프로필 (메달 달기)
    this.levelText.setInteractive({ useHandCursor: true }).on('pointerup', () => this.openMyProfile());
    this.levelBar = this.add.graphics();
    this.attendText = addText(this, C.x, C.attendY, '', { size: 10, color: colors.textDim }).setOrigin(0, 0.5);
    this.cloudText = addText(this, C.x, C.attendY + C.cloudGap, '', { size: 9, color: colors.textDim }).setOrigin(0, 0.5);
    this.refreshProfile();
  }

  refreshProfile() {
    if (!this.nameText) return;
    const C = CONFIG.profile.card;
    const name = profile.name();
    this.nameText.setText(!server.registered() ? '👤 가입 / 로그인 ✎' : `${progress.isCleared(TROPHY_FLOOR) ? TROPHY_MARK : '👤'} ${name || '이름 없음'} ✎`);
    const lv = profile.level();
    this.levelText.setText(`⭐ 근속 Lv ${lv.level}  ${lv.xp}/${lv.need}`);
    this.levelBar.clear();
    this.levelBar.fillStyle(0x3a3048).fillRect(C.x, C.barY, C.barWidth, C.barHeight);
    this.levelBar.fillStyle(0xffd23f).fillRect(C.x, C.barY, Math.round((C.barWidth * lv.xp) / lv.need), C.barHeight);
    this.levelBar.lineStyle(1, 0x1a1420).strokeRect(C.x, C.barY, C.barWidth, C.barHeight);
    const a = profile.attendance();
    this.attendText.setText(`📅 출석 연속 ${a.streak}일 · 이달 ${a.monthCount}일`);
    // 이어하기 저장 상태 (systems/CloudSave.js). 등록 전이면 이 브라우저에만 남는다
    const cloud = !server.registered()
      ? '☁️ 가입하면 계정에 저장'
      : ({ saved: '☁️ 서버에 저장됨', saving: '☁️ 저장 중…', offline: '☁️ 인터넷 연결되면 저장', moved: '☁️ 다른 기기로 옮겨짐' }[cloudSave.state()] ?? '☁️ 서버 저장 켜짐');
    this.cloudText.setText(cloud);
  }

  // 닉네임 바꾸기 창 (로그인한 뒤). 아래에 로그인한 이메일과 로그아웃
  async editName() {
    if (this.leaving || this.naming) return;
    this.naming = true;
    this.pressing = null;
    this.scene.pause();
    let reload = false;
    await openNameDialog({
      current: profile.name(),
      email: server.email(),
      submit: async (name) => {
        const res = await server.rename(name);
        if (res.error) return res.error;
        profile.setName(name);
        return null;
      },
      // 로그아웃: 마지막 기록을 올리고 이 브라우저의 기록을 지운 뒤 처음 화면으로
      logout: async () => {
        const problem = await cloudSave.clearAfterUpload();
        if (problem) return `${problem} (기록을 못 올려서 로그아웃하지 않았어요)`;
        await server.logout();
        server.forget();
        reload = true;
        return null;
      },
    });
    this.naming = false;
    if (reload) {
      window.location.reload();
      return;
    }
    this.scene.resume();
    this.refreshProfile();
  }

  // 이메일 가입·로그인 창 (12-10, systems/AccountDialog.js)
  //   attach: 닉네임만 등록한 예전 기기 → 그 사원에 이메일을 붙인다 (기록 그대로)
  //   로그인하면 계정에 저장된 기록을 받아 이 브라우저 것과 합치고 화면을 새로 연다
  async openAccount(mode = 'signup', { attach = false, message = '' } = {}) {
    if (this.leaving || this.naming) return;
    this.naming = true;
    this.pressing = null;
    this.scene.pause();
    let reload = false;
    await openAccountDialog({
      mode,
      attach,
      message,
      name: profile.name(),
      signup: async (data) => {
        const res = await server.signup(data);
        if (res.error) return res.error;
        profile.setName(res.user.name);
        this.syncBonuses();
        await cloudSave.upload(true); // 이 브라우저 기록을 새 계정에
        return null;
      },
      login: async (data) => {
        const res = await server.login(data);
        if (res.error) return res.error;
        reload = await cloudSave.pull(res.user.name);
        if (!reload) {
          profile.setName(res.user.name);
          await cloudSave.upload(true);
        }
        return null;
      },
    });
    this.naming = false;
    if (reload) {
      window.location.reload();
      return;
    }
    this.scene.resume();
    this.afterPopup();
  }

  // 랭킹 서버와 맞추기: 출석·다 본 공지 보상도 서버 장부에 (서버가 중복은 거른다)
  // 서버에 이 기기 열쇠가 없으면(서버 기록을 지웠다) 열쇠를 버리고 가입·로그인을 묻는다
  // 닉네임만 등록한 예전 기기면 이메일을 붙이자고 한 번 묻는다
  async syncServer() {
    if (!server.registered()) return;
    const me = await server.me();
    if (me.status === 401) {
      server.forget();
      this.refreshProfile();
      this.popups.unshift(() => this.openAccount('signup', { message: '다시 가입하거나 로그인해 주세요' }));
      if (!this.scene.isPaused()) this.nextPopup();
      return;
    }
    // 서버에서 기록을 옮겨 넣었으면 받아서 이 브라우저 것과 합치고 화면을 새로 연다
    if (me.pull && (await cloudSave.pull(me.user?.name))) {
      window.location.reload();
      return;
    }
    if (me.user && !me.user.email) {
      this.popups.unshift(() => this.openAccount('signup', { attach: true }));
      if (!this.scene.isPaused()) this.nextPopup();
    } else if (me.user?.email) server.rememberEmail(me.user.email);
    this.syncBonuses();
    this.saveToCloud();
  }

  async syncBonuses() {
    if (profile.attendance().today) server.attend();
    for (const u of UPDATES) if (profile.noticeSeen(u.id)) server.notice(u.id);
    // 지난달 랭킹 1~3등 메달 보상이 있으면 알림 → 받기를 누르면 게임 지갑에
    const me = await server.me();
    if (!me.awards?.length || !this.sys.isActive() && !this.scene.isPaused()) return;
    this.popups.push(() => this.showAwards(me.awards));
    if (!this.scene.isPaused()) this.nextPopup();
  }

  showAwards(awards) {
    const R = CONFIG.ranking;
    const total = awards.reduce((sum, a) => sum + a.reward, 0);
    this.launchNotice({
      header: '🏅 지난달 랭킹 보상',
      pages: [{
        title: '🎉 지난달 랭킹에 들었어요!',
        lines: [
          ...awards.map((a) => medalLabel(a)),
          `보상 💵 ${formatAmount(R.wallet, total)}`,
          '메달은 🏆 랭킹 → 내 이름 → 프로필에서 달 수 있어요',
        ],
      }],
      doneLabel: `${formatAmount(R.wallet, total)} 받기`,
      onDone: () => {
        wallet.grant(R.wallet, total);
        server.claim();
        this.afterPopup();
      },
    });
  }

  // 내 프로필 (등록했을 때만)
  openMyProfile() {
    if (this.leaving || !server.registered()) return this.openAccount('signup');
    this.pressing = null;
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Profile', { id: server.id(), back: 'Title' });
  }

  showAttendance(checked) {
    const A = CONFIG.attendance;
    this.launchNotice({
      header: '출석 체크',
      pages: [{
        title: '📅 오늘도 출근 완료!',
        lines: [
          `출석 보상 💵 +${formatAmount(A.wallet, A.reward)}`,
          `연속 출석 ${checked.streak}일 · 이번 달 ${checked.monthCount}일`,
        ],
      }],
      stamp: { days: checked.days, today: new Date() },
      doneLabel: '확인',
      onDone: () => this.afterPopup(),
    });
  }

  // 📢 버튼: 안 본 공지 중 가장 오래된 것, 다 봤으면 가장 최근 공지
  pickNotice() {
    return [...UPDATES].reverse().find((u) => !profile.noticeSeen(u.id)) ?? UPDATES[0];
  }

  openNotice(update, closable) {
    if (!update) return;
    const N = CONFIG.notice;
    const fresh = !profile.noticeSeen(update.id);
    this.launchNotice({
      header: `📢 ${update.date} 업데이트 · ${update.title}`,
      pages: update.pages,
      doneLabel: fresh ? `${formatAmount(N.wallet, N.reward)} 받기` : '다 봤어요',
      closable,
      onDone: (finished) => {
        if (finished && profile.markNoticeSeen(update.id)) {
          wallet.grant(N.wallet, N.reward);
          server.notice(update.id);
        }
        this.afterPopup();
      },
    });
  }

  openRank() {
    if (this.leaving) return;
    this.pressing = null;
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Rank', {});
  }

  openCodex() {
    if (this.leaving) return;
    this.pressing = null;
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Codex', { back: 'Title' });
  }

  launchNotice(data) {
    if (this.leaving) return;
    this.pressing = null;
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Notice', data);
  }

  refreshWallet() {
    const have = wallet.balance();
    this.walletText.setText(Object.keys(WALLETS).map((k) => `${WALLETS[k].icon} ${formatAmount(k, have[k])}`).join('\n'));
  }

  openShop(shopId) {
    if (this.leaving) return;
    this.pressing = null;
    this.sfx.play('ping');
    this.scene.pause();
    this.scene.launch('Shop', { shopId });
  }

  addFloorButton(id, x, y) {
    const E = CONFIG.ui.elevator;
    const floor = FLOORS.find((f) => f.id === id);
    const open = !!floor && progress.isOpen(id);
    const fill = open ? E.colors.lit : floor ? E.colors.locked : E.colors.unbuilt;
    const r = E.button.radius;
    const ring = this.add.graphics();
    const circle = this.add.circle(x, y, r, fill).setStrokeStyle(E.button.outline, toColor(CONFIG.colors.outline));
    const label = addText(this, x, y, String(id), {
      size: CONFIG.ui.smallFontSize,
      color: open ? CONFIG.colors.outline : E.colors.lockedText,
      stroke: 0,
    });
    if (open && progress.isCleared(id)) {
      addText(this, x + r, y - r, '✓', { size: CONFIG.ui.smallFontSize, color: E.colors.clearMark, stroke: CONFIG.ui.bodyStroke });
    }
    // 휴대폰에서 누르기 쉽게 그림보다 넓게 받는다
    circle.setInteractive(new Phaser.Geom.Circle(r, r, r + E.button.touchPad), Phaser.Geom.Circle.Contains);
    circle.on('pointerdown', (pointer) => (this.pressing = { id, pointerId: pointer.id }));
    circle.on('pointerout', (pointer) => {
      if (this.pressing?.pointerId === pointer.id) this.pressing = null;
    });
    circle.on('pointerup', (pointer) => {
      const same = this.pressing?.id === id && this.pressing.pointerId === pointer.id;
      this.pressing = null;
      if (!same) return;
      if (pointer.wasTouch && CONFIG.fullscreen.autoOnTouchStart) requestFullscreen();
      this.select(id);
      this.depart(id);
    });
    return { id, x, y, open, built: !!floor, ring, circle, label };
  }

  select(id) {
    const E = CONFIG.ui.elevator;
    this.selected = id;
    for (const button of this.buttons) {
      button.ring.clear();
      if (button.id !== id) continue;
      const s = E.button.selectedRing;
      button.ring.lineStyle(s.width, E.colors.selected).strokeCircle(button.x, button.y, E.button.radius + s.gap);
    }
    const floor = FLOORS.find((f) => f.id === id);
    this.displayText.setText(`▼ ${id}`);
    this.infoName.setText(floor ? `${floor.name} · ${floor.zone}` : `${id}층`);
    let status;
    const ending = FLOORS[FLOORS.length - 1];
    // 마지막 층을 깨면 바로 아래층 버튼에 "시즌 3 준비 중"
    if (!floor && id === ending.id - 1 && progress.isCleared(ending.id)) status = '🚧 시즌 3 회의실 층 준비 중';
    else if (!floor) status = '아직 공사 중인 층';
    else if (!progress.isOpen(id)) status = `🔒 ${progress.previousName(id)}을 클리어하면 열려요`;
    else if (progress.isCleared(id)) status = '✓ 클리어한 층';
    else status = '처음 가는 층';
    if (floor && id === weeklyFloor() && progress.isOpen(id)) status += '\n🔥 이번 주 도전 층! 업무를 많이 처리해 보세요';
    this.infoStatus.setText(status).setColor(floor && progress.isOpen(id) ? CONFIG.colors.accent : CONFIG.colors.textDim);
    this.infoIntro.setText(floor?.intro ?? '');
  }

  // 열린 층끼리만 위아래로
  moveSelection(step) {
    const open = FLOORS.filter((f) => progress.isOpen(f.id)).map((f) => f.id).sort((a, b) => a - b);
    const i = open.indexOf(this.selected);
    const next = open[Phaser.Math.Clamp((i < 0 ? 0 : i) + step, 0, open.length - 1)];
    if (next !== undefined) this.select(next);
  }

  // 열린 층이면 문이 닫히는 소리와 함께 출발, 잠긴 층이면 버튼이 흔들린다
  depart(id) {
    if (this.leaving) return;
    const button = this.buttons.find((x) => x.id === id);
    if (!button?.open) {
      this.sfx.play('hurt');
      const s = CONFIG.ui.elevator.shake;
      if (button) this.tweens.add({ targets: [button.circle, button.label], x: `+=${s.distance}`, duration: s.duration, yoyo: true, repeat: s.repeat });
      return;
    }
    this.leaving = true;
    this.sfx.play('ping');
    const press = CONFIG.ui.elevator.press;
    this.tweens.add({ targets: button.circle, scale: press.scale, duration: press.duration, yoyo: true });
    this.time.delayedCall(CONFIG.ui.elevator.startDelay, () => this.scene.start('Game', { floor: id }));
  }
}
