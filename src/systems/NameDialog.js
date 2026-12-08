import { checkName } from './Profile.js';

// 닉네임 입력 창 (시즌 2, 12-08). 게임 그림 위에 웹 입력란을 띄운다 (휴대폰 자판·한글 입력이 되게)
// openNameDialog({ current, first }) → 확인하면 새 닉네임, 닫으면 null
// first: 처음 등록이면 "닫기" 없이 꼭 정하게 한다
const FONT = "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

export function openNameDialog({ current = '', first = false } = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(26, 20, 32, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: '20',
      fontFamily: FONT,
      touchAction: 'auto',
    });

    const box = document.createElement('form');
    Object.assign(box.style, {
      background: '#2a2238',
      border: '3px solid #ffd23f',
      borderRadius: '10px',
      padding: '18px 22px',
      width: 'min(360px, 86vw)',
      color: '#fff',
      textAlign: 'center',
      boxShadow: '0 6px 0 #1a1420',
    });

    const title = document.createElement('div');
    title.textContent = first ? '👤 사원 등록' : '👤 닉네임 바꾸기';
    Object.assign(title.style, { color: '#ffd23f', fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' });

    const hint = document.createElement('div');
    hint.textContent = first ? '사원증에 적을 닉네임을 정해 주세요 (2~8글자)' : '새 닉네임을 적어 주세요 (2~8글자)';
    Object.assign(hint.style, { color: '#b8b0c8', fontSize: '14px', marginBottom: '12px' });

    const input = document.createElement('input');
    input.type = 'text';
    input.value = current;
    input.maxLength = 12;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = '예: 칼퇴요정';
    Object.assign(input.style, {
      width: '100%',
      boxSizing: 'border-box',
      fontSize: '20px',
      padding: '8px 10px',
      borderRadius: '6px',
      border: '2px solid #1a1420',
      fontFamily: FONT,
      textAlign: 'center',
      userSelect: 'text',
      webkitUserSelect: 'text',
    });

    const error = document.createElement('div');
    Object.assign(error.style, { color: '#ff7a7a', fontSize: '14px', minHeight: '20px', margin: '6px 0' });

    const row = document.createElement('div');
    Object.assign(row.style, { display: 'flex', gap: '10px', justifyContent: 'center' });
    const button = (label, primary) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.type = primary ? 'submit' : 'button';
      Object.assign(b.style, {
        fontFamily: FONT,
        fontSize: '16px',
        fontWeight: 'bold',
        padding: '8px 20px',
        borderRadius: '6px',
        border: '2px solid #1a1420',
        background: primary ? '#ffd23f' : '#b8b0c8',
        color: '#1a1420',
        cursor: 'pointer',
      });
      return b;
    };
    const ok = button(first ? '등록' : '바꾸기', true);
    row.append(ok);
    if (!first) {
      const cancel = button('닫기', false);
      cancel.addEventListener('click', () => finish(null));
      row.append(cancel);
    }

    box.append(title, hint, input, error, row);
    overlay.append(box);

    // 입력하는 동안 게임이 키를 가로채지 않게 (게임은 window 에서 키를 듣는다)
    const stop = (e) => e.stopPropagation();
    overlay.addEventListener('keydown', (e) => {
      stop(e);
      if (e.key === 'Escape' && !first) finish(null);
    });
    overlay.addEventListener('keyup', stop);
    overlay.addEventListener('pointerdown', stop);
    overlay.addEventListener('pointerup', stop);
    overlay.addEventListener('touchstart', stop);

    input.addEventListener('input', () => (error.textContent = ''));
    box.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.trim();
      const problem = checkName(name);
      if (problem) {
        error.textContent = problem;
        input.focus();
        return;
      }
      finish(name);
    });

    function finish(value) {
      overlay.remove();
      resolve(value);
    }

    document.body.append(overlay);
    // 휴대폰은 바로 자판이 올라오게
    setTimeout(() => input.focus(), 50);
  });
}
