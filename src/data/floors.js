// 층 목록 (GAME_SPEC.md 12장 "판 구조", "층 구성"). 항목 하나를 추가하면 엘리베이터에 층이 생긴다
// 배열 순서 = 올라가는 순서가 아니라 공개 순서. 첫 층은 처음부터 열려 있고, 앞 층을 클리어하면 다음 층이 열린다
//
// 항목 필드
//   id        층 번호 (엘리베이터 버튼 숫자)
//   name      화면에 보이는 이름 ("15층")
//   zone      구역 이름 ("기획팀")
//   intro     엘리베이터에서 층을 고르면 보이는 한 줄 소개
//   theme     분위기
//     floor     바닥 무늬 { pattern: 'carpet' | 'tile', base, dark, light } (색은 '#rrggbb')
//     light     조명 색을 화면 전체에 얇게 덮는다 { color: 0xrrggbb, alpha } (없으면 null)
//     music     배경음악 이름 (src/data/music.js)
//     wall      시즌 2 창가 벽 그림 이름 (public/s2/wall-<이름>.png, 없으면 벽 없음)
//     desk      시즌 2 책상 그림 이름 (public/s2/<이름>.png, 없으면 보통 책상)
//   map       맵. 좌표는 픽셀, 가구는 발밑(아래쪽 가운데) 기준
//     width, height   맵 크기 (화면 480x270 보다 넓게, 카메라가 따라간다)
//     start           주인공이 시작하는 곳 [x, y]
//     desk            내 자리 책상 발밑 [x, y]
//     stairs          18:00 에 계단이 생길 수 있는 곳들 [[x, y], ...]. 그때 주인공에게서 가장 먼 곳에 생긴다
//     furniture       [{ type, positions: [[x, y], ...] }] (그림은 src/art/office.js, 막는 크기는 config furnitureBlock)
//     rooms           유리벽 회의실 [{ name, x, y, w, h, door: 'top' | 'bottom' | 'left' | 'right' }] (systems/Rooms.js, 없으면 없음)
//     walls           회의실 밖 낱장 유리 칸막이 [{ x1, y1, x2, y2 }] 가로 또는 세로 한 줄 (없으면 없음)
//   stages    시간대별 난이도. 17:00 부터 at 분이 지나면 그 단계 값으로 서서히 바뀐다 (단계 사이는 부드럽게 이어진다)
//               interval: 다음 적이 나오기까지 간격(ms), batch: 한 번에 나오는 수 [최소, 최대]
//               hp / speed: 몬스터 기본 체력·속도에 곱하는 배율
//   enemies   저절로 나오는 몬스터 [{ id, weight: 나올 비중, from: 17:00 부터 몇 분 뒤부터(없으면 처음부터) }]
//   waves     몰려오는 패턴: 그 시각(17:00 부터 분)에 한꺼번에 나온다
//               ring: "전체 회신 폭탄!" 주인공을 빙 둘러 사방에서 / line: 한쪽에서 줄지어 (gap: 줄 간격 px)
//               boss: 보스 한 마리 (enemy 필수) / warning: 글자만 띄우는 알림
//               enemy: 나올 몬스터 id (없으면 그 시각에 나올 수 있는 몬스터 중에서 고른다)
//               warning: 있으면 그 글자를 화면에 크게 띄운다 (ring 은 없어도 "전체 회신 폭탄!")
//   elites    엘리트 등장 [{ id, at }] (src/data/elites.js)
//   ending    있으면 이 층을 깼을 때 칼퇴 엔딩 장면 'season1' | 'season2' (시즌 마지막 층, scenes/EndingScene.js)
//   rules     특별 규칙 [{ type, ... }] (systems/FloorRules.js). 없으면 []

