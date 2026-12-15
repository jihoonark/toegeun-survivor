// 몬스터 목록. 항목 하나를 추가하면 게임에 들어간다 (GAME_SPEC.md 4장)
//
// 항목 필드
//   id             고유 이름 (영문)
//   name           화면에 보이는 이름
//   art            그림 키. src/art/enemies.js 에 없으면 기본 몬스터 그림을 쓴다
//   hp             체력
//   speed          주인공을 쫓는 속도(px/초)
//   contactDamage  주인공에게 닿았을 때 깎는 멘탈
//   xp             처치 시 떨어뜨리는 결재 서류(경험치)
//   (어느 층에서 얼마나 자주, 몇 분부터 나오는지는 층 데이터 src/data/floors.js 의 enemies)
//   scale          그림 크기 배율 (없으면 1)
//   label          머리 위에 떠 있는 글자 (없으면 없음)
//   labelTime      있으면 label 이 이 시간(ms) 뒤 사라진다 (쪼개져 나온 작은 몬스터들처럼 많이 몰릴 때)
//   splitInto      처치하면 쪼개져 나오는 몬스터 { id, count } (없으면 null)
//   bodyWidth/bodyHeight  발밑 충돌 판정 크기 (몬스터끼리 밀어내기, 주인공과 닿기)
//   hitRadius      투사체에 맞는 판정 반지름. 바닥이 아니라 몸 한가운데 기준(px)
//   hop            통통 뛰기 { height: 높이 px, duration: 한 번 뛰는 시간 ms, squash: 착지 찌그러짐 0~1 }
//                  안 뛰는 몬스터는 null
//   boss           true 면 화면 위에 체력 막대가 뜬다 (config spawn.waves 의 boss 로 나온다)
//   summon         있으면 every(ms)마다 id 몬스터를 count 마리 불러낸다 { id, count, every }
//   knockbackScale 넉백 받는 비율 (없으면 1, 0이면 안 밀림)
//   stunScale      스테이플러 고정 시간 비율 (없으면 1)
//   xpPieces       처치 시 결재 서류를 몇 장으로 나눠 떨어뜨리는지 (없으면 1)
//   group          있으면 저절로 나올 때 이만큼 한꺼번에 모여서 나온다 (포스트잇 떼) / groupGap: 서로 떨어진 거리(px)
//   attack         있으면 말풍선을 쏜다 (systems/EnemyShots.js)
//                  { lines: 쏘는 말, interval(ms), speed(px/초), damage, range(px), lifetime(ms),
//                    rageAfter(ms): 나온 뒤 이만큼 지나면 화남, rageBelow: 체력이 이 비율 아래면 화남,
//                    rageInterval, rageCount: 화나면 몇 갈래, rageSpread: 갈래 사이 각도(도),
//                    rageSpeed: 화나면 이동 속도 배율, rageLabel: 화나면 바뀌는 머리 위 글자,
//                    parryLines: 무기로 말풍선을 맞혀 깨뜨렸을 때 찍히는 글자 (하나를 고른다) }
//                  count/spread: 화나기 전 갈래 수와 각도(없으면 1발), image: 말풍선 대신 날아가는 그림 이름, spin: 그림이 도는 빠르기(도/초)
//   dash           있으면 가끔 멈춰 위로 솟았다가(예고) 주인공 쪽으로 돌진한다
//                  { every(ms) 다음 돌진까지, range(px) 주인공이 이 안일 때만, telegraph(ms) 예고, time(ms) 돌진 시간,
//                    speed(px/초) 돌진 속도, stretch 예고 때 위로 늘어나는 비율 }
//   defeat         처치될 때 날아가는 연출 { text: 도장 글자, fx: 'fling' | 'stamp' | 'shrink' } (systems/Takedowns.js, 없으면 종이 조각만)
//   defeatLine     보스를 잡았을 때 화면에 크게 뜨는 말 (없으면 "○○님 퇴근!")
//   credit         시청자 아이디어면 { nickname, comment }, 아니면 null
//                  credit이 있으면 등장할 때 "○○님의 [이름]" 이름표가 붙는다

