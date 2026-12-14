(() => {
  if (window.MaoAuth) return;

  // 在桌面端控制台内嵌 iframe 打开创作台时保持极简，不显示官网账号入口
  const isDesktopEmbedded = (() => {
    try { return window.self !== window.top && location.pathname.includes('creator.html'); } catch { return false; }
  })();

  const SESSION_KEY = 'maotao.auth.session.v1';
  const ACCOUNTS_KEY = 'maotao.auth.accounts.v1';
  const EMAIL_RE = /^(?:1[3-9]\d{9}|[^\s@]+@[^\s@]+\.[^\s@]{2,})$/;
  const OTP_RE = /^\d{6}$/;
  const AVATARS = ['#C9732A', '#3B6E8C', '#557A5C', '#8C5E8A', '#262420', '#C45B6B'];

  const readJson = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
  };
  const writeJson = (k, v) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch { return false; }
  };

  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}:maotao-v1`);
    if (crypto?.subtle?.digest) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (const byte of data) { h ^= byte; h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function randomDigits(len = 6) {
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    return Array.from(arr, n => String(n % 10)).join('');
  }

  function randomId(prefix = 'mt') {
    const arr = new Uint32Array(3);
    crypto.getRandomValues(arr);
    return `${prefix}_${Array.from(arr, n => n.toString(36)).join('')}`;
  }

  let otpState = null; // { email, code, expiresAt, attempts, mode }
  let cooldownTimer = 0;
  let cooldownLeft = 0;
  let pendingCallback = null;
  let toastTimer = 0;
  const listeners = new Set();
  const mountedButtons = new Set();
  let authDialog = null;
  let acctDialog = null;
  let toastEl = null;

  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'mt-auth-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
  }

  function getSession() {
    const s = readJson(SESSION_KEY, null);
    if (!s || typeof s.email !== 'string' || !s.token) return null;
    if (s.expiresAt && Date.now() > s.expiresAt) {
      writeJson(SESSION_KEY, null);
      return null;
    }
    return s;
  }

  function getUser() {
    const s = getSession();
    if (!s) return null;
    return {
      id: s.id,
      email: s.email,
      nickname: s.nickname || s.email.split('@')[0],
      avatarColor: s.avatarColor || AVATARS[0],
      deviceId: s.deviceId,
      loggedInAt: s.loggedInAt
    };
  }

  function saveSession(account) {
    const session = {
      id: account.id,
      email: account.email,
      nickname: account.nickname,
      avatarColor: account.avatarColor || AVATARS[0],
      token: randomId('tok'),
      deviceId: readJson('maotao.device.id', null) || (() => {
        const id = randomId('web');
        writeJson('maotao.device.id', id);
        return id;
      })(),
      loggedInAt: Date.now(),
      expiresAt: Date.now() + 30 * 24 * 3600 * 1000
    };
    writeJson(SESSION_KEY, session);
    notifyChange();
    return session;
  }

  function notifyChange() {
    const user = getUser();
    for (const btn of mountedButtons) renderButton(btn, user);
    for (const fn of listeners) {
      try { fn(user); } catch {}
    }
  }

  function renderButton(btn, user = getUser()) {
    if (!btn) return;
    if (!user) {
      btn.classList.remove('is-signed-in');
      btn.setAttribute('aria-label', '登录毛桃账号');
      btn.innerHTML = '<span>登录</span>';
      return;
    }
    btn.classList.add('is-signed-in');
    btn.setAttribute('aria-label', `毛桃账号：${user.nickname}`);
    const initial = (user.nickname || '猫').slice(0, 1).toUpperCase();
    btn.innerHTML = '';
    const av = document.createElement('span');
    av.className = 'mt-auth-avatar';
    av.style.background = user.avatarColor;
    av.textContent = initial;
    const nm = document.createElement('span');
    nm.className = 'mt-auth-name';
    nm.textContent = user.nickname;
    btn.append(av, nm);
  }

  function ensureAuthDialog() {
    if (authDialog) return authDialog;
    const dlg = document.createElement('dialog');
    dlg.className = 'mt-auth-dialog';
    dlg.id = 'maotao-auth-dialog';
    dlg.innerHTML = `
      <div class="mt-auth-sheet">
        <button type="button" class="mt-auth-close" data-close aria-label="关闭"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/></svg></button>
        <div class="mt-auth-head">
          <span class="mt-auth-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 32 32"><path fill="#FFFDF9" d="M3 21 5 5Q6 2 13 9Q16 8 19 9Q27 2 27 6L29 20C29 32 3 32 3 21Z"/><g fill="#FFCD84"><ellipse cx="11" cy="18" rx="2" ry="3"/><ellipse cx="21" cy="18" rx="2" ry="3"/></g></svg>
          </span>
          <div>
            <h2 id="mt-auth-title">登录毛桃账号</h2>
            <p id="mt-auth-sub">同步收藏作品、创作草稿与广场投稿身份</p>
          </div>
        </div>
        <p class="mt-auth-reason" id="mt-auth-reason" hidden></p>
        <div class="mt-auth-tabs" role="tablist" aria-label="登录方式">
          <button type="button" role="tab" id="mt-tab-pwd" aria-selected="true" data-tab="password">密码登录</button>
          <button type="button" role="tab" id="mt-tab-otp" aria-selected="false" data-tab="otp">验证码登录</button>
        </div>

        <div class="mt-otp-banner" id="mt-otp-banner" hidden>
          <div>本地模拟邮件验证码：<strong id="mt-otp-code-preview"></strong><br><small>5 分钟内有效 · 接入后端 API 后自动切换真实邮件</small></div>
          <button type="button" class="mt-otp-fill" id="mt-otp-fill">填入</button>
        </div>

        <form class="mt-auth-form" id="mt-form-pwd" novalidate>
          <label class="mt-field">
            <input type="text" id="mt-pwd-email" placeholder="手机号或邮箱" autocomplete="username" required>
          </label>
          <label class="mt-field">
            <input type="password" id="mt-pwd-pass" class="has-right-btn" placeholder="密码" autocomplete="current-password" required>
            <button type="button" class="mt-eye-btn" id="mt-pwd-eye" aria-label="显示密码" title="显示密码">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </label>
          <button type="submit" class="mt-auth-submit" id="mt-pwd-submit">登录</button>
          <p class="mt-auth-error" id="mt-pwd-error" role="alert"></p>
          <div class="mt-auth-links">
            <button type="button" class="mt-link-btn" id="mt-forgot-btn">忘记密码</button>
            <button type="button" class="mt-link-btn" id="mt-to-otp-btn">新用户用验证码注册</button>
          </div>
        </form>

        <form class="mt-auth-form" id="mt-form-otp" novalidate hidden>
          <label class="mt-field">
            <input type="text" id="mt-otp-email" placeholder="手机号或邮箱" autocomplete="username" required>
          </label>
          <div class="mt-otp-row">
            <label class="mt-field">
              <input type="text" id="mt-otp-code" class="mt-otp-input" inputmode="numeric" maxlength="6" placeholder="6 位验证码" autocomplete="one-time-code" required>
            </label>
            <button type="button" class="mt-otp-send" id="mt-otp-send">获取验证码</button>
          </div>
          <label class="mt-field" id="mt-reset-pass-wrap" hidden>
            <input type="password" id="mt-reset-pass" placeholder="设置新密码（至少 6 位）" autocomplete="new-password">
          </label>
          <button type="submit" class="mt-auth-submit" id="mt-otp-submit">验证并登录</button>
          <p class="mt-auth-error" id="mt-otp-error" role="alert"></p>
        </form>

        <p class="mt-auth-foot" id="mt-auth-foot">未注册邮箱验证后自动创建 · 不登录亦可离线使用全部本地创作与下载功能</p>
      </div>
    `;
    document.body.appendChild(dlg);

    const $ = s => dlg.querySelector(s);
    let currentTab = 'password';
    let resetMode = false;

    const clearErrors = () => {
      $('#mt-pwd-error').textContent = '';
      $('#mt-otp-error').textContent = '';
    };

    const switchTab = (tab, isReset = false) => {
      currentTab = tab;
      resetMode = Boolean(isReset);
      clearErrors();
      $('#mt-tab-pwd').setAttribute('aria-selected', String(tab === 'password'));
      $('#mt-tab-otp').setAttribute('aria-selected', String(tab === 'otp'));
      $('#mt-form-pwd').hidden = tab !== 'password';
      $('#mt-form-otp').hidden = tab !== 'otp';
      $('#mt-reset-pass-wrap').hidden = !resetMode;
      $('#mt-otp-submit').textContent = resetMode ? '验证并重设密码' : '验证并登录';
      if (resetMode) {
        $('#mt-auth-reason').hidden = false;
        $('#mt-auth-reason').textContent = '验证邮箱后即可重设登录密码';
      }
      if (tab === 'otp' && $('#mt-pwd-email').value && !$('#mt-otp-email').value) {
        $('#mt-otp-email').value = $('#mt-pwd-email').value;
      }
    };

    dlg.switchTab = switchTab;
    dlg.setReason = text => {
      const el = $('#mt-auth-reason');
      el.textContent = text || '';
      el.hidden = !text;
    };

    $('#mt-tab-pwd').onclick = () => switchTab('password', false);
    $('#mt-tab-otp').onclick = () => switchTab('otp', false);
    $('#mt-to-otp-btn').onclick = () => switchTab('otp', false);
    $('#mt-forgot-btn').onclick = () => switchTab('otp', true);

    $('#mt-pwd-eye').onclick = () => {
      const input = $('#mt-pwd-pass');
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      $('#mt-pwd-eye').setAttribute('aria-label', showing ? '显示密码' : '隐藏密码');
    };

    $('#mt-otp-fill').onclick = () => {
      if (otpState?.code) {
        $('#mt-otp-code').value = otpState.code;
        $('#mt-otp-code').focus();
      }
    };

    const updateSendBtn = () => {
      const btn = $('#mt-otp-send');
      if (cooldownLeft > 0) {
        btn.disabled = true;
        btn.textContent = `${cooldownLeft}s 后重发`;
      } else {
        btn.disabled = false;
        btn.textContent = '获取验证码';
      }
    };

    $('#mt-otp-send').onclick = async () => {
      clearErrors();
      const email = $('#mt-otp-email').value.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        $('#mt-otp-error').textContent = '请输入有效的邮箱地址';
        $('#mt-otp-email').focus();
        return;
      }
      if (window.MAOTAO_AUTH_API) {
        try {
          const res = await fetch(`${window.MAOTAO_AUTH_API}/otp/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, purpose: resetMode ? 'reset' : 'login' })
          });
          if (!res.ok) throw new Error('发送失败');
          showToast('6 位验证码已发送至邮箱，请注意查收');
        } catch {
          $('#mt-otp-error').textContent = '验证码发送失败，请稍后重试';
          return;
        }
      } else {
        const code = randomDigits(6);
        otpState = { email, code, expiresAt: Date.now() + 5 * 60 * 1000, attempts: 0, mode: resetMode ? 'reset' : 'login' };
        $('#mt-otp-code-preview').textContent = code;
        $('#mt-otp-banner').hidden = false;
        showToast(`验证码已生成：${code}（5 分钟内有效）`);
      }
      cooldownLeft = 60;
      updateSendBtn();
      clearInterval(cooldownTimer);
      cooldownTimer = setInterval(() => {
        cooldownLeft = Math.max(0, cooldownLeft - 1);
        updateSendBtn();
        if (cooldownLeft === 0) clearInterval(cooldownTimer);
      }, 1000);
    };

    $('#mt-form-pwd').onsubmit = async e => {
      e.preventDefault();
      clearErrors();
      const email = $('#mt-pwd-email').value.trim().toLowerCase();
      const password = $('#mt-pwd-pass').value;
      if (!EMAIL_RE.test(email)) {
        $('#mt-pwd-error').textContent = '请输入有效的邮箱地址';
        return;
      }
      if (!password || password.length < 6) {
        $('#mt-pwd-error').textContent = '请输入至少 6 位密码';
        return;
      }
      const accounts = readJson(ACCOUNTS_KEY, {});
      const acct = accounts[email];
      if (!acct) {
        $('#mt-pwd-error').textContent = '该邮箱尚未注册，请切换到「验证码登录」快速创建账号';
        return;
      }
      if (!acct.passwordHash) {
        $('#mt-pwd-error').textContent = '该账号尚未设置密码，请点击「忘记密码」或使用验证码登录';
        return;
      }
      const hashed = await hashPassword(password, acct.salt);
      if (hashed !== acct.passwordHash) {
        $('#mt-pwd-error').textContent = '邮箱或密码错误，请重新输入';
        return;
      }
      saveSession(acct);
      dlg.close();
      showToast(`欢迎回来，${acct.nickname}`);
      const cb = pendingCallback;
      pendingCallback = null;
      cb?.(getUser());
    };

    $('#mt-form-otp').onsubmit = async e => {
      e.preventDefault();
      clearErrors();
      const email = $('#mt-otp-email').value.trim().toLowerCase();
      const code = $('#mt-otp-code').value.trim();
      if (!EMAIL_RE.test(email)) {
        $('#mt-otp-error').textContent = '请输入有效的邮箱地址';
        return;
      }
      if (!OTP_RE.test(code)) {
        $('#mt-otp-error').textContent = '请输入 6 位数字验证码';
        return;
      }
      if (!otpState || otpState.email !== email) {
        $('#mt-otp-error').textContent = '请先点击「获取验证码」';
        return;
      }
      if (Date.now() > otpState.expiresAt) {
        otpState = null;
        $('#mt-otp-error').textContent = '验证码已过期，请重新获取';
        return;
      }
      if (otpState.code !== code) {
        otpState.attempts += 1;
        const left = Math.max(0, 5 - otpState.attempts);
        if (left === 0) {
          otpState = null;
          $('#mt-otp-banner').hidden = true;
          $('#mt-otp-error').textContent = '错误次数过多，验证码已失效，请重新获取';
        } else {
          $('#mt-otp-error').textContent = `验证码不正确，还可重试 ${left} 次`;
        }
        return;
      }
      const newPass = $('#mt-reset-pass').value;
      if (resetMode && (!newPass || newPass.length < 6)) {
        $('#mt-otp-error').textContent = '请设置至少 6 位新密码';
        return;
      }

      const accounts = readJson(ACCOUNTS_KEY, {});
      let acct = accounts[email];
      const isNew = !acct;
      if (!acct) {
        acct = {
          id: randomId('u'),
          email,
          nickname: email.split('@')[0].slice(0, 16),
          avatarColor: AVATARS[Object.keys(accounts).length % AVATARS.length],
          salt: randomId('s'),
          passwordHash: '',
          createdAt: Date.now()
        };
      }
      if (resetMode && newPass) {
        acct.salt = acct.salt || randomId('s');
        acct.passwordHash = await hashPassword(newPass, acct.salt);
      }
      accounts[email] = acct;
      writeJson(ACCOUNTS_KEY, accounts);
      otpState = null;
      $('#mt-otp-banner').hidden = true;
      $('#mt-otp-code').value = '';
      $('#mt-reset-pass').value = '';
      saveSession(acct);
      dlg.close();
      showToast(resetMode ? '密码已重设并自动登录' : isNew ? `账号已创建，欢迎 ${acct.nickname}` : `登录成功，欢迎回来 ${acct.nickname}`);
      const cb = pendingCallback;
      pendingCallback = null;
      cb?.(getUser());
    };

    $('[data-close]').onclick = () => { pendingCallback = null; dlg.close(); };
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { pendingCallback = null; dlg.close(); }
    });

    authDialog = dlg;
    return dlg;
  }

  function ensureAccountDialog() {
    if (acctDialog) return acctDialog;
    const dlg = document.createElement('dialog');
    dlg.className = 'mt-auth-dialog';
    dlg.id = 'maotao-account-dialog';
    dlg.innerHTML = `
      <div class="mt-auth-sheet">
        <button type="button" class="mt-auth-close" data-close aria-label="关闭"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/></svg></button>
        <div class="mt-acct-profile">
          <div class="mt-acct-avatar-lg" id="mt-acct-avatar"></div>
          <div class="mt-acct-meta">
            <strong id="mt-acct-name"></strong>
            <small id="mt-acct-email"></small>
          </div>
        </div>
        <div class="mt-acct-stats">
          <div class="mt-acct-stat"><span>本机收藏作品</span><b id="mt-acct-favs">0</b></div>
          <div class="mt-acct-stat"><span>本地作品库</span><b id="mt-acct-works">0</b></div>
        </div>
        <form class="mt-auth-form" id="mt-acct-form" novalidate>
          <label class="mt-field">
            <input type="text" id="mt-acct-nick-input" maxlength="16" placeholder="修改昵称">
          </label>
          <div class="mt-acct-swatches" id="mt-acct-swatches" role="group" aria-label="选择头像底色"></div>
          <p class="mt-auth-error" id="mt-acct-error" role="alert"></p>
          <div class="mt-acct-actions">
            <button type="submit" class="mt-btn-secondary">保存资料</button>
            <button type="button" class="mt-btn-danger" id="mt-acct-logout">退出登录</button>
          </div>
        </form>
        <p class="mt-auth-foot" id="mt-acct-device"></p>
      </div>
    `;
    document.body.appendChild(dlg);
    const $ = s => dlg.querySelector(s);

    const swatchBox = $('#mt-acct-swatches');
    let selectedColor = AVATARS[0];
    AVATARS.forEach(color => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.background = color;
      b.setAttribute('aria-label', `头像颜色 ${color}`);
      b.onclick = () => {
        selectedColor = color;
        for (const el of swatchBox.children) el.setAttribute('aria-pressed', String(el === b));
        $('#mt-acct-avatar').style.background = color;
      };
      swatchBox.appendChild(b);
    });

    dlg.refresh = () => {
      const u = getUser();
      if (!u) return;
      selectedColor = u.avatarColor || AVATARS[0];
      $('#mt-acct-avatar').style.background = selectedColor;
      $('#mt-acct-avatar').textContent = u.nickname.slice(0, 1).toUpperCase();
      $('#mt-acct-name').textContent = u.nickname;
      $('#mt-acct-email').textContent = u.email;
      $('#mt-acct-nick-input').value = u.nickname;
      $('#mt-acct-error').textContent = '';
      for (const el of swatchBox.children) {
        el.setAttribute('aria-pressed', String(el.style.background === $('#mt-acct-avatar').style.background));
      }
      const petFavs = readJson('maotao.plaza.pet', []);
      const kbFavs = readJson('maotao.plaza.keyboard', []);
      const lib = readJson('maotao.library.v1', []);
      $('#mt-acct-favs').textContent = String((Array.isArray(petFavs) ? petFavs.length : 0) + (Array.isArray(kbFavs) ? kbFavs.length : 0));
      $('#mt-acct-works').textContent = String(Array.isArray(lib) ? lib.length : 0);
      $('#mt-acct-device').textContent = `当前网页会话：${u.deviceId} · 数据安全保存在本地浏览器`;
    };

    $('#mt-acct-form').onsubmit = e => {
      e.preventDefault();
      const nick = $('#mt-acct-nick-input').value.trim();
      if (!nick) {
        $('#mt-acct-error').textContent = '昵称不能为空';
        return;
      }
      const s = getSession();
      if (!s) return;
      s.nickname = nick;
      s.avatarColor = selectedColor;
      writeJson(SESSION_KEY, s);
      const accounts = readJson(ACCOUNTS_KEY, {});
      if (accounts[s.email]) {
        accounts[s.email].nickname = nick;
        accounts[s.email].avatarColor = selectedColor;
        writeJson(ACCOUNTS_KEY, accounts);
      }
      notifyChange();
      dlg.close();
      showToast('账号资料已更新');
    };

    $('#mt-acct-logout').onclick = () => {
      logout();
      dlg.close();
      showToast('已退出登录');
    };

    $('[data-close]').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    acctDialog = dlg;
    return dlg;
  }

  function openModal({ tab = 'password', reason = '', onSuccess = null } = {}) {
    const dlg = ensureAuthDialog();
    pendingCallback = typeof onSuccess === 'function' ? onSuccess : null;
    dlg.setReason(reason);
    dlg.switchTab(tab, false);
    if (!dlg.open) dlg.showModal();
  }

  function openAccount() {
    if (!getUser()) { openModal(); return; }
    const dlg = ensureAccountDialog();
    dlg.refresh();
    if (!dlg.open) dlg.showModal();
  }

  function requireAuth(reason, onAuthed) {
    const user = getUser();
    if (user) {
      onAuthed?.(user);
      return true;
    }
    if (reason) showToast(reason);
    openModal({ tab: 'password', reason, onSuccess: onAuthed });
    return false;
  }

  function logout() {
    writeJson(SESSION_KEY, null);
    notifyChange();
  }

  function mount(container) {
    if (!container || isDesktopEmbedded) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mt-auth-btn';
    btn.id = 'maotao-auth-trigger';
    btn.onclick = () => (getUser() ? openAccount() : openModal());
    renderButton(btn);
    container.appendChild(btn);
    mountedButtons.add(btn);
    return btn;
  }

  window.addEventListener('storage', e => {
    if (e.key === SESSION_KEY) notifyChange();
  });

  window.MaoAuth = Object.freeze({
    getUser,
    openModal,
    openAccount,
    requireAuth,
    logout,
    mount,
    onChange(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    }
  });

  const autoMount = () => {
    document.querySelectorAll('[data-auth-slot]').forEach(slot => mount(slot));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();
})();