export const FLOORS = [
  {
    id: 15,
    name: '15층',
    zone: '기획팀',
    intro: '옆 팀 과장과 팀장님이 기다리는 기획팀',
    theme: {
      floor: { pattern: 'carpet', base: '#565e74', dark: '#4b5266', light: '#626b82' },
      light: null,
      music: 'game',
      // 시즌 2: 맵 위쪽 창가 벽 그림 (public/s2/wall-<이름>.png)
      wall: 'sunset',
    },
    map: {
      width: 960,
      height: 540,
      start: [480, 270],
      desk: [480, 238],
      stairs: [[60, 300], [900, 300], [480, 60], [480, 528]],
      furniture: [
        {
          type: 'desk',
          positions: [
            // 시작 화면 네 귀퉁이 책상 묶음 (가운데는 비워 둔다)
            [300, 200], [356, 200], [604, 200], [660, 200],
            [300, 380], [356, 380], [604, 380], [660, 380],
            // 바깥쪽 책상 줄
            [100, 110], [156, 110], [804, 110], [860, 110],
            [100, 480], [156, 480], [804, 480], [860, 480],
          ],
        },
        {
          type: 'plant',
          positions: [
            [24, 40], [936, 40], [24, 520], [936, 520],
            [480, 170], [480, 430], [250, 300], [710, 300],
          ],
        },
      ],
    },
    stages: [
      { at: 0, interval: 1150, batch: [1, 1], hp: 1, speed: 1 },
      { at: 10, interval: 950, batch: [1, 2], hp: 1.15, speed: 1.02 },
      { at: 20, interval: 900, batch: [1, 2], hp: 1.25, speed: 1 },
      { at: 30, interval: 750, batch: [1, 2], hp: 1.45, speed: 1.03 },
      { at: 40, interval: 600, batch: [1, 2], hp: 1.7, speed: 1.06 },
      { at: 50, interval: 480, batch: [2, 3], hp: 2, speed: 1.1 },
      { at: 55, interval: 440, batch: [2, 3], hp: 2.05, speed: 1.12 },
    ],
    enemies: [
      { id: 'email', weight: 1 },
      { id: 'pptx-final', weight: 0.45, from: 14 },
      { id: 'meeting', weight: 0.4, from: 20 },
      { id: 'postit', weight: 0.18, from: 25 },
      { id: 'deadline', weight: 0.7, from: 50 },
    ],
    waves: [
      { at: 3, type: 'line', count: 5, gap: 16, enemy: 'email' },
      { at: 6, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 9, type: 'ring', count: 8 },
      { at: 12, type: 'line', count: 8, gap: 16, enemy: 'email' },
      { at: 16, type: 'ring', count: 6 },
      { at: 20, type: 'line', count: 8, gap: 16, enemy: 'email' },
      { at: 25, type: 'line', count: 8, gap: 16, enemy: 'email' },
      { at: 30, type: 'boss', enemy: 'team-lead', warning: '팀장님 등장!' },
      { at: 36, type: 'line', count: 10, gap: 14, enemy: 'email' },
      { at: 40, type: 'ring', count: 10 },
      { at: 44, type: 'line', count: 10, gap: 14, enemy: 'email' },
      { at: 48, type: 'line', count: 12, gap: 14, enemy: 'email' },
      { at: 50, type: 'ring', count: 12 },
      { at: 55, type: 'warning', warning: '퇴근 5분 전!' },
      { at: 55.2, type: 'ring', count: 12 },
      { at: 58, type: 'line', count: 12, gap: 12, enemy: 'email' },
    ],
    // 17:15 옆 팀 과장 (팀장 전 구간을 긴장감 있게)
    elites: [{ id: 'neighbor-manager', at: 15 }],
    rules: [],
  },
  {
    id: 14,
    name: '14층',
    zone: '회의실 층',
    intro: '유리벽 회의실 미로. 회의 진행자와 팀장님까지 회의에 들어온다',
    theme: {
      floor: { pattern: 'tile', base: '#b9a98c', dark: '#a08f72', light: '#d4c6aa' },
      light: { color: 0xfff2c0, alpha: 0.07 },
      music: 'meeting',
    },
    map: {
      width: 1120,
      height: 640,
      start: [560, 356],
      desk: [560, 312],
      stairs: [[40, 222], [1080, 418], [560, 36], [300, 610]],
      // 회의실 10개가 둘레를 감싸고, 가운데 광장은 칸막이로 막혀 미로처럼 돌아가야 한다
      rooms: [
        { name: '회의실 A', x: 80, y: 70, w: 180, h: 110, door: 'bottom' },
        { name: '회의실 B', x: 340, y: 70, w: 180, h: 110, door: 'right' },
        { name: '회의실 C', x: 600, y: 70, w: 180, h: 110, door: 'bottom' },
        { name: '회의실 D', x: 860, y: 70, w: 180, h: 110, door: 'left' },
        { name: '회의실 E', x: 80, y: 265, w: 160, h: 110, door: 'right' },
        { name: '회의실 F', x: 880, y: 265, w: 160, h: 110, door: 'left' },
        { name: '회의실 G', x: 80, y: 460, w: 180, h: 110, door: 'top' },
        { name: '회의실 H', x: 340, y: 460, w: 180, h: 110, door: 'left' },
        { name: '회의실 I', x: 600, y: 460, w: 180, h: 110, door: 'top' },
        { name: '회의실 J', x: 860, y: 460, w: 180, h: 110, door: 'right' },
      ],
      walls: [
        { x1: 400, y1: 220, x2: 400, y2: 330 },
        { x1: 720, y1: 300, x2: 720, y2: 410 },
        { x1: 450, y1: 420, x2: 660, y2: 420 },
        { x1: 300, y1: 222, x2: 360, y2: 222 },
        { x1: 790, y1: 222, x2: 860, y2: 222 },
      ],
      furniture: [
        {
          type: 'plant',
          positions: [
            [24, 40], [1096, 40], [24, 620], [1096, 620],
            [300, 330], [820, 330], [560, 200], [560, 445],
          ],
        },
      ],
    },
    stages: [
      // 초반 밀도는 15층과 비슷하게 (14층의 어려움은 회의실 규칙·엘리트·팀장·미로에서)
      { at: 0, interval: 1150, batch: [1, 1], hp: 1, speed: 1 },
      { at: 10, interval: 950, batch: [1, 2], hp: 1.2, speed: 1.03 },
      { at: 20, interval: 760, batch: [1, 2], hp: 1.4, speed: 1.06 },
      { at: 30, interval: 640, batch: [1, 2], hp: 1.6, speed: 1.08 },
      { at: 40, interval: 480, batch: [2, 3], hp: 2.05, speed: 1.12 },
      { at: 50, interval: 420, batch: [2, 3], hp: 2.3, speed: 1.14 },
      { at: 55, interval: 400, batch: [2, 3], hp: 2.45, speed: 1.16 },
    ],
    // 회의 초대가 주인공 (처음 5분은 시작 무기로도 잡히는 이메일 위주). 포스트잇·보고서가 15층보다 일찍 나온다
    enemies: [
      { id: 'meeting', weight: 1, from: 5 },
      { id: 'email', weight: 0.8 },
      { id: 'pptx-final', weight: 0.35, from: 8 },
      { id: 'postit', weight: 0.25, from: 12 },
      { id: 'deadline', weight: 1, from: 48 },
    ],
    waves: [
      { at: 4, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 10, type: 'ring', count: 8 },
      { at: 18, type: 'line', count: 8, gap: 18, enemy: 'meeting' },
      { at: 25, type: 'ring', count: 10 },
      { at: 30, type: 'boss', enemy: 'team-lead', warning: '팀장님도 회의 들어오심!' },
      { at: 34, type: 'line', count: 10, gap: 14, enemy: 'email' },
      { at: 38, type: 'ring', count: 12 },
      { at: 45, type: 'line', count: 10, gap: 18, enemy: 'meeting' },
      { at: 50, type: 'ring', count: 12 },
      { at: 55, type: 'warning', warning: '퇴근 5분 전!' },
      { at: 55.2, type: 'ring', count: 14 },
      { at: 58, type: 'line', count: 12, gap: 12, enemy: 'email' },
    ],
    // 회의 진행자 → 옆 팀 과장(15층에서 따라 내려옴) → 17:30 팀장 → 회의 진행자 한 번 더
    elites: [
      { id: 'facilitator', at: 12 },
      { id: 'neighbor-manager', at: 21 },
      { id: 'facilitator', at: 42 },
    ],
    rules: [
      {
        type: 'meetingDoors',
        // 17:06 부터 (시작 무기만으로 회의 초대 떼를 감당하기 어렵다)
        first: 24000,
        every: 4500,
        count: [2, 4],
        enemy: 'meeting',
        range: 320,
        minDistance: 70,
        push: { strength: 120, duration: 300, spread: 0.35 },
        inset: 6,
        label: '회의 끝!',
      },
      { type: 'meetingStop', hold: 1000, label: '회의 중' },
    ],
  },
  {
    id: 13,
    name: '13층',
    zone: '기획팀',
    intro: '해 진 기획팀 사무실. 17:59에 팀장님이 기다린다 (시즌 1 마지막 층)',
    // 깨면 칼퇴 엔딩 (scenes/EndingScene.js)
    ending: 'season1',
    theme: {
      // 해가 지고 형광등이 반쯤 꺼진 사무실: 어두운 카펫에 푸른 밤빛을 덮는다
      floor: { pattern: 'carpet', base: '#3f4558', dark: '#353a4c', light: '#4a5166' },
      light: { color: 0x0c0a28, alpha: 0.3 },
      music: 'finale',
    },
    map: {
      width: 1000,
      height: 600,
      start: [500, 300],
      desk: [500, 268],
      stairs: [[70, 300], [930, 300], [500, 60], [500, 560]],
      furniture: [
        {
          type: 'desk',
          positions: [
            // 책상 줄이 사무실을 칸칸이 나눈다 (가운데 십자 통로는 비워 둔다)
            [150, 140], [206, 140], [262, 140], [738, 140], [794, 140], [850, 140],
            [150, 240], [206, 240], [262, 240], [738, 240], [794, 240], [850, 240],
            [150, 380], [206, 380], [262, 380], [738, 380], [794, 380], [850, 380],
            [150, 480], [206, 480], [262, 480], [738, 480], [794, 480], [850, 480],
            [400, 160], [600, 160], [400, 450], [600, 450],
          ],
        },
        {
          type: 'plant',
          positions: [
            [24, 40], [976, 40], [24, 580], [976, 580],
            // 가운데 십자 통로는 비워 둔다
            [500, 200], [500, 400], [340, 200], [660, 400],
          ],
        },
      ],
    },
    // 14층보다 조금 더 세게. 17:59 에 시계가 멈추면 몬스터는 그 단계로 계속 나온다
    stages: [
      { at: 0, interval: 1050, batch: [1, 2], hp: 1.1, speed: 1 },
      { at: 10, interval: 900, batch: [1, 2], hp: 1.3, speed: 1.03 },
      { at: 20, interval: 760, batch: [1, 2], hp: 1.5, speed: 1.06 },
      { at: 30, interval: 640, batch: [1, 2], hp: 1.75, speed: 1.08 },
      { at: 40, interval: 520, batch: [2, 3], hp: 2.1, speed: 1.12 },
      { at: 50, interval: 460, batch: [2, 3], hp: 2.35, speed: 1.14 },
      { at: 58.9, interval: 460, batch: [2, 3], hp: 2.35, speed: 1.14 },
      // 팀장님과 붙는 동안은 몬스터가 드문드문 (보스에게 집중)
      { at: 59, interval: 2000, batch: [1, 1], hp: 2.35, speed: 1.14 },
    ],
    // 15·14층 몬스터가 다 섞여 나온다
    enemies: [
      { id: 'email', weight: 1 },
      { id: 'pptx-final', weight: 0.5, from: 6 },
      { id: 'meeting', weight: 0.6, from: 10 },
      { id: 'postit', weight: 0.25, from: 15 },
      { id: 'deadline', weight: 0.8, from: 45 },
    ],
    waves: [
      { at: 3, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 8, type: 'ring', count: 8 },
      { at: 14, type: 'line', count: 8, gap: 18, enemy: 'meeting' },
      { at: 26, type: 'ring', count: 10 },
      { at: 32, type: 'line', count: 10, gap: 14, enemy: 'email' },
      { at: 36, type: 'ring', count: 12 },
      { at: 46, type: 'line', count: 10, gap: 18, enemy: 'meeting' },
      { at: 50, type: 'ring', count: 12 },
      { at: 55, type: 'warning', warning: '퇴근 5분 전…?' },
      { at: 55.2, type: 'ring', count: 14 },
    ],
    // 17:20 옆 팀 과장, 17:40 회의 진행자
    elites: [
      { id: 'neighbor-manager', at: 20 },
      { id: 'facilitator', at: 40 },
    ],
    rules: [
      {
        // 17:59 에서 시계가 멈추고 팀장님(진심 모드). 퇴근시켜야 18:00, 계단이 열린다
        type: 'finalBoss',
        at: 59,
        enemy: 'team-lead-final',
        warning: '17:59… 팀장님: "이거 하나만 더"',
        tempo: 1.08,
        phases: [
          {
            below: 0.7,
            line: '이거 하나만 더',
            warning: '서류 더미가 날아온다!',
            skill: {
              type: 'toss',
              first: 1200,
              every: 5000,
              telegraph: 1000,
              lines: ['이거 하나만 더', '이것도 같이 봐 줘', '급한 거야'],
              range: 260,
              radius: 30,
              grabRadius: 140,
              count: 3,
              filler: 'pptx-final',
              flightTime: 550,
              arcHeight: 34,
              scatter: 14,
              damage: 1,
              reflectTime: 450,
              reflectDamage: 25,
            },
          },
          {
            below: 0.4,
            line: '잠깐 회의 하나만',
            warning: '긴급 회의 소집!',
            spawn: { id: 'meeting', count: 6, radius: 60 },
            skill: {
              type: 'spotlight',
              first: 1500,
              every: 3200,
              telegraph: 950,
              lines: ['자, 한 명씩 말해 봐', '너는 어떻게 생각해?', '다음?', '그래서 결론이 뭐야?'],
              range: 280,
              radius: 32,
              color: 0xffd23f,
              playerEvery: 2,
              hold: 1200,
              heldLabel: '회의 참석 중…',
              heldLine: '좋아, 그럼 그렇게 하자',
            },
          },
        ],
      },
    ],
  },
  // ── 시즌 2: 영업팀 (docs/시즌2_기획.md) ──
  {
    id: 12,
    name: '12층',
    zone: '영업팀',
    intro: '전화벨이 끊이지 않는 콜센터. 울리는 전화는 받아야 한다',
    theme: {
      floor: { pattern: 'carpet', base: '#4f6a6e', dark: '#435c60', light: '#5c7a7e' },
      light: null,
      music: 'game',
      wall: 'sunset',
      // 책상 그림: 칸막이 콜센터 책상 (public/s2/desk-call.png)
      desk: 'desk-call',
    },
    map: {
      width: 1000,
      height: 620,
      start: [500, 330],
      desk: [500, 300],
      stairs: [[70, 315], [930, 315], [500, 60], [500, 580]],
      furniture: [
        {
          type: 'desk',
          // 칸막이 책상 줄 4줄 (가운데 가로 통로와 세로 통로 두 줄은 비워 둔다)
          // (처음 40개는 통로가 좁아 시험 봇이 갇혀 야근 → 줄 사이를 넓힘)
          positions: [
            [120, 130], [176, 130], [380, 130], [436, 130], [564, 130], [620, 130], [824, 130], [880, 130],
            [176, 230], [232, 230], [768, 230], [824, 230],
            [176, 420], [232, 420], [768, 420], [824, 420],
            [120, 520], [176, 520], [380, 520], [436, 520], [564, 520], [620, 520], [824, 520], [880, 520],
            [436, 325], [564, 325],
          ],
        },
        { type: 'plant', positions: [[24, 40], [976, 40], [24, 600], [976, 600]] },
        // 가운데 통로 양옆 실적판, 구석 커피 머신 (시즌 2 그림만 있는 가구)
        { type: 'target-board', positions: [[310, 330], [690, 330]] },
        { type: 'coffee-station', positions: [[40, 330], [960, 330]] },
      ],
    },
    // 15층과 같은 정도로 시작 (12층의 어려움은 전화·콜센터 팀장에서)
    stages: [
      { at: 0, interval: 1150, batch: [1, 1], hp: 1, speed: 1 },
      { at: 10, interval: 950, batch: [1, 2], hp: 1.15, speed: 1.02 },
      { at: 20, interval: 900, batch: [1, 2], hp: 1.25, speed: 1 },
      { at: 30, interval: 750, batch: [1, 2], hp: 1.45, speed: 1.03 },
      { at: 40, interval: 600, batch: [1, 2], hp: 1.7, speed: 1.06 },
      { at: 50, interval: 480, batch: [2, 3], hp: 2, speed: 1.1 },
      { at: 55, interval: 440, batch: [2, 3], hp: 2.05, speed: 1.12 },
    ],
    // 견적서가 주인공. 진상 고객은 주로 안 받은 전화에서
    // (거래처 전화는 내 자리 퀴즈 벌칙용으로 튼튼하고 빨라서 넣지 않는다: 넣었더니 시험 봇 11판 모두 17:12~17:23 야근)
    enemies: [
      { id: 'email', weight: 1 },
      { id: 'quote', weight: 0.8, from: 4 },
      { id: 'meeting', weight: 0.3, from: 18 },
      { id: 'complaint', weight: 0.25, from: 24 },
      { id: 'postit', weight: 0.25, from: 25 },
      { id: 'deadline', weight: 0.7, from: 48 },
    ],
    waves: [
      { at: 3, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 8, type: 'ring', count: 8 },
      { at: 14, type: 'line', count: 8, gap: 18, enemy: 'quote' },
      { at: 26, type: 'ring', count: 10 },
      { at: 30, type: 'boss', enemy: 'team-lead', warning: '팀장님도 영업 회의 들어오심!' },
      { at: 34, type: 'line', count: 8, gap: 16, enemy: 'complaint' },
      { at: 38, type: 'ring', count: 12 },
      { at: 46, type: 'line', count: 10, gap: 18, enemy: 'quote' },
      { at: 50, type: 'ring', count: 12 },
      { at: 55, type: 'warning', warning: '퇴근 5분 전!' },
      { at: 55.2, type: 'ring', count: 14 },
    ],
    // 17:20 콜센터 팀장, 17:42 한 번 더
    elites: [
      { id: 'callcenter-lead', at: 20 },
      { id: 'callcenter-lead', at: 42 },
    ],
    rules: [
      {
        type: 'phoneCalls',
        // 17:02 부터 11초마다, 한 번에 최대 2대. 6.5초 안에 1.3초 서 있으면 받는다
        // (처음 9초·2~3마리는 시험 봇 8판 모두 17:14~17:33 야근 → 완화)
        first: 12000,
        every: 11000,
        ring: 6500,
        maxRinging: 2,
        range: 260,
        minDistance: 50,
        answerRadius: 22,
        answerTime: 1300,
        penalty: { enemy: 'complaint', count: [1, 2] },
        reward: { xp: 4 },
      },
    ],
  },
  {
    id: 11,
    name: '11층',
    zone: '영업팀',
    intro: '마감까지 실적 목표선을 넘겨라',
    theme: {
      floor: { pattern: 'carpet', base: '#8a7258', dark: '#7a644c', light: '#9a8266' },
      light: null,
      music: 'game',
      wall: 'sunset',
      // 책상 그림: 계약서 쌓인 영업 책상 (public/s2/desk-sales.png)
      desk: 'desk-sales',
    },
    map: {
      width: 1000,
      height: 620,
      start: [500, 340],
      desk: [500, 300],
      stairs: [[60, 315], [940, 315], [500, 60], [500, 580]],
      furniture: [
        {
          type: 'desk',
          // 두 책상씩 마주 보는 섬 6개 (위 3, 아래 3). 섬 사이 통로는 넓게
          positions: [
            [172, 140], [228, 140], [172, 200], [228, 200],
            [472, 140], [528, 140],
            [772, 140], [828, 140], [772, 200], [828, 200],
            [172, 440], [228, 440], [172, 500], [228, 500],
            [472, 500], [528, 500],
            [772, 440], [828, 440], [772, 500], [828, 500],
          ],
        },
        { type: 'plant', positions: [[24, 40], [976, 40], [24, 600], [976, 600], [340, 40], [660, 40]] },
        // 가운데 통로 양옆 실적 그래프 판, 섬 바깥쪽 영업 화이트보드 (시즌 2 그림만 있는 가구)
        { type: 'graph-board', positions: [[340, 330], [660, 330]] },
        { type: 'sales-whiteboard', positions: [[340, 600], [660, 600]] },
      ],
    },
    // 12층과 같은 정도로 시작 (11층의 어려움은 실적 마감·돌진하는 그래프에서)
    stages: [
      { at: 0, interval: 1100, batch: [1, 1], hp: 1, speed: 1 },
      { at: 10, interval: 950, batch: [1, 2], hp: 1.15, speed: 1.02 },
      { at: 20, interval: 880, batch: [1, 2], hp: 1.25, speed: 1 },
      { at: 30, interval: 740, batch: [1, 2], hp: 1.45, speed: 1.03 },
      { at: 40, interval: 600, batch: [1, 2], hp: 1.7, speed: 1.06 },
      { at: 50, interval: 480, batch: [2, 3], hp: 2, speed: 1.1 },
      { at: 55, interval: 440, batch: [2, 3], hp: 2.05, speed: 1.12 },
    ],
    enemies: [
      { id: 'email', weight: 1 },
      { id: 'sales-chart', weight: 0.6, from: 3 },
      { id: 'quote', weight: 0.5, from: 10 },
      { id: 'meeting', weight: 0.3, from: 20 },
      { id: 'postit', weight: 0.25, from: 25 },
      { id: 'deadline', weight: 0.7, from: 48 },
    ],
    waves: [
      { at: 3, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 8, type: 'ring', count: 8 },
      { at: 12, type: 'line', count: 6, gap: 20, enemy: 'sales-chart' },
      { at: 22, type: 'ring', count: 10 },
      { at: 38, type: 'ring', count: 12 },
      { at: 42, type: 'line', count: 8, gap: 20, enemy: 'sales-chart' },
      { at: 47, type: 'line', count: 10, gap: 18, enemy: 'quote' },
      { at: 55, type: 'warning', warning: '퇴근 5분 전!' },
      { at: 55.2, type: 'ring', count: 14 },
    ],
    // 17:30 옆 팀 과장(영업 버전), 17:46 한 번 더
    elites: [
      { id: 'neighbor-manager-sales', at: 30 },
      { id: 'neighbor-manager-sales', at: 46 },
    ],
    rules: [
      {
        type: 'salesTarget',
        // 마감 17:15 · 17:35 · 17:50. 목표는 그 구간에 처리할 업무 수
        // (12-09 시험 봇 5판 구간별 처리: 1구간 10~79 가운데 15, 2구간 18~275 가운데 48, 3구간 103~295 가운데 193.
        //  무기가 잘 풀리면 셋 다 넘고, 안 풀리면 앞 두 번은 못 넘는 정도로 25·70·150. 처음 60·110·110 은 1구간이 너무 높았다)
        checks: [
          { at: 15, target: 25 },
          { at: 35, target: 70 },
          { at: 50, target: 150 },
        ],
        eliteBonus: 10,
        reward: [{ benefit: 'welfare', count: 3 }, { benefit: 'envelope', count: 2 }],
        // 처음 12마리는 봇이 거의 안 맞음(5판 중 실적 압박에 맞은 것 2번) → 16마리
        penalty: { enemy: 'sales-pressure', count: 16, radius: 150 },
      },
    ],
  },
  {
    id: 10,
    name: '10층',
    zone: '영업팀',
    intro: '트로피가 가득한 영업왕의 방. 17:59에 실적왕 과장이 기다린다 (시즌 2 마지막 층)',
    // 깨면 시즌 2 엔딩과 실적왕 트로피 (scenes/EndingScene.js, data/challenge.js TROPHY_FLOOR)
    ending: 'season2',
    theme: {
      floor: { pattern: 'carpet', base: '#8f7432', dark: '#7d6429', light: '#a0843c' },
      light: null,
      music: 'finale',
      wall: 'sunset',
      // 책상 그림: 금테 두른 임원 책상 (public/s2/desk-king.png)
      desk: 'desk-king',
    },
    map: {
      width: 1000,
      height: 620,
      start: [500, 340],
      desk: [500, 300],
      stairs: [[60, 315], [940, 315], [500, 60], [500, 580]],
      furniture: [
        {
          type: 'desk',
          // 가운데는 보스와 싸울 자리로 넓게 비워 둔다
          positions: [
            [220, 190], [276, 190], [724, 190], [780, 190],
            [220, 460], [276, 460], [724, 460], [780, 460],
          ],
        },
        // 위쪽 벽을 따라 트로피 진열장 (지나갈 수 없다). 아래쪽은 주인공이 가려지지 않게 낮은 트로피 받침. 계단 자리 앞은 비워 둔다
        {
          type: 'trophy-cabinet',
          positions: [
            [110, 56], [190, 56], [270, 56], [350, 56], [650, 56], [730, 56], [810, 56], [890, 56],
          ],
        },
        { type: 'trophy-stand', positions: [[360, 240], [640, 240], [360, 420], [640, 420], [150, 606], [270, 606], [390, 606], [610, 606], [730, 606], [850, 606]] },
        { type: 'plant', positions: [[24, 40], [976, 40], [24, 600], [976, 600]] },
      ],
    },
    // 11층보다 조금 더 세게. 17:59 에 시계가 멈추면 한 번 치우고, 보스전 동안에도 일반 몬스터가 계속 온다 (평소의 3분의 1쯤)
    stages: [
      // 12-15 사람 "쉬운 느낌": 무기가 자란 뒤(17:20~)를 더 세게
      { at: 0, interval: 1000, batch: [1, 1], hp: 1.05, speed: 1 },
      { at: 10, interval: 860, batch: [1, 2], hp: 1.25, speed: 1.03 },
      { at: 20, interval: 760, batch: [1, 2], hp: 1.5, speed: 1.05 },
      { at: 30, interval: 610, batch: [1, 2], hp: 1.85, speed: 1.08 },
      { at: 40, interval: 480, batch: [2, 2], hp: 2.3, speed: 1.12 },
      { at: 50, interval: 400, batch: [2, 3], hp: 2.8, speed: 1.16 },
      { at: 58.9, interval: 380, batch: [2, 3], hp: 2.9, speed: 1.16 },
      { at: 59, interval: 900, batch: [1, 2], hp: 2.3, speed: 1.12 },
    ],
    // 12층 전화 손님과 11층 실적 몬스터가 섞여 나온다
    enemies: [
      { id: 'email', weight: 0.8 },
      { id: 'quote', weight: 0.6, from: 3 },
      { id: 'sales-chart', weight: 0.5, from: 6 },
      { id: 'complaint', weight: 0.3, from: 18 },
      { id: 'sales-pressure', weight: 0.4, from: 22 },
      { id: 'meeting', weight: 0.25, from: 25 },
      { id: 'deadline', weight: 0.7, from: 48 },
    ],
    waves: [
      { at: 3, type: 'line', count: 6, gap: 16, enemy: 'email' },
      { at: 8, type: 'ring', count: 8 },
      { at: 13, type: 'line', count: 7, gap: 20, enemy: 'sales-chart' },
      { at: 25, type: 'ring', count: 10 },
      { at: 31, type: 'line', count: 8, gap: 16, enemy: 'complaint' },
      { at: 36, type: 'ring', count: 12, enemy: 'sales-pressure' },
      { at: 45, type: 'line', count: 10, gap: 18, enemy: 'quote' },
      { at: 50, type: 'ring', count: 12 },
      { at: 55, type: 'warning', warning: '퇴근 5분 전…?' },
      { at: 55.2, type: 'ring', count: 14 },
    ],
    // 17:20 콜센터 팀장, 17:40 옆 팀 과장(영업)
    elites: [
      { id: 'callcenter-lead', at: 20 },
      { id: 'neighbor-manager-sales', at: 40 },
    ],
    rules: [
      {
        // 17:59 에서 시계가 멈추고 실적왕 과장. 퇴근시켜야 18:00, 계단이 열린다
        type: 'finalBoss',
        at: 59,
        enemy: 'sales-king',
        warning: '17:59… 실적왕 과장 등장!',
        clearField: true,
        phaseGuard: 1200,
        tempo: 1.08,
        phases: [
          {
            // 처음부터: 계약서 서명 원. 주인공 발밑에 예고 → 다 찰 때 원 안이면 잠시 제자리
            below: 1,
            skill: {
              type: 'spotlight',
              first: 2500,
              every: 3400,
              telegraph: 950,
              lines: ['여기 서명만 하시면 돼요', '딱 한 장이에요~', '계약서 보셨죠?'],
              range: 300,
              radius: 40,
              color: 0xe01818,
              icon: '✍️',
              fill: [0.2, 0.55],
              damage: 1,
              // 1 이면 늘 주인공을 노린다
              playerEvery: 1,
              hold: 1000,
              heldLabel: '계약서 서명 중…',
              heldLine: '계약 감사합니다~!',
            },
          },
          {
            below: 0.7,
            line: '회식 2차 가자!',
            warning: '🎤 "회식 2차 가자!"',
            spawn: { id: 'company-dinner', count: 10, radius: 60 },
            summon: { id: 'company-dinner', count: 4, every: 4800, line: '한 명 더 불러!' },
            skill: {
              type: 'spotlight',
              first: 2200,
              every: 2900,
              telegraph: 850,
              lines: ['여기도 서명!', '특약이 하나 더 있어요', '오늘까지만 이 조건!'],
              range: 300,
              radius: 43,
              color: 0xe01818,
              icon: '✍️',
              fill: [0.2, 0.55],
              damage: 1,
              playerEvery: 1,
              hold: 1000,
              heldLabel: '계약서 서명 중…',
              heldLine: '계약 감사합니다~!',
            },
          },
          {
            below: 0.35,
            line: '3차는 노래방이다!',
            warning: '🎤 "3차는 노래방이다!"',
            spawn: { id: 'company-dinner', count: 14, radius: 75 },
            summon: { id: 'company-dinner', count: 5, every: 3800, line: '막차 끊겼어, 더 놀자!' },
            skill: {
              type: 'spotlight',
              first: 1800,
              every: 2400,
              telegraph: 800,
              lines: ['연간 계약 어때요?', '마지막 한 장!', '서명하면 보내 줄게'],
              range: 320,
              radius: 46,
              color: 0xe01818,
              icon: '✍️',
              fill: [0.2, 0.55],
              damage: 2,
              playerEvery: 1,
              hold: 1100,
              heldLabel: '계약서 서명 중…',
              heldLine: '계약 감사합니다~!',
            },
          },
        ],
      },
    ],
  },
];

export function getFloor(id) {
  const floor = FLOORS.find((f) => f.id === id);
  if (!floor) throw new Error(`알 수 없는 층: ${id}`);
  return floor;
}
