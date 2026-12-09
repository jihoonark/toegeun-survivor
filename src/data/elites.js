// 엘리트 목록 (GAME_SPEC.md 12장 "엘리트"). 항목 하나를 추가하면 층 데이터(floors.js elites)에서 부를 수 있다
// 일반 몬스터보다 강하고 보스보다 약한 층별 강적. 나올 때 경고 글자, 화면 아래 체력 막대, 머리 위 이름표가 붙고
// 기술을 쓰기 전에 반드시 바닥에 예고 표시를 먼저 보여 준다 (systems/Elites.js)
//
// 항목 필드 (몬스터 필드는 src/data/enemies.js 와 같다: art, hp, speed, contactDamage, xp, xpPieces, scale,
//            bodyWidth/bodyHeight, hitRadius, hop, knockbackScale, stunScale, credit)
//   id        고유 이름 (영문)
//   name      머리 위 이름표와 체력 막대에 보이는 이름
//   warning   나올 때 화면에 크게 뜨는 글자
//   defeatLine 잡았을 때 화면에 크게 뜨는 말
//   skill     기술 { type, first, every, telegraph, lines, ... }
//               type: systems/Elites.js 의 SKILLS 에 있는 기술 이름
//               first: 나온 뒤 첫 기술까지(ms), every: 그다음부터 간격(ms)
//               telegraph: 예고 표시가 떠 있는 시간(ms). 이동안 엘리트는 멈춰서 준비한다
//               lines: 기술을 쓸 때 말풍선 대사 (하나를 고른다)
//               나머지는 기술마다 다르다 (Elites.js 의 기술 설명 참고)

