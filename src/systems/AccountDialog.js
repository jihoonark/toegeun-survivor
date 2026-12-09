import { checkName } from './Profile.js';
import { FONT, el, button } from './NameDialog.js';

// 이메일 계정 창 (12-10). 게임 그림 위에 웹 입력란을 띄운다 (NameDialog.js 와 같은 모양)
// openAccountDialog({ mode, name, attach, signup, login, message }) → 끝나면 true, "나중에"면 false
//   mode: 'signup' | 'login' (창 아래 글자로 서로 바꿀 수 있다)
//   attach: 이미 닉네임으로 등록한 기기 → 가입 창에 닉네임 칸 없이 이메일·비밀번호만 (기록이 그대로 이어진다)
//   signup({ email, password, name }) / login({ email, password }): 문제가 있으면 이유 글, 괜찮으면 null
// 비밀번호 찾기는 없다 → 가입 창에 "잊으면 찾을 수 없어요"를 크게 보여 준다
const PW_MIN = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(type, placeholder, autocomplete) {
  const input = el('input', {
    width: '100%',
    boxSizing: 'border-box',
    fontSize: '17px',
    padding: '7px 10px',
    margin: '4px 0',
    borderRadius: '6px',
    border: '2px solid #1a1420',
    fontFamily: FONT,
    userSelect: 'text',
    webkitUserSelect: 'text',
  });
  input.type = type;
  input.placeholder = placeholder;
  input.autocomplete = autocomplete;
  input.spellcheck = false;
  input.autocapitalize = 'off';
  return input;
}

export function openAccountDialog({ mode: startMode = 'signup', name = '', attach = false, signup, login, message = '' } = {}) {
  return new Promise((resolve) => {
    let mode = startMode;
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
      overflowY: 'auto',
    });
    const box = el('form', {
      background: '#2a2238',
      border: '3px solid #ffd23f',
      borderRadius: '10px',
      padding: '16px 20px',
      width: 'min(380px, 88vw)',
      color: '#fff',
      textAlign: 'center',
      boxShadow: '0 6px 0 #1a1420',
    });
    const title = el('div', { color: '#ffd23f', fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' });
    const hint = el('div', { color: '#b8b0c8', fontSize: '13px', marginBottom: '8px', lineHeight: '1.45' });
    const email = field('email', '이메일', 'email');
    const password = field('password', `비밀번호 (${PW_MIN}글자 이상)`, 'current-password');
    const password2 = field('password', '비밀번호 한 번 더', 'new-password');
    const nick = field('text', '닉네임 (2~8글자, 랭킹에 보여요)', 'off');
    nick.maxLength = 12;
    nick.value = name;
    const warn = el(
      'div',
      { background: '#4a2a32', border: '2px solid #ff7a7a', borderRadius: '6px', padding: '6px 8px', fontSize: '13px', lineHeight: '1.45', margin: '6px 0', color: '#ffd0d0' },
      '⚠️ 비밀번호를 잊으면 찾을 수 없어요. 꼭 기억하거나 적어 두세요',
    );
    const error = el('div', { color: '#ff7a7a', fontSize: '14px', minHeight: '20px', margin: '4px 0' });
    const row = el('div', { display: 'flex', gap: '10px', justifyContent: 'center' });
    const ok = button('', true);
    const later = button('나중에', false);
    later.addEventListener('click', () => finish(false));
    row.append(ok, later);
    const foot = el('div', { color: '#b8b0c8', fontSize: '13px', marginTop: '10px', lineHeight: '1.5' });
    const switcher = el('a', { color: '#7ec8e3', cursor: 'pointer', textDecoration: 'underline' });
    switcher.addEventListener('click', () => {
      mode = mode === 'signup' ? 'login' : 'signup';
      render();
    });
    const fields = el('div', { textAlign: 'left' });

    function render() {
      error.textContent = '';
      fields.replaceChildren();
      if (mode === 'signup') {
        title.textContent = attach ? '📧 내 기록 지키기' : '📧 사원 가입';
        hint.textContent = attach
          ? `"${name}" 기록을 이메일 계정에 묶어요. 다른 휴대폰·브라우저에서 로그인해도 그대로 이어져요`
          : '깬 층·지갑·강화·도감·랭킹이 계정에 저장돼서 어디서 로그인해도 이어져요';
        password.autocomplete = 'new-password';
        fields.append(email, password, password2);
        if (!attach) fields.append(nick);
        fields.append(warn);
        ok.textContent = '가입';
        switcher.textContent = '이미 가입했어요 → 로그인';
      } else {
        title.textContent = '🔑 로그인';
        hint.textContent = '가입한 이메일과 비밀번호를 적어 주세요. 계정에 저장된 기록을 받아 와요';
        password.autocomplete = 'current-password';
        fields.append(email, password);
        ok.textContent = '로그인';
        switcher.textContent = '처음이에요 → 가입';
      }
      foot.replaceChildren(switcher, el('div', { fontSize: '12px', marginTop: '4px' }, '나중에 해도 게임은 할 수 있어요 (이 브라우저에만 저장)'));
      setTimeout(() => email.focus(), 50);
    }

    box.append(title, hint, fields, error, row, foot);
    overlay.append(box);

    // 입력하는 동안 게임이 키를 가로채지 않게
    const stop = (e) => e.stopPropagation();
    overlay.addEventListener('keydown', (e) => {
      stop(e);
      if (e.key === 'Escape') finish(false);
    });
    overlay.addEventListener('keyup', stop);
    overlay.addEventListener('pointerdown', stop);
    overlay.addEventListener('pointerup', stop);
    overlay.addEventListener('touchstart', stop);
    for (const f of [email, password, password2, nick]) f.addEventListener('input', () => (error.textContent = ''));

    function check() {
      const e = email.value.trim();
      if (!EMAIL_RE.test(e)) return [email, '이메일 주소를 확인해 주세요'];
      if (password.value.length < PW_MIN) return [password, `비밀번호는 ${PW_MIN}글자 이상이에요`];
      if (mode === 'login') return null;
      if (password.value !== password2.value) return [password2, '비밀번호 두 칸이 달라요'];
      if (!attach) {
        const problem = checkName(nick.value.trim());
        if (problem) return [nick, problem];
      }
      return null;
    }

    let busy = false;
    box.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const bad = check();
      if (bad) {
        error.textContent = bad[1];
        bad[0].focus();
        return;
      }
      busy = true;
      ok.disabled = true;
      error.style.color = '#b8b0c8';
      error.textContent = mode === 'signup' ? '사원증 만드는 중…' : '기록 불러오는 중…';
      const data = { email: email.value.trim(), password: password.value, name: nick.value.trim() };
      const problem = mode === 'signup' ? await signup?.(data) : await login?.(data);
      busy = false;
      ok.disabled = false;
      error.style.color = '#ff7a7a';
      if (problem) {
        error.textContent = problem;
        return;
      }
      finish(true);
    });

    function finish(done) {
      overlay.remove();
      resolve(done);
    }

    render();
    error.textContent = message;
    document.body.append(overlay);
  });
}
