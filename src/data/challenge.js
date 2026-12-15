// 이번 주 도전 층 (시즌 2, 12-08): 매주 월요일(한국 시각)마다 도전 층이 바뀐다. 게임과 랭킹 서버가 같이 쓴다
// 그 주에 도전 층에서 처리한 업무 수 최고 기록으로 주간 순위를 매긴다
// 새 층이 생기면 CHALLENGE_FLOORS 에 추가한다 (랭킹 서버도 다시 올린다: server 폴더에서 npx wrangler deploy)
export const CHALLENGE_FLOORS = [15, 14, 13, 12];

const DAY = 24 * 3600 * 1000;
const KST = 9 * 3600 * 1000;

// 한국 시각 기준 주 번호 (1970-01-05 월요일부터 센다)
export function weekIndex(ms = Date.now()) {
  return Math.floor((ms + KST - 4 * DAY) / (7 * DAY));
}

// 이번 주 월요일 날짜 "2026-12-07" (주간 기록의 이름)
export function weekKey(ms = Date.now()) {
  const monday = weekIndex(ms) * 7 * DAY + 4 * DAY;
  return new Date(monday).toISOString().slice(0, 10);
}

export function weeklyFloor(ms = Date.now()) {
  return CHALLENGE_FLOORS[weekIndex(ms) % CHALLENGE_FLOORS.length];
}

// 한국 시각 기준 달 "2026-12", 지난달 "2026-11"
export function monthKey(ms = Date.now()) {
  return new Date(ms + KST).toISOString().slice(0, 7);
}

export function previousMonthKey(ms = Date.now()) {
  const d = new Date(ms + KST);
  d.setUTCDate(1);
  d.setUTCDate(0);
  return d.toISOString().slice(0, 7);
}

// 실적왕 트로피: 10층(시즌 2 마지막 층)을 깬 사원의 닉네임 옆 🏆 (꾸미기만, 능력은 그대로)
export const TROPHY_FLOOR = 10;
export const TROPHY_MARK = '🏆';
// bestFloor: 가장 아래까지 깬 층 번호 (작을수록 아래)
export const hasTrophy = (bestFloor) => bestFloor != null && bestFloor <= TROPHY_FLOOR;
// 닉네임 앞에 붙는 표시: 단 메달 + 트로피
export function nameMarks(u) {
  const marks = `${MEDAL_MARKS[u.badge?.place] ?? ''}${hasTrophy(u.bestFloor) ? TROPHY_MARK : ''}`;
  return marks ? `${marks} ` : '';
}

// 메달 이름 "12월 돈 1등"
export const BOARD_NAMES = { salary: '돈', welfare: '복지포인트', level: '레벨' };
export const MEDAL_MARKS = { 1: '🥇', 2: '🥈', 3: '🥉' };
export function medalLabel(m) {
  return `${MEDAL_MARKS[m.place] ?? ''} ${Number(m.month.slice(5))}월 ${BOARD_NAMES[m.board] ?? m.board} ${m.place}등`;
}