export const ELITES = [
  {
    // 12층 콜센터 (시즌 2). 전화 줄을 올가미처럼 던진다: 주인공 발밑에 예고 원 + 줄 → 원 안에 있으면 끌려가 잠깐 붙잡힌다
    id: 'callcenter-lead',
    name: '콜센터 팀장',
    warning: '콜센터 팀장 등장!',
    defeatLine: '고객님, 통화 종료하겠습니다!',
    art: 'callcenter-lead',
    scale: 1.4,
    hp: 85,
    speed: 40,
    contactDamage: 2,
    xp: 25,
    xpPieces: 6,
    knockbackScale: 0.2,
    stunScale: 0.4,
    bodyWidth: 20,
    bodyHeight: 10,
    hitRadius: 16,
    hop: null,
    // 시즌 2 걷기·액션 그림: 0 전화 줄 던지기, 1 잡아당기기, 2 헤드셋에 소리치기
    motion: { cast: 0, fire: 1, idle: [2] },
    skill: {
      type: 'lasso',
      // 12-08 사람 요청 "던지는 시간이 오래 걸린다" → 첫 기술 2.5→2초, 간격 5.2→4초, 준비 0.9→0.6초, 예고 원 26→34
      first: 2000,
      every: 4000,
      telegraph: 600,
      lines: ['잠깐만요, 연결해 드릴게요~', '끊지 마세요!', '아직 상담 안 끝났어요', '통화 대기 중이세요~'],
      // 주인공이 range(px) 안에 있을 때만. 예고 원 반지름 radius(px)
      range: 200,
      radius: 34,
      color: 0x3f8fe0,
      // 원 안에 있으면 pull(px) 만큼 pullTime(ms) 동안 끌려가고 hold(ms) 동안 제자리, damage 만큼 멘탈
      // (처음엔 멘탈 1·0.9초였는데 시험 봇이 콜센터 팀장에게 가장 많이 맞음 → 끌려가는 것만 벌칙으로)
      pull: 60,
      pullTime: 380,
      hold: 650,
      heldLabel: '통화 연결 중…',
      damage: 0,
    },
    credit: null,
  },
  {
    // 15층 17:15. 주인공 발밑에 예고 원을 띄우고, 자기 둘레 몬스터를 그 원 안으로 던져 떠넘긴다
    id: 'neighbor-manager',
    name: '옆 팀 과장',
    warning: '옆 팀 과장 등장!',
    defeatLine: '그건 그쪽 팀 일입니다!',
    art: 'neighbor-manager',
    scale: 1.4,
    hp: 70,
    speed: 40,
    contactDamage: 2,
    xp: 25,
    xpPieces: 6,
    knockbackScale: 0.2,
    stunScale: 0.4,
    bodyWidth: 20,
    bodyHeight: 10,
    hitRadius: 16,
    hop: null,
    // 시즌 2 걷기·액션 그림: 0 상자 떠밀기, 1 안경 고쳐 쓰기, 2 상자 던지기 (몬스터 motion 과 같은 뜻, data/enemies.js 참고)
    motion: { cast: 0, fire: 2, idle: [1] },
    skill: {
      type: 'toss',
      first: 2500,
      every: 5500,
      telegraph: 1000,
      lines: ['이거 우리 팀 일 아니죠?', '그쪽 팀 일 같은데요?', '저희는 바빠서요~', '이건 넘길게요'],
      // 주인공이 range(px) 안에 있을 때만. 예고 원 반지름 radius(px)
      range: 180,
      radius: 28,
      // 자기 둘레 grabRadius(px) 안 일반 몬스터 count 마리 (모자라면 filler 몬스터를 새로 꺼내 던진다)
      grabRadius: 110,
      count: 3,
      filler: 'email',
      // 날아가는 시간(ms), 포물선 높이(px), 원 안에서 흩어지는 거리(px), 떨어질 때 원 안에 있으면 깎이는 멘탈
      flightTime: 550,
      arcHeight: 30,
      scatter: 14,
      damage: 1,
      // 날아오는 몬스터를 무기로 맞히면 과장에게 되돌아간다("반송!"): 돌아가는 시간(ms), 과장이 받는 피해
      reflectTime: 450,
      reflectDamage: 6,
    },
    credit: null,
  },
  {
    // 14층. 돌아가며 지목한다: 주인공 근처 몬스터 → … → 주인공. 노란 원이 다 찰 때 원 안이면 잠시 제자리
    id: 'facilitator',
    name: '회의 진행자',
    warning: '회의 진행자 등장!',
    defeatLine: '회의는 여기까지 하시죠!',
    art: 'facilitator',
    scale: 1.4,
    hp: 80,
    speed: 34,
    contactDamage: 2,
    xp: 25,
    xpPieces: 6,
    knockbackScale: 0.2,
    stunScale: 0.4,
    bodyWidth: 20,
    bodyHeight: 10,
    hitRadius: 16,
    hop: null,
    // 시즌 2 걷기·액션 그림: 0 지시봉으로 가리키기(지목할 때 그쪽을 본다), 1 손뼉, 2 헤드셋 잡고 말하기
    motion: { cast: 0, fire: 0, idle: [1, 2] },
    skill: {
      type: 'spotlight',
      first: 2000,
      every: 3600,
      telegraph: 950,
      lines: ['한 분씩 의견 말씀해 주세요', '다음 분?', '이쪽 분 생각은요?', '돌아가면서 한마디씩요'],
      // 주인공이 range(px) 안에 있을 때만. 예고 원 반지름 radius(px), 노란 원
      range: 220,
      radius: 30,
      color: 0xffd23f,
      // playerEvery 번째 차례마다 주인공을 지목 (나머지는 주인공 근처 몬스터)
      playerEvery: 2,
      // 지목되면 hold(ms) 동안 제자리, 머리 위 글자와 진행자 대사
      hold: 1300,
      heldLabel: '의견 말씀 중…',
      heldLine: '네, 좋은 의견 감사합니다~',
    },
    credit: null,
  },
];

// 엘리트 표시를 붙이고, 머리 위 이름표는 name 으로
for (const elite of ELITES) {
  elite.elite = true;
  elite.label ??= elite.name;
}

// 11층 17:30 옆 팀 과장 재등장 (영업 버전): 기술은 같고, 영업 말투로 견적서를 떠넘긴다. 조금 더 튼튼하다
const neighbor = ELITES.find((e) => e.id === 'neighbor-manager');
ELITES.push({
  ...neighbor,
  id: 'neighbor-manager-sales',
  name: '옆 팀 과장(영업)',
  warning: '옆 팀 과장, 영업팀으로 옮겼다!',
  defeatLine: '이번 달 숫자는 각자 채우시죠!',
  hp: 90,
  skill: {
    ...neighbor.skill,
    lines: ['이번 달 숫자 좀 나눠 가져요', '이 고객은 그쪽 담당이죠?', '견적은 그쪽이 내 주세요~', '실적은 우리 팀 거예요'],
    filler: 'quote',
  },
  credit: null,
});

export function getElite(id) {
  const elite = ELITES.find((e) => e.id === id);
  if (!elite) throw new Error(`알 수 없는 엘리트: ${id}`);
  return elite;
}
