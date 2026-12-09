import { checkName } from './Profile.js';

// 닉네임 입력 창 (시즌 2, 12-08). 게임 그림 위에 웹 입력란을 띄운다 (휴대폰 자판·한글 입력이 되게)
// openNameDialog({ current, first, submit, recover, code }) → 끝나면 true, 닫으면 false
//   first: 처음 등록이면 "닫기" 없이 꼭 정하게 한다
//   submit(name): 서버에 등록·변경. 문제가 있으면 이유 글, 괜찮으면 null
//   recover(code): 사원증 코드로 이어 받기 (처음 등록 창에만). 문제가 있으면 이유 글, 괜찮으면 null
//   code: 내 사원증 코드 (닉네임 바꾸기 창 아래에 보여 준다)
export const FONT = "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

export function el(tag, style, text) {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(label, primary) {
  const b = el('button', {
    fontFamily: FONT,
    fontSize: '16px',
    fontWeight: 'bold',
    padding: '8px 20px',
    borderRadius: '6px',
    border: '2px solid #1a1420',
    background: primary ? '#ffd23f' : '#b8b0c8',
    color: '#1a1420',
    cursor: 'pointer',
  }, label);
  b.type = primary ? 'submit' : 'button';
  return b;
}

//   email·logout(12-10): 로그인한 이메일과 로그아웃 (닉네임 바꾸기 창 아래). logout() 은 문제가 있으면 이유 글
export function openNameDialog({ current = '', first = false, submit, recover, code = '', message = '', email = '', logout } = {}) {
  return new Promise((resolve) => {
    let mode = 'name'; // 'name' | 'code'
    const overlay = el('div', {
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
    const box = el('form', {
      background: '#2a2238',
      border: '3px solid #ffd23f',
      borderRadius: '10px',
      padding: '18px 22px',
      width: 'min(380px, 88vw)',
      color: '#fff',
      textAlign: 'center',
      boxShadow: '0 6px 0 #1a1420',
    });
    const title = el('div', { color: '#ffd23f', fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' });
    const hint = el('div', { color: '#b8b0c8', fontSize: '14px', marginBottom: '12px' });
    const input = el('input', {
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
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    const error = el('div', { color: '#ff7a7a', fontSize: '14px', minHeight: '20px', margin: '6px 0' });
    const row = el('div', { display: 'flex', gap: '10px', justifyContent: 'center' });
    const ok = button('', true);
    row.append(ok);
    if (!first) {
      const cancel = button('닫기', false);
      cancel.addEventListener('click', () => finish(false));
      row.append(cancel);
    }
    const foot = el('div', { color: '#b8b0c8', fontSize: '13px', marginTop: '12px', lineHeight: '1.5' });

    // 처음 등록 창: 다른 기기에서 쓰던 사원증 코드로 이어 받기
    const switcher = el('a', { color: '#7ec8e3', cursor: 'pointer', textDecoration: 'underline' });
    switcher.addEventListener('click', () => {
      mode = mode === 'name' ? 'code' : 'name';
      render();
    });

    function render() {
      error.textContent = '';
      foot.replaceChildren();
      if (mode === 'name') {
        title.textContent = first ? '👤 사원 등록' : '👤 닉네임 바꾸기';
        hint.textContent = first ? '사원증에 적을 닉네임을 정해 주세요 (2~8글자)' : '새 닉네임을 적어 주세요 (2~8글자)';
        input.value = current;
        input.maxLength = 12;
        input.placeholder = '예: 칼퇴요정';
        ok.textContent = first ? '등록' : '바꾸기';
        if (first && recover) {
          switcher.textContent = '다른 기기에서 하던 기록이 있어요 (사원증 코드)';
          foot.append(switcher);
        }
        if (!first && (email || logout)) {
          foot.append(el('div', {}, email ? `📧 ${email} 로 로그인됨` : '📧 이메일 계정 없음'));
          if (logout) {
            const out = el('a', { color: '#7ec8e3', cursor: 'pointer', textDecoration: 'underline' }, '로그아웃');
            out.addEventListener('click', async () => {
              if (busy) return;
              busy = true;
              error.style.color = '#b8b0c8';
              error.textContent = '기록 올리는 중…';
              const problem = await logout();
              busy = false;
              error.style.color = '#ff7a7a';
              if (problem) error.textContent = problem;
              else finish(true);
            });
            foot.append(out);
          }
        } else if (!first && code) {
          foot.append(el('div', {}, `🪪 내 사원증 코드: ${code}`), el('div', { fontSize: '12px' }, '휴대폰을 바꿀 때 이 코드를 입력하면 기록이 이어져요. 남에게 알려 주지 마세요'));
        }
      } else {
        title.textContent = '🪪 사원증 코드로 이어 받기';
        hint.textContent = '예전 기기의 닉네임 바꾸기 창에 있던 코드를 적어 주세요';
        input.value = '';
        input.maxLength = 16;
        input.placeholder = 'TG-XXXX-XXXX';
        ok.textContent = '이어 받기';
        switcher.textContent = '← 새로 등록할게요';
        foot.append(switcher);
      }
      setTimeout(() => input.focus(), 50);
    }

    box.append(title, hint, input, error, row, foot);
    overlay.append(box);

    // 입력하는 동안 게임이 키를 가로채지 않게 (게임은 window 에서 키를 듣는다)
    const stop = (e) => e.stopPropagation();
    overlay.addEventListener('keydown', (e) => {
      stop(e);
      if (e.key === 'Escape' && !first) finish(false);
    });
    overlay.addEventListener('keyup', stop);
    overlay.addEventListener('pointerdown', stop);
    overlay.addEventListener('pointerup', stop);
    overlay.addEventListener('touchstart', stop);
    input.addEventListener('input', () => (error.textContent = ''));

    let busy = false;
    box.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const value = input.value.trim();
      if (mode === 'name') {
        const problem = checkName(value);
        if (problem) {
          error.textContent = problem;
          input.focus();
          return;
        }
      }
      busy = true;
      ok.disabled = true;
      error.style.color = '#b8b0c8';
      error.textContent = '사원증 만드는 중…';
      const problem = mode === 'name' ? await submit?.(value) : await recover?.(value);
      busy = false;
      ok.disabled = false;
      error.style.color = '#ff7a7a';
      if (problem) {
        error.textContent = problem;
        input.focus();
        return;
      }
      finish(true);
    });

    function finish(done) {
      overlay.remove();
      resolve(done);
    }

    render();
    error.textContent = message; // 처음 띄울 때 알릴 말 ("이미 있는 닉네임이에요" 등)
    document.body.append(overlay);
  });
}
