import Phaser from 'phaser';
import { CONFIG } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import GameScene from './scenes/GameScene.js';
import ResultScene from './scenes/ResultScene.js';
import ShopScene from './scenes/ShopScene.js';
import EndingScene from './scenes/EndingScene.js';
import LevelUpScene from './scenes/LevelUpScene.js';
import NoticeScene from './scenes/NoticeScene.js';
import RankScene from './scenes/RankScene.js';
import ProfileScene from './scenes/ProfileScene.js';
import CodexScene from './scenes/CodexScene.js';
import Fullscreen from './systems/Fullscreen.js';
import SoundToggle from './systems/SoundToggle.js';

// 실제 화면 크기 = 게임 좌표 × render (시즌 2 만화풍, systems/View.js)
const { backgroundColor, render } = CONFIG.screen;
const width = CONFIG.screen.width * render;
const height = CONFIG.screen.height * render;

const parent = document.getElementById('game');
const rotateHint = document.getElementById('rotate-hint');
const rotateText = document.getElementById('rotate-text');

// 휴대폰 주소창이 나타나거나 사라져도 실제로 보이는 영역 기준으로 계산한다
function visibleArea() {
  const vv = window.visualViewport;
  return vv
    ? { w: vv.width, h: vv.height, top: vv.offsetTop, left: vv.offsetLeft }
    : { w: window.innerWidth, h: window.innerHeight, top: 0, left: 0 };
}

// 확대값. 시즌 2 만화풍은 부드럽게 그리므로 정수배가 아니어도 된다: 보이는 영역을 꽉 채우는 비율
// device 는 게임 좌표 1칸이 화면 표시 단위(CSS px) 몇 개인지. 1보다 작으면(창이 480x270보다 작으면) 글자를 읽기 어렵다
function fitZoom({ w, h }) {
  const css = Math.min(w / width, h / height);
  return { device: css * render, css };
}

// 한 프레임에서 오류가 나도 게임 전체가 멈추지 않게 (12-10)
// Phaser 는 프레임 처리 중 오류가 나면 다음 프레임을 예약하지 못해 화면이 그대로 굳는다 (13층 엔딩 멈춤이 이랬다)
// 오류는 콘솔에 한 번씩만 남기고 다음 프레임은 계속 돈다
const stepFrame = Phaser.Game.prototype.step;
const loggedErrors = new Set();
Phaser.Game.prototype.step = function guardedStep(time, delta) {
  try {
    stepFrame.call(this, time, delta);
  } catch (err) {
    const key = String(err?.stack ?? err).slice(0, 300);
    if (!loggedErrors.has(key)) {
      loggedErrors.add(key);
      console.error('프레임 오류 (게임은 계속)', err);
    }
  }
};

const area = visibleArea();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  width,
  height,
  backgroundColor,
  // 시즌 2 만화풍: 부드럽게 그린다 (코드로 그린 도트는 그림마다 또렷하게, art/pixel.js)
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    zoom: fitZoom(area).css,
  },
  input: {
    activePointers: CONFIG.input.activePointers,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 } },
  },
  scene: [BootScene, TitleScene, GameScene, LevelUpScene, ResultScene, ShopScene, EndingScene, NoticeScene, RankScene, ProfileScene, CodexScene],
});

let lastLayout = '';

function layout() {
  if (!game.isBooted) return;
  const a = visibleArea();
  // 아이폰은 주소창이 움직이거나 페이지가 살짝 튈 때마다 이 이벤트가 계속 온다
  // 크기·위치가 그대로면 다시 배치하지 않는다 (다시 배치하면 끌고 있던 조이스틱이 풀렸다)
  const key = `${a.w}x${a.h}@${a.top},${a.left}/${window.devicePixelRatio}`;
  if (key === lastLayout) return;
  lastLayout = key;
  Object.assign(parent.style, {
    width: `${a.w}px`,
    height: `${a.h}px`,
    top: `${a.top}px`,
    left: `${a.left}px`,
  });

  const zoom = fitZoom(a);
  // 이 게임은 가로 전용. 세로로 든 휴대폰은 들어가더라도 너무 작아서 돌려 달라고 한다
  const portraitPhone = a.h > a.w && (navigator.maxTouchPoints > 0 || window.matchMedia('(any-pointer: coarse)').matches);
  const tooSmall = zoom.device < 1 || portraitPhone;
  rotateHint.hidden = !tooSmall;
  // 세로 휴대폰이면 회전 안내(전체화면으로 가로 고정 버튼과 함께), 그 외에는 창 크기 안내
  fullscreen.setRotateMode(portraitPhone);
  if (tooSmall) {
    rotateText.textContent = portraitPhone ? '휴대폰을 가로로 돌려주세요' : '창을 조금 더 크게 늘려주세요';
    if (game.loop.running) game.loop.sleep();
  } else {
    game.scale.setZoom(zoom.css);
    if (!game.loop.running) game.loop.wake();
  }
  game.scale.refresh();
}

// 개발 서버에서만: 자동 시험(src/dev/sim.js)이 게임을 직접 돌린다. 배포 빌드에는 들어가지 않는다
if (import.meta.env.DEV) {
  window.__game = game;
  import('./dev/sim.js').then(({ installSim }) => installSim(game));
}

const fullscreen = new Fullscreen(layout);
new SoundToggle();

// 게임 루프가 준비된 뒤에 배치를 시작해야 sleep/wake가 꼬이지 않는다
game.events.once(Phaser.Core.Events.READY, layout);
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', layout);
window.visualViewport?.addEventListener('resize', layout);
window.visualViewport?.addEventListener('scroll', layout);
