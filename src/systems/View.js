import Phaser from 'phaser';
import { CONFIG } from '../config.js';

// 시즌 2 만화풍 화면 (config screen.render)
// (가운데 기준 확대면 화면에 붙은 것이 2x-480 자리로 밀린다. 그래서 고정 화면·UI 카메라는 왼쪽 위 기준)
// 게임 좌표는 480x270 그대로 두고, 실제 화면은 render 배(960x540)로 그린다. 카메라를 render 배 확대한다
// - fitCamera: 고정 화면 장면(엘리베이터·결과·가게·엔딩·승진)의 카메라. 좌표 (0,0)~(480,270)이 화면 전체
// - setupGameCameras: 게임 장면. 본 카메라는 주인공을 따라다니고, 화면에 붙은 것(scrollFactor 0, HUD)은 UI 카메라가 그린다
//   (확대한 본 카메라로 화면에 붙은 것을 그리면 가운데 기준으로 커져서 자리가 어긋난다)
// - 손가락·마우스 좌표(pointer.x)는 실제 화면 기준이라 toView 로 게임 좌표로 바꿔 쓴다
export const RENDER = CONFIG.screen.render;

// 왼쪽 위를 기준으로 render 배: 좌표 (x, y) → 화면 (x·render, y·render). 화면에 붙은 것(scrollFactor 0)도 같은 자리
export function fitCamera(scene, cam = scene.cameras.main) {
  cam.setOrigin(0, 0).setZoom(RENDER).setScroll(0, 0);
  return cam;
}

export function setupGameCameras(scene) {
  const { width, height } = CONFIG.screen;
  const main = scene.cameras.main.setZoom(RENDER);
  const ui = scene.cameras.add(0, 0, width * RENDER, height * RENDER).setName('ui');
  fitCamera(scene, ui);
  // 그리기 직전마다 나눈다: 화면에 붙은 것은 UI 카메라만, 나머지는 본 카메라만
  const split = () => {
    for (const obj of scene.children.list) obj.cameraFilter = obj.scrollFactorX === 0 ? main.id : ui.id;
  };
  scene.events.on(Phaser.Scenes.Events.PRE_RENDER, split);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.PRE_RENDER, split));
  return { main, ui };
}

// 손가락·마우스 위치를 게임 좌표로 (UI 기준)
export function toView(pointer) {
  return { id: pointer.id, x: pointer.x / RENDER, y: pointer.y / RENDER };
}

// 시즌 2 그림이 있으면 그 이름, 없으면 null
export function s2(scene, name) {
  const key = `s2-${name}`;
  return scene.textures.exists(key) ? key : null;
}

// 시즌 2 그림이 있으면 그것, 없으면 fallback (코드로 그린 도트)
export function artOr(scene, name, fallback) {
  return s2(scene, name) ?? fallback;
}

// 고정 화면(결과·엔딩)에 세우는 만화풍 주인공. facing: down | up | side(오른쪽을 본다)
// walk 면 걷기 그림을 넘기고, 아니면 그 방향으로 서 있는 그림 한 장 (entities/Player.js 와 같은 그림)
// 시즌 2 그림이 없으면 null (부르는 쪽이 옛 도트를 쓴다)
export function addHeroArt(scene, x, y, facing = 'down', { walk = false } = {}) {
  const key = (frame) => s2(scene, `hero-walk-${facing}-${frame}`);
  if (!key(3)) return null;
  const image = scene.add.image(x, y, key(walk ? 0 : 3)).setOrigin(0.5, CONFIG.art.footOrigin).setScale(1 / RENDER);
  if (walk) {
    let frame = 0;
    const timer = scene.time.addEvent({
      delay: 1000 / CONFIG.art.walkFps,
      loop: true,
      callback: () => {
        frame = (frame + 1) % 4;
        image.setTexture(key(frame));
      },
    });
    // 그림이 지워지면(엔딩에서 다음 장면으로 넘어가며 layer 를 지운다) 타이머도 멈춘다
    // (안 멈추면 지워진 그림을 바꾸다 오류가 나서 엔딩이 "이번 시즌 기록"에서 멈췄다, 12-10)
    image.once(Phaser.GameObjects.Events.DESTROY, () => timer.remove());
  }
  return image;
}

// 그림 배율: 시즌 2 그림은 render 배 크기로 만들어 두어서 1/render 로 줄여 쓴다
export function artScale(key) {
  return typeof key === 'string' && key.startsWith('s2-') ? 1 / RENDER : 1;
}
