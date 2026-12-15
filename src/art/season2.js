// 시즌 2 만화풍 그림 목록 (public/s2/*.png, art_src/season2/export_game.py 가 만든다)
// 불러온 그림은 's2-<이름>' 으로 쓴다 (systems/View.js 의 s2()). 파일이 없으면 그 자리는 코드로 그린 도트를 그대로 쓴다
// 걷기·액션 그림이 있는 사람 캐릭터 (몬스터 데이터의 art)
export const BOSS_ARTS = ['team-lead', 'neighbor-manager', 'facilitator', 'callcenter-lead', 'sales-king'];

export const S2_IMAGES = [
  'hero',
  'enemy-email', 'enemy-pptx', 'enemy-deadline', 'enemy-meeting', 'enemy-postit', 'enemy-client-call',
  'enemy-team-lead', 'enemy-neighbor-manager', 'enemy-facilitator',
  'desk', 'desk-messy', 'my-desk', 'plant', 'copier', 'water', 'cabinet', 'shelf', 'meeting-table', 'whiteboard', 'exit-door',
  'floor-15', 'floor-14', 'floor-13',
  'wall-sunset',
  // 주인공 걷기 (앞·뒤·옆 각 4장, 옆은 오른쪽을 본다. art_src/season2/hero/cut_walk.py)
  ...['down', 'up', 'side'].flatMap((dir) => [0, 1, 2, 3].map((i) => `hero-walk-${dir}-${i}`)),
  // 무기·아이템·줍는 것·아이콘·계단 (art_src/season2/objects/cut_objects.py)
  'proj-americano', 'proj-corporate-card', 'proj-staple', 'proj-resignation',
  'item-energy-drink', 'item-multivitamin',
  'pickup-document', 'pickup-bomb',
  'benefit-envelope', 'benefit-bonus', 'benefit-holiday', 'benefit-welfareCard', 'benefit-mealTicket',
  'stairs', 'icon-lock', 'icon-alert', 'npc-folder',
  // 시즌 2 새 무기 아이콘·필살기 컷인 (objects/cut_new_weapons.py)
  'proj-lanyard', 'proj-glasses', 'proj-slippers', 'cutin-hero',
  // 진화 무기 아이콘·큰 그림, 짝 아이템 (evolve/cut.py)
  ...['cold-brew', 'access-vortex', 'overtime-glasses', 'commute-jump'].flatMap((id) => [`proj-${id}`, `evo-${id}`]),
  'item-tumbler', 'item-access-card',
  // 12층 콜센터 (floor12/cut12.py)
  'floor-12', 'desk-call', 'desk-ringing', 'target-board', 'coffee-station',
  'enemy-complaint', 'enemy-quote', 'enemy-quote-small',
  // 11층 실적 그래프 (floor11/cut11.py)
  'floor-11', 'desk-sales', 'graph-board', 'sales-whiteboard', 'enemy-sales-chart', 'enemy-sales-pressure',
  // 10층 영업왕 (floor10/cut10.py)
  'floor-10', 'desk-king', 'trophy-cabinet', 'trophy-stand', 'enemy-company-dinner', 'shot-card',
  // 선배 NPC 걷기
  ...['down', 'up', 'side'].flatMap((dir) => [0, 1, 2, 3].map((i) => `npc-senior-walk-${dir}-${i}`)),
  // 상사 걷기·액션 자세 (art_src/season2/enemies/cut_boss_motion.py). 액션은 오른쪽을 본다
  ...BOSS_ARTS.flatMap((art) => [
    ...['down', 'up', 'side'].flatMap((dir) => [0, 1, 2, 3].map((i) => `enemy-${art}-walk-${dir}-${i}`)),
    ...[0, 1, 2].map((i) => `enemy-${art}-act-${i}`),
  ]),
];

export function preloadSeason2(scene) {
  for (const name of S2_IMAGES) scene.load.image(`s2-${name}`, `s2/${name}.png`);
}
