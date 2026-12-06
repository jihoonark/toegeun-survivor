import { CONFIG } from '../config.js';

const { ui, colors } = CONFIG;

// 글자 크기별 기본 외곽선 두께
function strokeFor(size) {
  if (size >= ui.titleFontSize) return ui.titleStroke;
  if (size >= ui.bodyFontSize) return ui.bodyStroke;
  return ui.smallStroke;
}

// 화면 글자는 모두 이 함수로 만든다
// wrap: 이 너비(px)를 넘으면 줄을 바꾼다. align: 여러 줄일 때 정렬
export function addText(scene, x, y, content, { size = ui.bodyFontSize, color = colors.text, origin = 0.5, stroke, wrap, align = 'center' } = {}) {
  return scene.add
    .text(x, y, content, {
      fontFamily: ui.fontFamily,
      fontSize: `${size}px`,
      color,
      stroke: colors.outline,
      strokeThickness: stroke ?? strokeFor(size),
      align,
      ...(wrap && { wordWrap: { width: wrap, useAdvancedWrap: true } }),
      // 화면을 render 배로 확대해 그리므로 글자도 그만큼 촘촘하게 만들어 흐려지지 않게
      resolution: CONFIG.screen.render,
    })
    .setOrigin(origin);
}
