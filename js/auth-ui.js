/* Real account sign-in/register screen for the online adapter. */
(function () {
  'use strict';
  const root = document.getElementById('auth-root');
  if (!root) return;
  let mode = 'login';
  let busy = false;
  let workspaceMode = 'join';
  let showPassword = false;
  const Branding = window.LabBranding;
  // 切换页签或提交失败会重绘表单，已填写的内容保存在这里，避免让用户重填。
  const values = {};
  const schoolUploadState = {};

  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function v(name) { return esc(values[name] || ''); }
  function option(name, value, label) { return '<option value="' + esc(value) + '" ' + (values[name] === value ? 'selected' : '') + '>' + esc(label || value) + '</option>'; }
  const ENTER_KEY = 'lab-workbench:auth-entered';
  let field = null;
  function entered() { try { return sessionStorage.getItem(ENTER_KEY) === '1'; } catch (_) { return false; } }
  function setEntered(on) { try { if (on) sessionStorage.setItem(ENTER_KEY, '1'); else sessionStorage.removeItem(ENTER_KEY); } catch (_) {} }
  function stageHTML() {
    return '<div class="auth-stage" id="auth-stage">' +
      '<canvas class="auth-field" aria-hidden="true"></canvas><div class="auth-vignette" aria-hidden="true"></div>' +
      '<div class="hud-corner tl hud" aria-hidden="true"><div><b>LAB</b> WORKBENCH · V1.3</div><div>OBJ 40× / NA 0.95 · EXP 120 MS</div></div>' +
      '<div class="hud-corner tr hud" aria-hidden="true"><div class="hud-dark"><div><i class="ch ch1"></i>488 FITC</div><div><i class="ch ch2"></i>405 DAPI</div><div><i class="ch ch3"></i>561 mCherry</div></div>' +
      '<div class="hud-light"><div><i class="ch ch-he1"></i>Brightfield</div><div><i class="ch ch-he2"></i>H&amp;E Stain</div><div><i class="ch ch-he3"></i>Köhler</div></div></div>' +
      '<button type="button" class="auth-theme" data-auth-theme aria-label="切换明场 / 暗场"><span data-mode="dark">暗场</span><span data-mode="light">明场</span></button>' +
      '<div class="hud-corner bl hud" aria-hidden="true">X <b data-hud-x>+0000.0</b> <span class="unit">µm</span>　Y <b data-hud-y>+0000.0</b> <span class="unit">µm</span>　Z <b>12.4</b> <span class="unit">µm</span></div>' +
      '<div class="hud-corner br hud" aria-hidden="true"><span class="scalebar"></span>25 <span class="unit">µm</span></div>' +
      '<section class="auth-hero">' +
      '<div class="auth-brand"><div class="auth-mark"></div><span class="hud">Research Group <b>Operating</b> System</span></div>' +
      '<h1 class="auth-display">课题组<br>工作台</h1>' +
      '<p class="auth-tagline">把课题组的每一天，整理成看得见的进展——<br>上报、项目、实验、文献与 AI 周报，汇聚在同一个视野里。</p>' +
      '<div class="auth-modules hud"><span>Daily Report</span><span>Projects</span><span>Bench Notes</span><span>Timers</span><span>Literature</span><span>AI Digest</span></div>' +
      '<button type="button" class="auth-enter" data-auth-enter><span>Enter</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '</section>' +
      '<section class="auth-card" id="auth-card" aria-label="登录或注册"></section>' +
      '</div>';
  }
  function cardHTML(error) {
    const register = mode === 'register';
    return '<div class="auth-card-head"><span class="hud">' + (register ? 'NEW SESSION' : 'SIGN IN') + ' · <b>SECURE</b></span><button type="button" class="auth-back" data-auth-back aria-label="返回开屏">×</button></div>' +
      '<div class="auth-title">' + (register ? '创建账号' : '欢迎回来') + '</div>' +
      '<div class="auth-sub">' + (register ? '创建新课题组，或用邀请码加入已有课题组' : '登录后进入你的课题组工作台') + '</div>' +
      '<div class="auth-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + !register + '" class="auth-tab ' + (!register ? 'active' : '') + '" data-auth-mode="login">登录</button><button type="button" role="tab" aria-selected="' + register + '" class="auth-tab ' + (register ? 'active' : '') + '" data-auth-mode="register">注册账号</button></div>' +
      (error ? '<div class="auth-error" role="alert">' + esc(error) + '</div>' : '') +
      '<form id="auth-form" class="auth-form">' +
      (register ? '<label>姓名<input name="name" required maxlength="80" autocomplete="name" placeholder="你的姓名" value="' + v('name') + '"></label>' : '') +
      (register
        ? '<label>手机号<input name="phone" type="tel" required inputmode="numeric" maxlength="11" pattern="1[3-9][0-9]{9}" autocomplete="tel" placeholder="请输入 11 位中国大陆手机号" value="' + v('phone') + '"></label>' +
          '<label>邮箱（可选）<input name="email" type="email" autocomplete="email" placeholder="可选，用于接收通知" value="' + v('email') + '"></label>' +
          '<div class="auth-hint lab-mail-hint">注册后将自动创建课题组邮箱：<code>&lt;拼音姓名&gt;<span data-lab-phone>' + esc(values.phone || '手机号') + '</span>@pfjilab.org</code>，催办与提醒会发送到这里。</div>'
        : '<label>手机号 / 邮箱<input name="email" type="text" required autocomplete="username" placeholder="11 位手机号或邮箱" value="' + v('email') + '"></label>') +
      (register ? '<label>加入方式<select id="workspace-mode" name="workspace_mode"><option value="join" ' + (workspaceMode === 'join' ? 'selected' : '') + '>加入已有课题组</option><option value="create" ' + (workspaceMode === 'create' ? 'selected' : '') + '>创建新课题组（我是 PI）</option></select></label>' : '') +
      (register && workspaceMode === 'join' ? '<label>课题组邀请码<input name="join_code" required maxlength="40" autocomplete="off" placeholder="向 PI 获取课题组邀请码" value="' + v('join_code') + '"></label>' : '') +
      (register && workspaceMode === 'create' ? '<label>课题组名称<input name="workspace_name" required maxlength="80" autocomplete="organization" placeholder="例如：智能感知与分子设计实验室" value="' + v('workspace_name') + '"></label>' : '') +
      (register && workspaceMode === 'create' ? Branding.pickerHTML('auth', values, busy) : '') +
      (register ? '<label>角色 / 学术身份<select name="academic_role">' + ['博士生', '硕士生', '博士后', '研究助理', 'PI / 导师'].map(function (role) { return option('academic_role', role); }).join('') + '</select></label>' : '') +
      '<label>密码<span class="auth-password"><input name="password" type="' + (showPassword ? 'text' : 'password') + '" required minlength="8" autocomplete="' + (register ? 'new-password' : 'current-password') + '" placeholder="至少 8 位" value="' + v('password') + '">' +
      '<button type="button" class="auth-eye" data-auth-eye aria-label="' + (showPassword ? '隐藏密码' : '显示密码') + '">' + (showPassword ? '隐藏' : '显示') + '</button></span></label>' +
      '<button class="btn btn-primary auth-submit" type="submit" ' + (busy ? 'disabled' : '') + '>' + (busy ? '处理中…' : (register ? '创建账号并进入' : '登录工作台')) + '</button>' +
      (register ? '<div class="auth-hint">创建新组会自动成为 PI；加入已有组后，成员只能进入对应邀请码的课题组。</div>' : '<div class="auth-hint">账号数据保存在课题组服务器，浏览器不会保存密码。</div>') +
      '</form>';
  }
  function enter(focus) {
    const stage = document.getElementById('auth-stage');
    if (!stage) return;
    stage.classList.add('entered'); setEntered(true);
    if (focus) setTimeout(function () { const first = root.querySelector('#auth-form input'); if (first) first.focus({ preventScroll: true }); }, 420);
  }
  function leave() {
    const stage = document.getElementById('auth-stage');
    if (!stage) return;
    stage.classList.remove('entered'); setEntered(false);
    const btn = root.querySelector('[data-auth-enter]'); if (btn) btn.focus({ preventScroll: true });
  }
  function hudPointer(x, y) {
    const hx = root.querySelector('[data-hud-x]'), hy = root.querySelector('[data-hud-y]');
    const f = function (n) { const v = (n - .5) * 2400; return (v >= 0 ? '+' : '−') + String(Math.abs(v).toFixed(1)).padStart(6, '0'); };
    if (hx) hx.textContent = f(x); if (hy) hy.textContent = f(y);
  }
  function render(error) {
    if (!window.LabStore || !window.LabStore.isOnline() || window.LabStore.isAuthenticated()) {
      if (field) { field.stop(); field = null; }
      root.innerHTML = ''; root.classList.remove('visible'); return;
    }
    root.classList.add('visible');
    // 开屏画布只创建一次；切换登录 / 注册或提示错误时只重绘右侧卡片，动画不中断。
    if (!document.getElementById('auth-stage')) {
      root.innerHTML = stageHTML();
      const canvas = root.querySelector('.auth-field');
      const dark = !window.LabTheme || window.LabTheme.isDark();
      root.querySelector('#auth-stage').classList.toggle('light', !dark);
      if (window.LabFX && canvas) field = window.LabFX.field(canvas, { host: root.querySelector('#auth-stage'), onPointer: hudPointer, light: !dark });
      if (entered() || error) root.querySelector('#auth-stage').classList.add('entered');
    }
    if (error) enter(false);
    root.querySelector('#auth-card').innerHTML = cardHTML(error);
    const register = mode === 'register';
    Branding.apply(register && workspaceMode === 'create' ? values : Branding.remembered(), false);
    Branding.mount(root, values, function (school) { Object.assign(values, school); Branding.apply(school, false); }, schoolUploadState);
  }
  root.addEventListener('keydown', function (event) {
    const stage = document.getElementById('auth-stage');
    if (!stage) return;
    if (event.key === 'Escape' && stage.classList.contains('entered')) { leave(); return; }
    if (event.key === 'Enter' && !stage.classList.contains('entered') && !(event.target && event.target.closest && event.target.closest('form'))) { event.preventDefault(); enter(true); }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' || !root.classList.contains('visible')) return;
    const stage = document.getElementById('auth-stage');
    if (stage && !stage.classList.contains('entered') && (event.target === document.body || event.target === document.documentElement)) { event.preventDefault(); enter(true); }
  });
  root.addEventListener('click', function (event) {
    if (event.target.closest('[data-auth-theme]')) { if (window.LabTheme) window.LabTheme.toggle(); return; }
    if (event.target.closest('[data-auth-enter]')) { enter(true); return; }
    if (event.target.closest('[data-auth-back]')) { leave(); return; }
    if (event.target.closest('[data-auth-eye]')) {
      showPassword = !showPassword;
      const box = root.querySelector('input[name="password"]'), eye = root.querySelector('[data-auth-eye]');
      if (box) { box.type = showPassword ? 'text' : 'password'; box.focus(); }
      if (eye) { eye.textContent = showPassword ? '隐藏' : '显示'; eye.setAttribute('aria-label', showPassword ? '隐藏密码' : '显示密码'); }
      return;
    }
    const button = event.target.closest('[data-auth-mode]');
    if (!button || button.dataset.authMode === mode) return;
    if (root.querySelector('[data-school-picker][data-busy="true"]')) return;
    mode = button.dataset.authMode; render();
  });
  root.addEventListener('input', function (event) {
    if (event.target && event.target.name) values[event.target.name] = event.target.value;
    if (event.target && event.target.name === 'phone') { const sp = root.querySelector('[data-lab-phone]'); if (sp) sp.textContent = event.target.value.replace(/\D/g, '') || '手机号'; }
  });
  root.addEventListener('change', function (event) {
    if (event.target && event.target.name) values[event.target.name] = event.target.value;
    if (event.target && event.target.id === 'workspace-mode') {
      if (root.querySelector('[data-school-picker][data-busy="true"]')) { event.target.value = workspaceMode; return; }
      workspaceMode = event.target.value === 'create' ? 'create' : 'join';
      render();
    }
  });
  root.addEventListener('submit', function (event) {
    if (!event.target || event.target.id !== 'auth-form') return;
    event.preventDefault(); if (busy) return;
    const form = new FormData(event.target); const payload = {};
    form.forEach(function (value, key) { payload[key] = value; values[key] = value; });
    if (mode === 'register' && workspaceMode === 'create') {
      try { Object.assign(payload, Branding.readPicker(root)); }
      catch (err) { const alert = root.querySelector('[data-school-error]'); if (alert) { alert.textContent = err.message; alert.hidden = false; } return; }
    }
    busy = true; render();
    const job = mode === 'login' ? window.LabStore.signIn(payload) : window.LabStore.register(payload);
    Promise.resolve(job).then(function () { window.location.reload(); }).catch(function (err) {
      busy = false;
      if (mode === 'login') values.password = '';
      render(err.message || '操作失败，请稍后重试');
    });
  });
  if (window.LabTheme) window.LabTheme.onChange(function (dark) {
    const stage = document.getElementById('auth-stage');
    if (stage) stage.classList.toggle('light', !dark);
    if (field && field.setLight) field.setLight(!dark);
  });
  window.LabAuthUI = { render: render };
})();
