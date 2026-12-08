import { server } from './Server.js';
import { levelOfXp } from './Profile.js';

// 🔎 닉네임 검색 창 (시즌 2, 12-08). 웹 입력란 + 결과 목록. 누른 사람의 사원 번호를 돌려준다 (닫으면 null)
// 글자를 칠 때마다 잠깐 기다렸다가 서버에서 찾는다
const FONT = "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
const MARKS = { 1: '🥇', 2: '🥈', 3: '🥉' };

export function openSearchDialog() {
  return new Promise((resolve) => {
    const css = (node, style) => Object.assign(node.style, style);
    const overlay = document.createElement('div');
    css(overlay, { position: 'fixed', inset: '0', background: 'rgba(26, 20, 32, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: '20', fontFamily: FONT, touchAction: 'auto' });
    const box = document.createElement('div');
    css(box, { background: '#2a2238', border: '3px solid #ffd23f', borderRadius: '10px', padding: '16px 18px', width: 'min(400px, 90vw)', color: '#fff', boxShadow: '0 6px 0 #1a1420' });
    const title = document.createElement('div');
    title.textContent = '🔎 사원 찾기';
    css(title, { color: '#ffd23f', fontSize: '20px', fontWeight: 'bold', textAlign: 'center', marginBottom: '10px' });
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = '닉네임 일부를 적어 주세요';
    input.maxLength = 12;
    input.autocomplete = 'off';
    css(input, { width: '100%', boxSizing: 'border-box', fontSize: '18px', padding: '8px 10px', borderRadius: '6px', border: '2px solid #1a1420', fontFamily: FONT, userSelect: 'text', webkitUserSelect: 'text' });
    const list = document.createElement('div');
    css(list, { marginTop: '10px', maxHeight: '45vh', overflowY: 'auto', minHeight: '40px' });
    const close = document.createElement('button');
    close.textContent = '닫기';
    css(close, { display: 'block', margin: '12px auto 0', fontFamily: FONT, fontSize: '16px', fontWeight: 'bold', padding: '6px 22px', borderRadius: '6px', border: '2px solid #1a1420', background: '#b8b0c8', color: '#1a1420', cursor: 'pointer' });
    close.addEventListener('click', () => finish(null));
    box.append(title, input, list, close);
    overlay.append(box);

    const note = (text) => {
      list.replaceChildren();
      const n = document.createElement('div');
      n.textContent = text;
      css(n, { color: '#b8b0c8', fontSize: '14px', textAlign: 'center', padding: '8px' });
      list.append(n);
    };
    note('닉네임을 적으면 바로 찾아 드려요');

    let timer = null;
    let asked = '';
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(find, 300);
    });

    async function find() {
      const q = input.value.trim();
      asked = q;
      if (!q) return note('닉네임을 적으면 바로 찾아 드려요');
      note('찾는 중…');
      const res = await server.search(q);
      if (asked !== q) return;
      if (res.error) return note(res.error);
      if (!res.list.length) return note('그런 사원이 없어요');
      list.replaceChildren();
      for (const u of res.list) {
        const row = document.createElement('button');
        const badge = u.badge ? `${MARKS[u.badge.place] ?? ''} ` : '';
        row.textContent = `${badge}${u.name}  ·  Lv ${levelOfXp(u.xp)}`;
        css(row, { display: 'block', width: '100%', textAlign: 'left', fontFamily: FONT, fontSize: '16px', padding: '8px 10px', marginBottom: '4px', borderRadius: '6px', border: '1px solid #5a5468', background: '#3a3048', color: '#fff', cursor: 'pointer' });
        row.addEventListener('click', () => finish(u.id));
        list.append(row);
      }
    }

    // 입력하는 동안 게임이 키를 가로채지 않게
    const stop = (e) => e.stopPropagation();
    overlay.addEventListener('keydown', (e) => {
      stop(e);
      if (e.key === 'Escape') finish(null);
    });
    overlay.addEventListener('keyup', stop);
    overlay.addEventListener('pointerdown', stop);
    overlay.addEventListener('pointerup', stop);
    overlay.addEventListener('touchstart', stop);

    function finish(id) {
      clearTimeout(timer);
      overlay.remove();
      resolve(id);
    }

    document.body.append(overlay);
    setTimeout(() => input.focus(), 50);
  });
}
