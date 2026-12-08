// 진화 조합 (GAME_SPEC.md 진화). 항목 하나를 추가하면 게임과 도감에 들어간다
// 무기가 최대 레벨 + 짝 아이템을 가진 채로 다음 승진(호봉 UP 포함)을 하면 카드 대신 "진화!" 화면이 뜬다
// 진화 무기는 승진 카드에 따로 나오지 않고, 더 강화하지 않는다 (levels 없음)
//
// 항목 필드
//   id       고유 이름 (영문, 진화 무기 id 와 같다)
//   weapon   진화하는 무기 id (data/weapons.js)
//   item     짝 아이템 id (data/upgrades.js)
//   hint     짝 아이템을 얻었을 때 알림·도감에 보이는 힌트 (조합을 다 말하지 않는다)
//   evolved  진화 무기 데이터. 필드는 weapons.js 와 같고, kind 로 동작이 정해진다 (systems/WeaponMoves.js, Jump.js)
//            projectile 은 아이콘 그림 키 (public/s2/proj-<projectile>.png)
//   credit   시청자 아이디어면 { nickname, comment }, 아니면 null

export const EVOLUTIONS = [
  {
    id: 'cold-brew',
    weapon: 'americano',
    item: 'tumbler',
    hint: '텀블러에 커피를 가득 채우면…? 커피 무기를 끝까지 키워 보자',
    evolved: {
      id: 'cold-brew',
      name: '콜드브루 폭포',
      description: '화면을 가로지르는 거대한 커피 파도',
      // kind 'wave': 화면 끝에서 끝까지 커피 파도가 지나간다. width 파도 두께(px), speed(px/초), 맞으면 파도 방향으로 밀려난다
      kind: 'wave',
      projectile: 'cold-brew',
      damage: 6,
      cooldown: 2400,
      width: 56,
      speed: 420,
      range: 260,
      count: 1,
      knockback: 220,
      hitFx: { sound: 'splash', particle: 'coffee', flashColor: 0x5a3a20 },
      credit: null,
    },
    credit: null,
  },
  {
    id: 'access-vortex',
    weapon: 'lanyard',
    item: 'access-card',
    hint: '출입 카드와 사원증 줄… 둘 다 끝까지 챙기면 뭔가 일어난다',
    evolved: {
      id: 'access-vortex',
      name: '출입 통제 회오리',
      description: '주변 업무를 끌어당겨 감아 돌린 뒤 한꺼번에 날린다',
      // kind 'vortex': pull 거리 안의 적을 ring 반지름으로 끌어당겨(pullTime) 돌리다가(spinTime, tick 마다 tickDamage) 날린다(damage)
      kind: 'vortex',
      projectile: 'access-vortex',
      damage: 8,
      tickDamage: 1,
      tick: 200,
      cooldown: 2600,
      pull: 80,
      ring: 36,
      pullTime: 380,
      spinTime: 800,
      trigger: 50,
      range: 80,
      count: 1,
      knockback: 300,
      hitFx: { sound: 'guard', particle: 'spark', text: '출입 통제!', flashColor: 0x7ec8e3 },
      credit: null,
    },
    credit: null,
  },
  {
    id: 'overtime-glasses',
    weapon: 'laser-glasses',
    item: 'energy-drink',
    hint: '자양강장제를 마시고 안경을 끝까지 닦으면… 야근 각성?',
    evolved: {
      id: 'overtime-glasses',
      name: '야근 각성 안경',
      description: '주인공 둘레를 한 바퀴 도는 회전 레이저',
      // kind 'spin-beam': 예고(charge) 뒤 count 갈래 빛줄기가 spinTime 동안 한 바퀴 돈다. 지나가는 적을 맞힌다
      kind: 'spin-beam',
      projectile: 'overtime-glasses',
      damage: 5,
      cooldown: 2600,
      range: 170,
      width: 10,
      charge: 300,
      spinTime: 1100,
      count: 2,
      trigger: 170,
      hitFx: { sound: 'staple', particle: 'spark', flashColor: 0xc05aff },
      credit: null,
    },
    credit: null,
  },
  {
    id: 'commute-jump',
    weapon: 'jump-slippers',
    item: 'multivitamin',
    hint: '종합비타민으로 체력을 채우면 슬리퍼가 쉬지 않고 뛸지도',
    evolved: {
      id: 'commute-jump',
      name: '출근길 3연속 점프',
      description: '점프 한 번에 착지 충격파가 세 번, 갈수록 커진다',
      // kind 'stomp' + chain: 착지한 뒤 chain-1 번 더 작게 뛴다(chainAir, chainHeight). 충격파는 chainGrow 배씩 커진다
      kind: 'stomp',
      projectile: 'commute-jump',
      damage: 8,
      cooldown: 1300,
      airTime: 480,
      height: 26,
      radius: 56,
      chain: 3,
      chainAir: 260,
      chainHeight: 14,
      chainGrow: 1.2,
      range: 0,
      count: 1,
      hitFx: { sound: 'kill', particle: 'receipt' },
      credit: null,
    },
    credit: null,
  },
];

// 진화 무기에는 evolvedFrom(원래 무기 id)과 evolution(조합 id)을 붙여 둔다
for (const e of EVOLUTIONS) Object.assign(e.evolved, { evolvedFrom: e.weapon, evolution: e.id });

export const evolutionOfWeapon = (weaponId) => EVOLUTIONS.find((e) => e.weapon === weaponId);
export const evolutionsOfItem = (itemId) => EVOLUTIONS.filter((e) => e.item === itemId);
export const getEvolution = (id) => EVOLUTIONS.find((e) => e.id === id);