export const ENEMIES = [
  // ── 시즌 2: 10층 영업왕 ──
  {
    // 10층 17:59 구역 보스. 시계가 멈춘 채 나오고, 퇴근시켜야 18:00 (층 규칙 finalBoss, data/floors.js 10층)
    // 명함 부채꼴은 여기 attack, 계약서 서명 원과 회식 소환은 층 데이터 phases 에서 단계마다 바뀐다
    id: 'sales-king',
    name: '실적왕 과장',
    label: '이번 달도 1등!',
    art: 'sales-king',
    scale: 1.8,
    // 사람 12-15 "보스가 더 강해야": 600 → 1500, 두 번째 플레이도 "쉬운 느낌" → 1800 (2000 은 시험 봇이 공격력 7이어도 8판 중 2판)
    hp: 1800,
    fixedHp: true,
    speed: 48,
    contactDamage: 2,
    xp: 80,
    xpPieces: 14,
    boss: true,
    attack: {
      lines: ['제 명함입니다', '한 장 받으세요'],
      image: 'shot-card',
      spin: 540,
      interval: 1900,
      count: 5,
      spread: 20,
      speed: 114,
      damage: 1,
      range: 280,
      lifetime: 3000,
      // 체력이 반 아래면 명함 7장
      rageAfter: Infinity,
      rageBelow: 0.5,
      rageInterval: 1700,
      rageCount: 7,
      rageSpread: 19,
      rageSpeed: 1.15,
      rageLabel: '목표 초과 모드',
      // 명함을 깰 때 글자는 안 찍는다 (한꺼번에 여러 장이라 글자가 보스를 덮었다)
      parryLines: [],
    },
    knockbackScale: 0.05,
    stunScale: 0.2,
    bodyWidth: 24,
    bodyHeight: 10,
    hitRadius: 20,
    hop: null,
    defeatLine: '…자네가 이번 달 1등이야',
    // 0 명함 던지기, 1 계약서 내밀기, 2 마이크 들고 "회식 가자"
    motion: { shoot: 0, cast: 1, fire: 1, summon: 2, idle: [2] },
    credit: null,
  },
  {
    // 실적왕이 "회식 2차 가자!" 하면 몰려오는 노래방 마이크. 약하지만 조금 빠르다
    id: 'company-dinner',
    name: '회식 2차',
    art: 'company-dinner',
    hp: 5,
    speed: 48,
    contactDamage: 1,
    xp: 2,
    bodyWidth: 14,
    bodyHeight: 8,
    hitRadius: 11,
    hop: { height: 6, duration: 360, squash: 0.25 },
    defeat: { text: '먼저 갈게요', fx: 'fling' },
    credit: null,
  },
  // ── 시즌 2: 11층 실적 그래프 ──
  {
    // 막대그래프 몬스터. 가끔 멈춰서 위로 쭉 솟았다가(예고) 주인공 쪽으로 돌진한다 (dash)
    id: 'sales-chart',
    name: '실적 그래프',
    label: '숫자 봐 봐',
    labelTime: 1400,
    art: 'sales-chart',
    scale: 1.1,
    hp: 6,
    speed: 30,
    contactDamage: 1,
    xp: 3,
    bodyWidth: 18,
    bodyHeight: 9,
    hitRadius: 13,
    hop: { height: 3, duration: 640, squash: 0.2 },
    dash: { every: 3600, range: 150, telegraph: 650, time: 420, speed: 190, stretch: 0.45 },
    defeat: { text: '목표 하향', fx: 'stamp' },
    credit: null,
  },
  {
    // 실적 미달일 때 몰려오는 빨간 화살표 (층 규칙 salesTarget). 약하지만 빠르고 떼로 온다
    id: 'sales-pressure',
    name: '실적 압박',
    label: '실적 미달!',
    labelTime: 900,
    art: 'sales-pressure',
    scale: 0.8,
    hp: 1,
    speed: 64,
    contactDamage: 1,
    xp: 1,
    bodyWidth: 12,
    bodyHeight: 6,
    hitRadius: 9,
    hop: { height: 4, duration: 300, squash: 0.25 },
    defeat: { text: '분발할게요', fx: 'fling' },
    credit: null,
  },
  // ── 시즌 2: 12층 콜센터 ──
  {
    // 안 받은 전화가 진상 고객이 되어 튀어나온다 (층 규칙 phoneCalls). 튼튼하고 끈질기다
    id: 'complaint',
    name: '진상 고객',
    label: '책임자 바꿔요!',
    labelTime: 1600,
    art: 'complaint',
    scale: 1.1,
    hp: 7,
    speed: 44,
    contactDamage: 1,
    xp: 3,
    bodyWidth: 18,
    bodyHeight: 9,
    hitRadius: 13,
    hop: { height: 5, duration: 380, squash: 0.25 },
    defeat: { text: '통화 종료', fx: 'shrink' },
    credit: null,
  },
  {
    // 잡으면 작은 견적서 두 장으로 찢어진다
    id: 'quote',
    name: '견적서',
    label: '견적 다시요',
    labelTime: 1200,
    art: 'quote',
    hp: 4,
    speed: 36,
    contactDamage: 1,
    xp: 2,
    bodyWidth: 16,
    bodyHeight: 8,
    hitRadius: 12,
    hop: { height: 4, duration: 560, squash: 0.2 },
    splitInto: { id: 'quote-small', count: 2 },
    defeat: { text: '반려', fx: 'stamp' },
    credit: null,
  },
  {
    id: 'quote-small',
    name: '수정 견적서',
    art: 'quote-small',
    scale: 0.75,
    hp: 2,
    speed: 44,
    contactDamage: 1,
    xp: 1,
    bodyWidth: 12,
    bodyHeight: 6,
    hitRadius: 9,
    hop: { height: 4, duration: 420, squash: 0.2 },
    defeat: { text: '반려', fx: 'stamp' },
    credit: null,
  },
  {
    id: 'email',
    name: '이메일',
    art: 'email',
    hp: 3,
    speed: 38,
    contactDamage: 1,
    xp: 1,
    bodyWidth: 16,
    bodyHeight: 8,
    hitRadius: 11,
    hop: { height: 6, duration: 480, squash: 0.25 },
    defeat: { text: '삭제', fx: 'fling' },
    credit: null,
  },
  {
    // 잡으면 최종2 두 개로, 최종2 를 잡으면 진짜최종 두 개로 쪼개진다
    id: 'pptx-final',
    name: '최종.pptx',
    label: '최종.pptx',
    art: 'pptx',
    scale: 1.15,
    hp: 5,
    speed: 30,
    contactDamage: 1,
    xp: 2,
    bodyWidth: 18,
    bodyHeight: 9,
    hitRadius: 13,
    hop: { height: 4, duration: 620, squash: 0.2 },
    splitInto: { id: 'pptx-final2', count: 2 },
    defeat: { text: '반려', fx: 'stamp' },
    credit: null,
  },
  {
    id: 'pptx-final2',
    name: '최종2.pptx',
    label: '최종2.pptx',
    labelTime: 900,
    art: 'pptx',
    scale: 0.85,
    hp: 3,
    speed: 42,
    contactDamage: 1,
    xp: 1,
    bodyWidth: 14,
    bodyHeight: 7,
    hitRadius: 10,
    hop: { height: 4, duration: 480, squash: 0.2 },
    splitInto: { id: 'pptx-real-final', count: 2 },
    defeat: { text: '반려', fx: 'stamp' },
    credit: null,
  },
  {
    id: 'pptx-real-final',
    name: '진짜최종.pptx',
    label: '진짜최종.pptx',
    labelTime: 900,
    art: 'pptx',
    scale: 0.65,
    hp: 1,
    speed: 56,
    contactDamage: 1,
    xp: 1,
    bodyWidth: 10,
    bodyHeight: 6,
    hitRadius: 7,
    hop: { height: 3, duration: 360, squash: 0.2 },
    splitInto: null,
    defeat: { text: '반려', fx: 'fling' },
    credit: null,
  },
  {
    // 퇴근 직전에만 나와서 빠르게 달려든다
    id: 'deadline',
    name: '오늘까지 되죠?',
    label: '오늘까지 되죠?',
    labelTime: 1200,
    art: 'deadline',
    hp: 4,
    // 주인공(90)보다 빨라서 도망으로는 못 피한다
    speed: 108,
    contactDamage: 2,
    xp: 3,
    bodyWidth: 14,
    bodyHeight: 8,
    hitRadius: 10,
    hop: { height: 3, duration: 260, squash: 0.15 },
    defeat: { text: '내일 할게요', fx: 'fling' },
    credit: null,
  },
  {
    // 17:30 중간 보스. 느리지만 튼튼하고, 이메일을 계속 불러낸다
    id: 'team-lead',
    name: '팀장',
    label: '이거 하나만 더',
    art: 'team-lead',
    scale: 1.6,
    hp: 130,
    speed: 32,
    contactDamage: 2,
    xp: 40,
    xpPieces: 10,
    boss: true,
    summon: { id: 'email', count: 2, every: 4500 },
    // 잔소리 말풍선. 20초가 지나거나 체력이 반 아래면 화나서 3갈래로
    attack: {
      lines: ['그거 말고', '다시 해 와', '이거 왜 이래?', '내일까지 돼?', '한 장으로 줄여 봐', '근거가 뭐야?'],
      interval: 2400,
      speed: 85,
      damage: 1,
      range: 240,
      lifetime: 3000,
      rageAfter: 20000,
      rageBelow: 0.5,
      rageInterval: 1800,
      rageCount: 3,
      rageSpread: 24,
      rageSpeed: 1.3,
      rageLabel: '화났다!!',
      parryLines: ['넵(안 함)', '확인했습니다(안 봄)', '네네~', '검토해 보겠습니다'],
    },
    knockbackScale: 0.1,
    stunScale: 0.3,
    bodyWidth: 22,
    bodyHeight: 10,
    hitRadius: 18,
    hop: null,
    defeatLine: '팀장님, 내일 뵙겠습니다!',
    // 시즌 2 걷기·액션 그림 (art/season2.js BOSS_ARTS). 숫자는 액션 자세 번호: 0 소리치기, 1 서류 던지기, 2 발 구르기
    //   shoot 잔소리 쏠 때, fire 기술 나갈 때, cast 기술 준비 중, idle 가끔 쉬는 액션
    motion: { shoot: 0, fire: 1, idle: [2] },
    credit: null,
  },
  {
    // 13층 17:59 최종 보스 (5화). 15·14층 팀장보다 튼튼하고 처음부터 잔소리 3갈래
    // 체력이 줄 때마다 기술이 바뀐다: 층 규칙 finalBoss 의 phases (data/floors.js 13층, systems/FloorRules.js)
    id: 'team-lead-final',
    name: '팀장',
    label: '이거 하나만 더',
    art: 'team-lead',
    scale: 1.8,
    hp: 500,
    fixedHp: true,
    speed: 30,
    contactDamage: 2,
    xp: 60,
    xpPieces: 12,
    boss: true,
    summon: { id: 'email', count: 2, every: 5000 },
    attack: {
      lines: ['그거 말고', '다시 해 와', '이거 왜 이래?', '내일까지 돼?', '한 장으로 줄여 봐', '근거가 뭐야?', '퇴근? 벌써?'],
      interval: 2000,
      speed: 85,
      damage: 1,
      range: 260,
      lifetime: 3000,
      rageAfter: 4000,
      rageBelow: 0.95,
      rageInterval: 2000,
      rageCount: 3,
      rageSpread: 24,
      rageSpeed: 1.2,
      rageLabel: '진심 모드',
      parryLines: ['넵(안 함)', '확인했습니다(안 봄)', '네네~', '검토해 보겠습니다'],
    },
    knockbackScale: 0.05,
    stunScale: 0.2,
    bodyWidth: 24,
    bodyHeight: 10,
    hitRadius: 20,
    hop: null,
    defeatLine: '…수고했어. 내일 보자',
    // 서류 더미 단계에서 던지기 준비(cast)는 소리치기, 던질 때(fire)는 던지기
    motion: { shoot: 0, cast: 0, fire: 1, idle: [2] },
    credit: null,
  },
  {
    // 느리고 튼튼하다. 잡으면 서류를 넉넉히
    id: 'meeting',
    name: '회의 초대',
    label: '30분만 회의할까요?',
    labelTime: 1500,
    art: 'meeting',
    scale: 1.1,
    hp: 7,
    speed: 26,
    contactDamage: 1,
    xp: 3,
    bodyWidth: 18,
    bodyHeight: 9,
    hitRadius: 13,
    hop: { height: 3, duration: 700, squash: 0.2 },
    defeat: { text: '불참', fx: 'stamp' },
    credit: null,
  },
  {
    // 작고 빠르게 세 장씩 몰려온다
    id: 'postit',
    name: '포스트잇',
    label: '이것도요',
    labelTime: 700,
    art: 'postit',
    scale: 0.7,
    hp: 1,
    speed: 54,
    contactDamage: 1,
    xp: 1,
    group: 3,
    groupGap: 10,
    bodyWidth: 10,
    bodyHeight: 6,
    hitRadius: 8,
    hop: { height: 4, duration: 320, squash: 0.25 },
    defeat: { text: '완료', fx: 'fling' },
    credit: null,
  },
  {
    // 내 자리 퀴즈를 틀리면 나온다. 주인공보다 조금 빠르고 튼튼해서 잡아야 떨어진다
    id: 'client-call',
    name: '거래처',
    label: '통화 가능하세요?',
    art: 'client-call',
    scale: 1.25,
    hp: 30,
    speed: 96,
    contactDamage: 2,
    xp: 8,
    xpPieces: 4,
    knockbackScale: 0.4,
    bodyWidth: 18,
    bodyHeight: 9,
    hitRadius: 14,
    hop: { height: 5, duration: 240, squash: 0.15 },
    defeat: { text: '통화 종료', fx: 'shrink' },
    credit: null,
  },
];

export function getEnemy(id) {
  const enemy = ENEMIES.find((e) => e.id === id);
  if (!enemy) throw new Error(`알 수 없는 몬스터: ${id}`);
  return enemy;
}
