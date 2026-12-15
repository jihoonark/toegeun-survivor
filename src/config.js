// 게임의 모든 수치는 이 파일 한 곳에 모은다 (GAME_SPEC.md 4장)
// 예외: 몬스터·무기·능력의 항목별 기본 수치는 src/data 의 각 항목 안에 둔다. 여기는 공통 수치와 전체 배율

export const CONFIG = {
  screen: {
    // 게임 좌표 (모든 위치·속도·UI 배치는 이 크기 기준)
    width: 480,
    height: 270,
    // 시즌 2 만화풍: 실제 화면은 이 배수(960x540)로 그린다. 좌표는 그대로 두고 카메라를 render 배 확대 (systems/View.js)
    render: 2,
    backgroundColor: '#1a1420',
  },

  // 시즌 2 새 무기 동작 (systems/WeaponMoves.js). 무기별 수치는 data/weapons.js
  weaponMoves: {
    // 빛 번짐 (휴대폰이 느리면 false)
    glow: true,
    // 사원증 줄: 호 모양 잔상 길이(라디안)·겹·굵기·색, 줄 높이(발밑에서 px), 줄 색·굵기, 사원증 크기 배율
    sweepTrail: 1.6,
    sweepLayers: 5,
    sweepWidth: 12,
    sweepColor: 0x9fe3ff,
    sweepAlpha: 0.9,
    sweepLift: 12,
    lanyardColor: 0x3f6fe0,
    lanyardWidth: 2,
    sweepCardScale: 1,
    // 맞은 몬스터가 튕겨 나가는 세기(px/초)·시간(ms) (원래 넉백보다 세게)
    sweepKnockback: 320,
    sweepKnockTime: 180,
    // 레이저 안경: 눈 높이(발밑에서 px), 빛 색, 쏠 때 화면 흔들림
    eyeHeight: 30,
    beamColor: 0xff4a4a,
    beamShake: { duration: 90, intensity: 0.004 },
    // 진화 무기 (data/evolutions.js)
    // 콜드브루 폭포: 파도 몸통·앞물결 색, 거품 알 간격(px)
    waveColor: 0x5a3418,
    waveLight: 0xc08a50,
    waveFoam: 10,
    // 출입 통제 회오리: 도는 빠르기(라디안/초), 소용돌이 호 개수
    vortexSpin: 9,
    vortexArms: 6,
    // 야근 각성 안경: 빛 색
    spinColor: 0xc05aff,
  },

  // 점프 (systems/Jump.js): 점프 슬리퍼가 있을 때만. 착지 충격파 고리 색·두께·퍼지는 시간(ms), 화면 흔들림
  jump: {
    ringColor: 0xfff2c0,
    ringWidth: 4,
    ringTime: 320,
    landShake: { duration: 110, intensity: 0.006 },
    // 버튼 (오른쪽 아래, 폭탄 버튼 왼쪽)
    button: { right: 72, bottom: 40, radius: 18 },
  },

  // 필살기 "퇴근 각성" (systems/Awaken.js): 처치 need 마리마다 한 번 (12-10 리메이크, 폭탄과 겹치지 않게)
  // 쓰면 화면 안 몬스터 모두 blastDamage 피해 + 밀쳐냄 (knockback 세기·시간 ms)
  // 그리고 duration ms 동안 주인공이 grow 배 커지고, 모든 무기 한 방 +attackBonus, 최대 멘탈 +mentalBonus (채워 준다)
  // 데미지 숫자는 화면에 보이는 단위 (juice.damageNumber.displayScale 로 나눠 쓴다)
  awaken: {
    need: 120,
    blastDamage: 40,
    knockback: { strength: 420, duration: 320 },
    duration: 15000,
    grow: 1.4,
    growTime: 300,
    attackBonus: 10,
    mentalBonus: 2,
    // 각성 중 게이지 색 (남은 시간)
    buffColor: 0xff6a3a,
    // 컷인: 멈추는 시간(ms), 들어오는 시간(ms), 글자
    pause: 1300,
    slideTime: 260,
    text: '칼퇴!',
    // 게이지·버튼 (오른쪽 아래 위쪽)
    button: { right: 30, bottom: 92, radius: 18 },
    gaugeColor: 0xffd23f,
  },

  // 시즌 2 만화풍 그림 (public/s2, art_src/season2/export_game.py 가 만든다). 그림은 "게임 1칸 = render 픽셀"
  art: {
    // 발바닥 높이 (그림 아래 끝의 그림자 아래로 조금)
    footOrigin: 0.95,
    // 주인공 걷기: 방향별 걷기 그림 4장을 초당 walkFps 장 넘긴다 (멈추면 그 방향 그림의 3번째 장)
    // 그림이 다리를 움직이므로 통통 튀기(px)는 살짝만, 기울기(도)는 없음 (사람 12-06: "가는 방향으로 걸어가는 모습")
    walkFps: 8,
    walkBob: 1,
    walkSteps: 4,
    walkTilt: 0,
    // 가만히 서 있을 때 숨쉬기 (세로로 늘었다 줄었다)
    breathe: 0.025,
    breatheSpeed: 2.2,
    // 창가 벽 높이(px). 맵 위쪽 바깥에 그린다
    wallHeight: 64,
    // 상사(사람 캐릭터) 걷기·액션 (몬스터 데이터 motion). 걷기 그림 넘기는 빠르기, 액션 자세 유지 시간(ms, 그동안 멈춤)
    // 가끔 하는 쉬는 액션(손뼉·안경·발 구르기)은 idleEvery 사이 아무 때나 (사람 12-06: 눈에 잘 보이는 큰 액션)
    bossWalkFps: 7,
    poseTime: 650,
    idlePoseTime: 900,
    idleEvery: [6000, 10000],
  },

  // 층마다 다른 맵·몬스터 구성·특별 규칙·엘리트는 src/data/floors.js. 여기는 모든 층에 공통인 값

  // 내 자리 (GAME_SPEC.md 12장). 자리 이벤트는 src/data/deskEvents.js
  desk: {
    // 책상 위치는 층 데이터(floors.js map.desk)
    labelOffsetY: 40,
    // 모니터 위 알림 배지 위치 (책상 발밑 기준)
    alertOffset: { x: 12, y: -34 },
    // 책상 앞(아래쪽) 이 범위에 서 있으면 holdTime(ms) 뒤 회사 PC 화면으로
    zone: { width: 44, height: 22 },
    holdTime: 450,
    // 처음 열리는 시각(17:00 부터 분)과, 한 번 쓰면 다시 열리기까지(분)
    firstOpen: 3,
    cooldown: 8,
    // 보스전에서 시계가 17:59 에 멈춰 있는 동안 남은 시간이 줄어드는 빠르기 (1 = 평소와 같다, 0.5 = 절반)
    holdPace: 0.5,
    // 열린 직후 이 시간(ms) 동안 책상이 화면 밖이면 가장자리 화살표
    arrowTime: 6000,
    // 모니터로 확대: 얼마나(배), 얼마 동안(ms). 모니터는 책상 발밑에서 위로 monitorOffsetY
    zoom: 4,
    zoomDuration: 380,
    returnDuration: 260,
    monitorOffsetY: -26,
    // 주인공 머리 위 진행 표시
    progress: { radius: 7, offsetY: 34, color: 0xffd23f },
    // 알림 중 책상이 화면 밖이면 가장자리 화살표
    arrow: { margin: 14, marginTop: 70, marginBottom: 34, size: 6, color: 0xffd23f },
    // 회사 PC 화면 메신저 속도(ms): 화면이 뜬 뒤, 입력 중 표시, 메시지 사이, 끝난 뒤 닫히기까지
    screen: { openDelay: 250, typing: 420, between: 200, afterChoice: 900 },
  },

  // 몬스터가 쏘는 말풍선 (팀장 잔소리). 항목별 수치는 몬스터 데이터의 attack
  enemyShot: { color: '#ffffff', back: '#a02424', hitRadius: 8, fadeTime: 300 },

  // 층 클리어 계단 (systems/Stairs.js). 계단이 생길 수 있는 곳은 층 데이터 map.stairs
  stairs: {
    // 이 범위(계단 발밑에서 위로)에 들어서면 클리어
    zone: { width: 28, height: 20 },
    // 나타날 때 커지는 크기와 시간(ms), 머리 위 "계단" 글자 높이·둥실 높이(px)·시간(ms)
    appearScale: 0.2,
    appearTime: 400,
    labelOffsetY: 40,
    labelBob: 3,
    labelBobTime: 400,
    // 계단이 화면 밖이면 가장자리 화살표
    arrow: { margin: 14, marginTop: 70, marginBottom: 34, size: 9, color: 0x5bd16a },
  },

  // 유리벽 회의실 (systems/Rooms.js). 회의실 위치는 층 데이터 map.rooms
  rooms: {
    // 벽 두께(주인공을 막는 부분), 문 틈 너비, 유리 높이(3/4 시점, px)
    wallThickness: 4,
    doorWidth: 30,
    glassHeight: 16,
    glass: 0x9fd6ea,
    glassAlpha: 0.5,
    frame: 0x4a5068,
    mullionGap: 30,
    // 세로 벽: 양쪽 테두리 두께, 오른쪽 바닥 그림자 너비와 진하기
    vertical: { frame: 2, shadow: 3, shadowAlpha: 0.35 },
    shine: 0xffffff,
    shineAlpha: 0.6,
    shineLength: 24,
    // 회의실 안 바닥 색, 탁자·화이트보드 위치(회의실 가운데·위쪽 벽에서 px), 이름 글자
    floorColor: 0x5a6e66,
    tableOffsetY: 18,
    boardOffsetY: 22,
    nameInset: 4,
    nameColor: '#e8f0ff',
    // 문: 평소 색, 열릴 때 번쩍이는 색과 시간(ms), "회의 끝!" 글자가 문에서 떨어진 거리·떠오르는 높이(px)
    doorColor: 0x8f94a3,
    doorAlpha: 0.5,
    doorOpenColor: 0xffd23f,
    doorOpenTime: 600,
    doorFade: 500,
    labelDistance: 14,
    labelRise: 10,
  },

  // 날려버리기 연출 (systems/Takedowns.js). 몬스터별 연출 종류와 글자는 몬스터 데이터 defeat
  takedown: {
    // 처치된 모습 그림을 동시에 몇 개까지, 몇 ms 뒤 정리
    ghostPool: 24,
    ghostLife: 700,
    fling: { distanceX: 70, distanceY: 50, spin: 540, endScale: 0.3, duration: 550 },
    stamp: { hold: 120, tearX: 10, fallY: 14, tilt: 25, duration: 380 },
    shrink: { widen: 1.6, duration: 260 },
    // 도장 글자: 동시에 몇 개, 크기, 색, 몸 위로 높이, 기울기(도), 커졌다 쾅(배율, ms), 떠 있다 사라지기(ms), 떠오르는 높이
    stampPool: 10,
    stampSize: 12,
    stampColor: '#e03a3a',
    stampOffsetY: 6,
    stampTilt: 12,
    stampFrom: 2,
    stampSlam: 110,
    stampHold: 380,
    stampFade: 250,
    stampRise: 8,
    // 보스·엘리트 퇴근: 멈춤(ms), 하얀 번쩍임(ms), 흔들림, 종이 조각 수
    boss: { hitStop: 320, flash: 220, flashColor: [255, 255, 255], shake: { duration: 260, intensity: 0.014 }, paper: 40 },
  },

  // 맞받아치기: 무기로 잔소리 말풍선을 맞히면 깨진다 (말풍선 판정 반지름 px)
  parry: { radius: 10 },

  // 줍는 "전체 회신 폭탄" (systems/Bombs.js)
  bomb: {
    // 몬스터를 잡을 때 떨어질 확률과, 마지막으로 떨어진 뒤 다음까지 최소(ms). 보스·엘리트는 반드시
    dropChance: 0.02,
    minGap: 30000,
    // 바닥에 있는 시간(ms), 사라지기 전 깜빡이는 시간·간격(ms)·투명도, 통통 높이(px)·시간(ms)
    lifetime: 15000,
    blinkFrom: 4000,
    blinkInterval: 150,
    blinkAlpha: 0.3,
    bob: 3,
    bobTime: 350,
    // 터질 때 화면 밖 이만큼(px)까지, 보스·엘리트는 최대 체력의 이 비율만큼 피해
    margin: 24,
    bossDamage: 0.2,
    flash: 300,
    flashColor: [255, 240, 200],
    shake: { duration: 300, intensity: 0.018 },
    // 폭탄으로 처치될 때 종이 조각·도장 연출을 보여 줄 마리 수와 한 마리당 종이 조각 수
    fxLimit: 12,
    paperEach: 3,
  },

  // 엘리트 (항목별 기술은 src/data/elites.js, 기술 동작은 systems/Elites.js)
  // 12층 "전화 받으세요" 그림 위치 (systems/FloorRules.js phoneCalls): 받는 자리(책상 발밑에서 아래로 px), 고리 높이(위로 px)
  phone: { frontY: 10, ringY: 30 },

  elite: {
    // 기술을 쓸 대상이 없을 때 다시 노리기까지(ms)
    retry: 800,
    // 전화 줄 올가미가 나가는 손 높이(발밑에서 px, 엘리트 크기 배율이 곱해진다)
    cordHand: 16,
    // 바닥 예고 원: 색, 바깥 선 투명도, 안쪽 채움 투명도(처음→실행 직전), 머리 옆 "!" 크기와 위치(발밑에서 px, 엘리트 크기 배율이 곱해진다)
    telegraph: { color: 0xe03a3a, lineAlpha: 0.9, outerLine: 1, innerLine: 2, minRadius: 1, fillFrom: 0.06, fillTo: 0.32, iconScale: 1.5, iconOffsetX: 13, iconOffsetY: 30, floorIconSize: 22 },
    // 대사 말풍선: 높이(발밑에서 px, 크기 배율이 곱해진다), 떠 있는 시간(ms), 사라지는 시간(ms), 색, 글자 둘레 여백(px)
    bubble: { offsetY: 54, time: 1800, fade: 300, back: '#ffffff', color: '#1a1420', padX: 3, padY: 1 },
    // 던진 몬스터가 떨어질 때 화면 흔들림
    landingShake: { duration: 120, intensity: 0.006 },
  },

  // 사무실 NPC (항목별 행동은 src/data/npcs.js)
  npc: {
    // 말풍선 높이(px), 떠 있는 시간(ms), 바탕색
    bubbleOffsetY: 48,
    bubbleTime: 1600,
    bubbleFade: 300,
    bubbleBack: '#ffffff',
    // 나타난 뒤 처음 막아 주기까지(ms), 막는 원 색, 밀린 몬스터가 쫓아오지 못하는 시간(ms)
    firstGuardDelay: 1200,
    guardColor: 0x7ec8e3,
    pushHold: 140,
    // 막아 줄 때: 주인공 앞으로 뛰어나오는 거리(px)와 속도(px/초), 충격파 퍼지는 시간(ms),
    // 화면 흔들림, 몬스터에 찍히는 "접수!" 도장 글자 (한 번에 최대 개수, 떠 있는 시간 ms)
    guardDash: { distance: 20, speed: 300 },
    guardWave: 380,
    // 머리 위로 든 서류철 높이(px)
    folderOffsetY: 34,
    guardShake: { duration: 120, intensity: 0.004 },
    // tilt: 기울기 범위(도), fromScale→1 로 slamTime(ms) 동안 쾅, fadeTime(ms) 동안 사라짐, flashColor: 찍힌 몬스터 번쩍 색
    stamp: { text: '접수!', color: '#e03a3a', max: 8, duration: 650, tilt: 15, fromScale: 2, slamTime: 120, fadeTime: 200, flashColor: 0xff6a6a },
    // 막는 원: 처음 startScale 크기에서 active 의 growPart 비율 동안 다 커짐, 채움·선 투명도, 주인공 발밑에서 위로 offsetY
    ring: { startScale: 0.4, growPart: 0.2, fillAlpha: 0.12, fillMin: 0.06, lineAlpha: 0.9, lineFade: 0.5, offsetY: 6 },
    // 등장(appearScale→1, appearTime ms), 서류철(folderFrom→folderTo, folderTime ms), 충격파(waveFrom→waveTo),
    // 걸을 때 통통(bobPeriod ms, bobHeight px), 떠날 때 사라지는 시간(leaveFade ms)
    anim: { appearScale: 0.2, appearTime: 260, folderFrom: 0.3, folderTo: 1.4, folderTime: 180, waveFrom: 0.3, waveTo: 1.3, bobPeriod: 90, bobHeight: 2, leaveFade: 400 },
    // 선배가 몬스터에 닿았다고 보는 거리(px), 한 번 맞은 뒤 다시 맞지 않는 시간(ms)
    hitRadius: 12,
    hurtCooldown: 700,
    // 머리 위 체력 칸 (칸 하나 크기와 간격, px)
    hpPip: { width: 4, height: 3, gap: 1, offsetY: -4, full: 0x5bd16a, empty: 0x3a3048 },
    // 나타나는 곳: 주인공 왼쪽(px)
    spawnOffsetX: 24,
  },

  // 가구 중 주인공이 지나갈 수 없는 발밑 부분(px). 몬스터와 투사체는 그냥 지나간다
  furnitureBlock: {
    desk: { width: 44, height: 12 },
    plant: { width: 12, height: 6 },
    // 시즌 2 12층
    'target-board': { width: 22, height: 8 },
    'coffee-station': { width: 18, height: 8 },
    // 시즌 2 11층
    'graph-board': { width: 30, height: 8 },
    'sales-whiteboard': { width: 30, height: 8 },
    // 시즌 2 10층 (진열장은 벽처럼 두껍게 막는다)
    'trophy-cabinet': { width: 58, height: 14 },
    'trophy-stand': { width: 18, height: 8 },
  },

  player: {
    speed: 90,
    walkFrameRate: 8,
    idleFrameRate: 2,
    // 충돌 판정은 발 부분만 (탑다운 3/4)
    bodyWidth: 12,
    bodyHeight: 8,
    // 투사체가 나가는 높이 (발바닥에서 위로 px)
    handHeight: 12,
    // 멘탈(체력). 0이 되면 야근 확정
    maxMental: 10,
    // 한 번 맞은 뒤 다시 맞지 않는 시간(ms)과 그동안 깜빡이는 간격(ms), 흐려질 때 투명도
    hurtCooldown: 900,
    hurtBlinkInterval: 80,
    hurtBlinkAlpha: 0.3,
    // 붙잡혔을 때("회의 중") 머리 위 글자 높이(발밑에서 px)
    tagOffsetY: 40,
  },

  // 승진(레벨업): 몬스터가 떨어뜨린 결재 서류(경험치)를 모으면 직급이 오른다 (GAME_SPEC.md 12장)
  progression: {
    // 멘탈이 이 비율 이하면 승진 카드에 복지 카드(멘탈 회복)도 섞여 나온다
    welfareBelow: 0.5,
    ranks: ['인턴', '사원', '주임', '대리', '과장', '차장', '부장', '이사', '상무', '전무', '부사장', '사장', '회장'],
    // 레벨업 한 번 = 호봉 하나. 이만큼 호봉이 차면 다음 직급으로 승진한다
    stepsPerRank: 4,
    // 한 판 안에서 오를 수 있는 가장 높은 직급 (그 뒤로는 호봉만 오른다). 높은 직급은 층 보스(부장 등)와 겹치지 않게 남겨 둔다
    maxRankInRun: '대리',
    // n번째 레벨업에 필요한 서류 수 = firstNeed × growth^(n-1) 반올림
    firstNeed: 4,
    growth: 1.2,
  },

  // 결재 서류 줍기
  pickup: {
    // 이 거리(px) 안에 들어오면 주인공 쪽으로 빨려 온다
    magnetRadius: 80,
    // 빨려 오는 가속도(px/초²)와 최고 속도(px/초)
    pullAccel: 900,
    pullMaxSpeed: 300,
    // 이 거리 안이면 주운 것
    collectRadius: 8,
    // 처치한 자리에서 살짝 흩어지는 거리(px)
    scatter: 6,
    // 보스가 여러 장으로 흩뿌릴 때 퍼지는 거리(px)
    bossScatter: 24,
    // 동시에 바닥에 있을 수 있는 서류 수
    poolSize: 200,
  },

  // 무기 칸과 레벨
  weapons: {
    slots: 4,
    maxLevel: 5,
  },

  // 아이템 칸 (무기 칸 아래). 아이템 목록은 src/data/upgrades.js
  items: {
    slots: 4,
    // 아이템에 maxLevel 이 없을 때 최대 레벨
    maxLevel: 5,
  },

  // 승진 카드 화면
  levelUp: {
    cardCount: 3,
    // 화면이 뜨고 이 시간(ms) 동안은 누르지 않는다. 이동하던 손가락에 카드가 눌리지 않게
    inputDelay: 350,
    dimAlpha: 0.7,
    titleY: 0.14,
    cardsY: 0.62,
    card: { width: 128, height: 136, gap: 14 },
    // 카드 안 줄 위치: 카드 위쪽에서 떨어진 거리(px). credit 은 카드 아래쪽에서 떨어진 거리
    cardRows: { badge: 12, icon: 38, name: 66, desc: 92, credit: 12, creditBottom: 5 },
    iconScale: 3,
    // 아이템 아이콘은 무기 투사체 그림보다 커서 덜 키운다
    itemIconScale: 2.5,
    // "진화!" 화면 (data/evolutions.js): 무기·아이템이 가운데로 모여 번쩍 → 진화 무기
    evolve: {
      pairY: 0.42,
      pairGap: 60,
      mergeDelay: 650,
      mergeTime: 380,
      iconScale: 3,
      bigScale: 5,
      raysRadius: 46,
      raysSpin: 6000,
      nameY: 0.68,
      descY: 0.77,
      hintY: 0.9,
      comboY: 0.27,
      color: '#ffd23f',
    },
  },

  // 무기별 수치는 src/data/weapons.js, 여기는 전체 배율
  combat: {
    attackSpeedMultiplier: 1,
    damageMultiplier: 1,
    // 동시에 화면에 있을 수 있는 투사체 수
    projectilePoolSize: 60,
  },

  // 그리기 순서. 바닥 위 물건은 발밑 y를 깊이로 쓰고, 날아다니는 것은 그 위, 화면 정보는 맨 위
  // (Infinity 는 쓰지 않는다: 같은 Infinity 끼리 빼면 NaN 이 되어 정렬이 깨진다)
  depth: {
    floor: -100000,
    flying: 100000,
    hud: 200000,
  },

  // 화면 시계: 17:00 에서 18:00 까지. 1화는 실제 1분 = 게임 1시간
  clock: {
    startHour: 17,
    endHour: 18,
    // 17:00→18:00 을 실제로 몇 ms 동안 (3화: 1분 → 4분. 기획서 "한 판 3~5분")
    realDuration: 240000,
    // 이 분(分)부터 시계가 강조색으로 바뀐다
    warnMinute: 50,
  },

  // 화면 위쪽 정보 (멘탈 바, 시계, 처리한 업무 수)
  hud: {
    margin: 8,
    // 오른쪽 위 처리한 업무 아래 지갑 줄 간격(px)
    walletGap: 1,
    mentalBar: { width: 80, height: 8, labelGap: 4 },
    mentalColors: { high: 0x5bd16a, mid: 0xffd23f, low: 0xe03a3a, back: 0x3a3048, outline: 0x1a1420 },
    // 멘탈 비율이 이 아래로 내려가면 중간·낮음 색
    mentalMid: 0.6,
    mentalLow: 0.3,
    // 멘탈 바 아래 무기 칸 (아이콘 + 레벨)
    weaponSlots: { size: 20, gap: 3, offsetY: 6, iconScale: 1.4 },
    // 무기 칸 아래 아이템 칸 (무기 칸보다 작게)
    itemSlots: { size: 16, gap: 3, offsetY: 4, iconScale: 1 },
    // 화면 아래 승진 막대
    // 게임 시작 때 조작 안내가 화면 아래에서 떨어진 거리(px). 승진 막대 위에 뜨게
    controlsHintBottom: 30,
    xpBar: { width: 240, height: 5, bottom: 10, labelGap: 6, fill: 0x7ec8e3, back: 0x3a3048, outline: 0x1a1420 },
    // 시청자 무기를 얻었을 때 시계 아래에 뜨는 "○○님의 [무기]" 알림
    creditToast: { offsetY: 22, gap: 14, duration: 2500, fade: 600 },
    // "전체 회신 폭탄!" 같은 경고 글자: 화면 높이 비율 위치, 떠 있는 시간(ms), 사라지는 시간(ms)
    // 여러 개가 동시에 뜨면 stackGap(px)씩 아래로 쌓는다
    warning: { y: 0.3, duration: 1300, fade: 500, stackGap: 30 },
    // 보스 체력 막대 (화면 아래 가운데)
    // 위쪽은 시계·알림 글자와 겹쳐서(3화: "17:30팀장", 알림과 겹침) 승진 막대 바로 위에 둔다
    // 보스와 엘리트가 같이 있으면 위로 쌓는다(stackGap px). 엘리트 막대는 eliteFill 색
    bossBar: { width: 160, height: 6, y: 236, labelGap: 2, stackGap: 22, fill: 0xe03a3a, eliteFill: 0xf08a2a, back: 0x3a3048, outline: 0x1a1420 },
  },

  // 회사 혜택 줍기 (systems/Benefits.js, 지갑 저장 systems/Wallet.js). 항목별 값·확률은 src/data/benefits.js
  benefits: {
    storageKey: 'toegeun-wallet',
    // 야근(실패)해도 이 비율만큼 가져간다
    keepOnOvertime: 0.5,
    // 전체 배율: 떨어질 확률, 금액 (조절 패널·난이도용)
    chanceScale: 1,
    // 5화 난이도: 한 판 수입이 15층 칼퇴 약 1만 원이 되게 (자동 시험)
    amountScale: 0.5,
    // 바닥에 있는 시간(ms), 사라지기 전 깜빡임
    lifetime: 20000,
    blinkFrom: 4000,
    blinkInterval: 150,
    blinkAlpha: 0.3,
    // 동시에 바닥에 있을 수 있는 수, 내 자리 보상이 떨어지는 높이(px), 주운 글자 높이(px)
    poolSize: 30,
    deskDropY: 12,
    textY: 26,
    // 주운 글자 색 (지갑별)
    colors: { salary: '#7be07b', welfare: '#7ec8e3' },
  },

  // 엘리베이터 가게 (systems/Shop.js, scenes/ShopScene.js). 항목·값은 src/data/shop.js
  shop: {
    storageKey: 'toegeun-shop',
    // 연차 쿠폰 무적 시간(ms)
    leaveInvulnerable: 3000,
    // 가게 화면 배치(px)
    panel: { x: 24, y: 10, width: 432, height: 250 },
    titleY: 26,
    walletY: 46,
    rowsY: 76,
    rowGap: 40,
    nameX: 40,
    buyX: 384,
    button: { width: 116, height: 24 },
    starterY: 206,
    closeY: 240,
    // 엘리베이터 화면 왼쪽 가게 버튼
    title: { x: 72, walletY: 112, firstY: 150, gap: 32, button: { width: 124, height: 24 } },
    // 게임 안 폭탄 버튼 (오른쪽 아래, 들고 시작했을 때만)
    bombButton: { right: 30, bottom: 44, radius: 16 },
  },

  // 칼퇴 엔딩 (scenes/EndingScene.js)
  ending: {
    // 장면마다 머무는 시간(ms), 넘어갈 때 밝아지는 시간
    sceneTime: 3000,
    // 장면이 바뀐 직후 이 시간(ms) 동안은 눌러도 안 넘어간다 (연달아 눌러 장면을 못 보고 지나치지 않게)
    tapDelay: 700,
    fade: 400,
    // 엘리베이터: 1층 버튼 크기, 불 들어오는 때, 문 닫히기 시작·걸리는 시간(ms)
    button: 18,
    buttonDelay: 500,
    doorDelay: 1200,
    doorTime: 900,
    // 노을 하늘 띠 색 (위에서 아래로), 건물 그림자 [x, 너비, 높이]
    sky: [0x5a4a8a, 0x9a5a8a, 0xe0786a, 0xf0a060, 0xffd28a],
    buildings: [[130, 40, 70], [180, 30, 100], [240, 50, 60], [320, 36, 110], [380, 60, 80], [440, 40, 50]],
    creditGap: 15,
    // 시즌 2 엔딩 첫 장면: 실적왕이 트로피를 건넨다 (트로피가 건너오기 시작하는 때·걸리는 시간 ms, 주인공·실적왕 그림 크기 배율)
    trophyDelay: 900,
    trophyTime: 800,
    heroScale: 2.2,
    kingScale: 3.1,
  },

  // 진행 상황 저장 (systems/Progress.js): 클리어한 층을 이 브라우저에 기억하는 이름
  progress: { storageKey: 'toegeun-progress' },
  // 11층 실적 막대 (층 규칙 salesTarget): 시계 아래 막대 위치·크기, 목표선 자리(막대 길이 비율), 글자 위치, 알림 글자 내리는 만큼
  sales: { y: 30, width: 130, height: 6, targetAt: 0.8, labelY: 42, toastShift: 22 },

  // 사내 도감 기록 (systems/Collection.js)
  collection: { storageKey: 'toegeun-collection' },
  // 사내 도감 화면 (scenes/CodexScene.js). 칸은 가운데 좌표, 설명 칸은 왼쪽 위 좌표
  codexPanel: {
    titleY: 30, tabY: 52, tab: { width: 88, height: 18 }, tabGap: 4,
    gridX: 64, gridY: 86, cell: 32, cellGap: 4, columns: 5,
    detailX: 246, detailWidth: 186, detailHeight: 172, imageSize: 44,
  },

  // 내 프로필 (시즌 2, systems/Profile.js): 닉네임·근속 레벨·출석·본 공지를 이 브라우저에 기억하는 이름
  profile: {
    storageKey: 'toegeun-profile',
    // 닉네임: 글자 수, 쓸 수 있는 글자(한글·영어·숫자·띄어쓰기), 못 쓰는 낱말(소문자, 띄어쓰기 없이 비교)
    name: {
      min: 2,
      max: 8,
      allowed: /^[가-힣a-zA-Z0-9 ]+$/,
      banned: ['시발', '씨발', 'ㅅㅂ', '병신', '개새', '좆', '존나', '지랄', '미친', '닥쳐', '꺼져', '섹스', 'fuck', 'shit', 'sex', '관리자', '운영자', 'admin'],
    },
    // 엘리베이터 왼쪽 위 프로필 칸 (px)
    card: { x: 10, nameY: 14, levelY: 32, barY: 44, barWidth: 110, barHeight: 5, attendY: 60, cloudGap: 13 },
    // 오른쪽 위 공지 버튼
    noticeButton: { x: 440, y: 18, width: 64, height: 20 },
  },

  // 근속 레벨 (systems/Profile.js): 층을 클리어하면 경험치. 레벨 n→n+1 에 firstNeed + needStep×(n-1)
  level: {
    firstNeed: 100,
    needStep: 50,
    // 클리어 경험치: 첫 층 clearXp, 층이 하나 내려갈 때마다 clearStep 더. 야근이면 overtimeXp
    clearXp: 100,
    clearStep: 20,
    overtimeXp: 0,
  },

  // 랭킹 서버 (server 폴더, systems/Server.js). 기기 열쇠·사원증 코드를 이 브라우저에 기억하는 이름, 기다리는 시간(ms)
  server: {
    url: 'https://toegeun-rank.shalif.workers.dev',
    storageKey: 'toegeun-account',
    timeout: 8000,
  },

  // 매달 랭킹 보상 (랭킹 서버): 지난달 돈·복지포인트·레벨(그달 경험치) 1~places 등에게 메달과 연봉 reward
  ranking: { places: 3, reward: 3000, wallet: 'salary' },

  // 랭킹 판 (scenes/RankScene.js, px)
  rankPanel: {
    rows: 9, rowGap: 13, listY: 98, placeX: 76, nameX: 92, valueX: 420, titleY: 32,
    tabY: 54, tab: { width: 84, height: 20 }, tabGap: 6,
    periodY: 77, period: { width: 64, height: 16 },
    hintY: 214, mineY: 232,
  },
  // 프로필 판 (scenes/ProfileScene.js, px)
  profilePanel: { nameY: 32, statsY: 68, lineGap: 15, medalsY: 174, medalGap: 14, medalColumns: 2 },

  // 출석 체크: 하루 한 번 엘리베이터에 처음 들어오면 연봉
  attendance: { reward: 2000, wallet: 'salary' },

  // 업데이트 공지 (data/updates.js): 끝까지 보면 연봉, 공지마다 한 번
  notice: { reward: 2000, wallet: 'salary' },

  // 엘리베이터 위에 뜨는 알림 판 (scenes/NoticeScene.js, px)
  noticePanel: { x: 40, y: 16, width: 400, height: 238, titleY: 40, pageY: 22, bodyY: 64, bodyWrap: 360, buttonY: 232, button: { width: 116, height: 24 }, buttonGap: 10 },

  // 결과 화면
  result: {
    // 게임이 끝나고 결과 화면으로 넘어가기까지(ms)
    delay: 1400,
    // 결과 화면에서 입력을 받기 시작하기까지(ms). 마구 누르다 바로 다시 시작되지 않게
    inputDelay: 700,
    // 화면 높이에 대한 비율
    titleY: 0.2,
    subtitleY: 0.3,
    statsY: 0.38,
    statsGap: 17,
    heroY: 0.845,
    buttonsY: 0.905,
    button: { width: 110, height: 26, gap: 16 },
  },

  // 적 등장. 몬스터별 수치는 src/data/enemies.js
  spawn: {
    // 시간대별 난이도(stages), 저절로 나오는 몬스터(enemies), 몰려오는 패턴(waves)은 층마다 다르다: src/data/floors.js
    // 전체 간격 배율 (조절 패널용. 작을수록 많이 나온다)
    intervalMultiplier: 1,
    // 보스가 부르는 부하: every(ms)마다 count 마리를 보스 둘레 radius(px)에
    summonRadius: 28,
    // 쪼개져 나온 몬스터가 튕겨 나가는 세기(px/초)와 시간(ms)
    splitPop: { strength: 140, duration: 160 },
    // 화면 밖 얼마나 떨어진 곳에서 나오는지(px)
    offscreenMargin: 24,
    // 동시에 살아 있을 수 있는 최대 수
    maxAlive: 60,
    // 첫 적이 나오기까지 기다리는 시간(ms)
    firstDelay: 800,
  },

  enemy: {
    // 몬스터끼리 서로 밀어내 한 점에 겹치지 않게 한다
    separate: true,
    // credit 이름표가 머리 위로 떠 있는 높이(px)
    nameplateOffsetY: 38,
    // labelTime 이 지난 글자가 사라지는 시간(ms)
    labelFade: 300,
    // 한 번 뛰는 시간 중 공중에 떠 있는 비율. 나머지는 착지하며 찌그러진다
    hopAirRatio: 0.75,
    // 스테이플러에 고정된 동안 몸 색 (곱해지는 색)과 몸에 박힌 철심 위치(가운데에서 x px)·기울기(도)
    stunTint: 0x8f9ab8,
    // 화난 몬스터(팀장) 몸 색
    rageTint: 0xff8a8a,
    // 돌진 몬스터(실적 그래프)가 솟으며 예고할 때 색
    dashTint: 0xffe08a,
    stunMark: { offsetX: 5, angle: -25 },
  },

  camera: {
    // 1이면 딱 붙어 따라가고, 작을수록 부드럽게 늦게 따라간다
    followLerp: 0.15,
  },

  // 타격감 (GAME_SPEC.md 6장)
  juice: {
    // 화면 전체 번쩍임(폭탄, 상사 퇴근) 세기 배율. 0이면 번쩍이지 않는다 (눈이 부신 사람용)
    screenFlash: 1,
    // 히트스톱: 처치하는 순간 게임이 잠깐 멈춤(ms). 한 번 걸면 cooldown(ms) 동안은 다시 걸지 않는다
    hitStop: { duration: 45, cooldown: 350 },
    // 화면 흔들림: strength 는 전체 배율, intensity 는 화면 크기 대비 비율
    shake: {
      strength: 1,
      kill: { duration: 90, intensity: 0.004 },
      playerHit: { duration: 160, intensity: 0.012 },
    },
    // 맞은 대상이 하얗게 번쩍이는 시간(ms)
    flash: { duration: 70 },
    // 넉백: 맞은 적이 밀려나는 속도(px/초)와 시간(ms)
    knockback: { strength: 180, duration: 110 },
    // 데미지 숫자: 튀어오르는 높이(px)와 사라지는 시간(ms)
    // poolSize: 미리 만들어 돌려 쓰는 글자 수. popColor/popOffsetY: 무기별 짧은 글자("승인" 등) 색과 높이
    // popScale/popTime: 처음에 이만큼 크게 떴다가 popTime(ms) 동안 제 크기로 (5화: 흰 숫자, 굵은 테두리로 크게)
    damageNumber: { color: '#ffffff', size: 16, stroke: 4, rise: 16, duration: 650, poolSize: 40, popColor: '#7ec8e3', popOffsetY: 10, popScale: 1.6, popTime: 110, displayScale: 10 },
    // 무기별 맞힐 때 파편 (무기 데이터 hitFx.particle)
    hitParticles: { count: 5, speedMin: 30, speedMax: 90, lifespan: 320, gravity: 260 },
    // 투사체 잔상 (무기 데이터 trail)
    trail: { speedMin: 0, speedMax: 0, lifespan: 220, gravity: 0, alpha: 0.45, rotate: false },
    // 처치 시 종이 조각
    particles: { count: 9, speedMin: 40, speedMax: 120, lifespan: 500, gravity: 220 },
  },

  sound: {
    // 전체 효과음 크기. 0.25 는 너무 작아 PC 스피커에서 거의 안 들렸다
    volume: 0.8,
    // 같은 소리가 너무 촘촘히 겹치지 않게 하는 최소 간격(ms)
    minInterval: 40,
    // 소리 끄기 버튼 상태를 이 브라우저에 기억하는 이름
    muteStorageKey: 'toegeun-muted',
  },

  // 배경음악 (곡은 src/data/music.js)
  music: {
    // 전체 배경음악 크기 (효과음보다 작게 깔린다)
    volume: 0.35,
    // 승진 카드를 고르는 동안 이 비율로 줄인다
    duck: 0.35,
    // 크기가 바뀌는 데 걸리는 시간(초, 작을수록 빠름)
    fade: 0.15,
    // 이 시각(17:00부터 분)부터 근무 중 음악이 빨라진다
    rushFrom: 55,
    rushTempo: 1.15,
    // 음을 미리 예약해 두는 시간(초)과 예약을 확인하는 간격(ms)
    lookahead: 0.15,
    tick: 25,
    // 곡을 시작할 때 첫 음까지 여유(초)
    startDelay: 0.05,
    drums: {
      K: { gain: 0.6, from: 150, to: 45, duration: 0.12 },
      S: { gain: 0.25, highpass: 1500, duration: 0.09 },
      h: { gain: 0.08, highpass: 7000, duration: 0.03 },
    },
  },

  // 개발용 조절 패널 (GAME_SPEC.md 7장). 배포 빌드에서는 나오지 않는다
  debugPanel: {
    sliders: [
      { label: '이동 속도', path: 'player.speed', min: 30, max: 200, step: 5 },
      { label: '공격 속도 배율', path: 'combat.attackSpeedMultiplier', min: 0.25, max: 4, step: 0.05 },
      { label: '적 스폰 간격 배율', path: 'spawn.intervalMultiplier', min: 0.2, max: 3, step: 0.05 },
      { label: '히트스톱(ms)', path: 'juice.hitStop.duration', min: 0, max: 200, step: 5 },
      { label: '흔들림 세기', path: 'juice.shake.strength', min: 0, max: 3, step: 0.1 },
      { label: '화면 번쩍임', path: 'juice.screenFlash', min: 0, max: 1, step: 0.1 },
      { label: '넉백 세기', path: 'juice.knockback.strength', min: 0, max: 600, step: 10 },
    ],
  },

  // 전체화면 (주소창·탭 숨기기)
  fullscreen: {
    // 휴대폰에서 타이틀을 눌러 시작할 때 자동으로 전체화면
    autoOnTouchStart: true,
    // 아이폰 사파리: 화면 높이가 이만큼(px) 넘게 커지면 주소창이 접힌 것으로 본다
    swipeGrowThreshold: 10,
  },

  // 퇴근봇: 유튜브 댓글 가져오기·답글 (GAME_SPEC.md 11장). scripts/ 의 Node 스크립트가 읽는다
  bot: {
    // 하루에 올릴 수 있는 최대 답글 수
    maxRepliesPerDay: 20,
    // 댓글을 확인할 영상: 최근에 올린 영상 중 제목(띄어쓰기 무시)에 이 말이 들어간 것
    videoKeyword: '퇴근서바이버',
    recentVideos: 20,
    // 한 번에 가져오는 댓글 쪽수 (한 쪽 100개)
    fetchMaxPages: 5,
    // 퇴근봇이 한 번에 초안을 쓰는 댓글 수
    maxCommentsPerRun: 50,
    // 답글 최대 글자 수
    replyMaxLength: 200,
    // Codex 초안 작성 제한 시간(ms)
    codexTimeoutMs: 600000,
  },

  input: {
    // 동시에 인식할 터치 수 (조이스틱 + 여유 1)
    activePointers: 2,
  },

  // 휴대폰 가상 조이스틱 (src/systems/Controls.js)
  // fixed: 로블록스식 고정 조이스틱 (5화). 끄면 예전처럼 누른 곳에 생기고 따라온다
  joystick: {
    fixed: true,
    // 고정 자리: 화면 왼쪽에서 fixedX, 아래에서 fixedBottom (px)
    fixedX: 52,
    fixedBottom: 50,
    // 화면 왼쪽 이 비율 안을 누르면 조이스틱 (오른쪽은 조이스틱이 아니다)
    touchArea: 0.5,
    // 원을 이만큼(px) 바깥까지 눌러도 원 위로 본다 (원 가운데 기준)
    ringPad: 8,
    // 쉬는 동안 흐린 정도, 원 테두리
    idleAlpha: 0.45,
    ringWidth: 2,
    ringAlpha: 0.7,
    radius: 28,
    knobRadius: 10,
    // 이 비율보다 덜 밀면 멈춘 것으로 본다
    deadZone: 0.15,
    // 원 반지름의 이 비율만큼 밀면 최고 속도 (1이면 끝까지 밀어야 최고 속도)
    fullAt: 0.6,
    // 원 밖으로 끌면 원이 손가락을 따라온다 (fixed 일 때는 따라오지 않는다)
    follow: true,
    color: 0xffffff,
    baseAlpha: 0.25,
    knobAlpha: 0.6,
  },

  colors: {
    outline: '#1a1420',
    text: '#ffffff',
    textDim: '#b8b0c8',
    accent: '#ffd23f',
    danger: '#e03a3a',
    buttonHover: '#fff0a8',
  },

  ui: {
    fontFamily: '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
    // 480x270에서 한글 획이 읽히려면 본문 16px 안팎이 필요하다
    titleFontSize: 32,
    bodyFontSize: 16,
    smallFontSize: 12,
    titleStroke: 4,
    bodyStroke: 2,
    // 작은 글자는 외곽선이 획을 덮어 오히려 읽기 어렵다
    smallStroke: 0,
    blinkDuration: 600,
    // 게임 시작 시 조작 안내가 떠 있는 시간과 사라지는 시간(ms)
    hintDuration: 3000,
    hintFade: 800,
    blinkMinAlpha: 0.2,

    // 화면 높이에 대한 비율로 배치
    title: {
      nameY: 0.35,
      subtitleY: 0.5,
      promptY: 0.72,
      // 화면 아래에서 떨어뜨리는 거리(px)
      creditBottom: 12,
    },
    // 시작 화면 엘리베이터 버튼판 (scenes/TitleScene.js). 위치는 px
    elevator: {
      titleY: 26,
      hintY: 50,
      // 버튼판 1~(rows × columns)층, 위쪽 줄이 높은 층
      rows: 5,
      columns: 3,
      // outline: 테두리 두께, shade: 아래쪽 그늘 { 양옆 안쪽, 아래에서, 두께 }
      panel: { x: 146, y: 60, width: 128, height: 188, radius: 6, outline: 1, shade: { inset: 4, bottom: 5, height: 2 } },
      display: { y: 66, width: 72, height: 18 },
      // 버튼 반지름, 첫 버튼 위치, 버튼 사이, 누르는 범위를 그림보다 넓게(px). 누르는 범위끼리 겹치지 않게 간격 > (반지름 + touchPad) × 2
      // outline: 버튼 테두리, selectedRing: 고른 버튼 둘레 고리 { 두께, 버튼에서 떨어진 거리 }
      button: { radius: 11, startX: 178, startY: 102, gapX: 32, gapY: 32, touchPad: 4, outline: 2, selectedRing: { width: 2, gap: 3 } },
      info: { x: 370, nameY: 110, statusY: 136, introY: 168, promptY: 222, wrap: 160 },
      colors: {
        panel: 0xc9ccd6,
        panelDark: 0x8f94a3,
        display: 0x1a1420,
        displayText: '#ff8a3a',
        lit: 0xffd23f,
        locked: 0x5a5468,
        unbuilt: 0x3a3048,
        lockedText: '#8a8498',
        selected: 0xffffff,
        clearMark: '#5bd16a',
      },
      // 잠긴 층을 누르면 흔들림, 열린 층을 누르면 눌림, 출발까지(ms)
      shake: { distance: 2, duration: 40, repeat: 2 },
      press: { scale: 0.85, duration: 80 },
      startDelay: 300,
    },
    gameInfo: {
      labelOffsetY: -12,
      infoOffsetY: 12,
    },
  },
};
