/* Real account sign-in/register screen for the online adapter — Unified Warm Alabaster Edition */
(function () {
  'use strict';
  const root = document.getElementById('auth-root');
  if (!root) return;
  let mode = 'login';
  let busy = false;
  let workspaceMode = 'join';
  let showPassword = false;
  const Branding = window.LabBranding;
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
    return '<div class="auth-stage light" id="auth-stage">' +
      '<canvas class="auth-field" aria-hidden="true"></canvas><div class="auth-vignette" aria-hidden="true"></div>' +
      '<div class="hud-corner tl hud" aria-hidden="true"><div><b>PEIFENG JI LAB</b> · WORKBENCH</div><div>PKU FIRST HOSPITAL · RESEARCH STUDIO</div></div>' +
      '<div class="hud-corner tr hud" aria-hidden="true"><div><i class="ch ch-he1"></i>Project Isolation</div><div><i class="ch ch-he2"></i>Protocol Vault</div><div><i class="ch ch-he3"></i>Domain Mail</div></div>' +
      '<div class="hud-corner bl hud" aria-hidden="true">X <b data-hud-x>+0000.0</b> <span class="unit">µm</span>　Y <b data-hud-y>+0000.0</b> <span class="unit">µm</span>　ROI <b>25.0</b> <span class="unit">µm</span></div>' +
      '<div class="hud-corner br hud" aria-hidden="true"><span class="scalebar"></span>25 <span class="unit">µm</span></div>' +
      '<section class="auth-hero">' +
      '<div class="auth-brand"><div class="auth-mark"></div><span class="hud">Peifeng Ji Lab · <b>Academic</b> Studio</span></div>' +
      '<h1 class="auth-display">课题组<br>工作台</h1>' +
      '<p class="auth-tagline">把课题组的每一天，沉淀为清晰可溯的科研脉络——<br>项目隔离、实验记录、Protocol 授权、域名邮箱与 AI 日报汇聚一处。</p>' +
      '<div class="auth-modules hud"><span>Daily Digest</span><span>Private Projects</span><span>Protocols</span><span>Domain Mail</span><span>Lab Wall</span></div>' +
      '<button type="button" class="auth-enter" data-auth-enter><span>进入工作台</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '</section>' +
      '<section class="auth-card" id="auth-card" aria-label="登录或注册"></section>' +
      '</div>';
  }

  function cardHTML(error) {
    const register = mode === 'register';
    return '<div class="auth-card-head"><span class="hud">' + (register ? 'NEW ACCOUNT' : 'SIGN IN') + ' · <b>PEIFENG JI LAB</b></span><button type="button" class="auth-back" data-auth-back aria-label="返回开屏">×</button></div>' +
      '<div class="auth-title">' + (register ? '创建成员账号' : '欢迎回来') + '</div>' +
      '<div class="auth-sub">' + (register ? '使用课题组邀请码加入，系统将自动开通专属域名邮箱' : '使用手机号、个人邮箱或 @pfjilab.org 实验室邮箱登录') + '</div>' +
      '<div class="auth-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + !register + '" class="auth-tab ' + (!register ? 'active' : '') + '" data-auth-mode="login">登录</button><button type="button" role="tab" aria-selected="' + register + '" class="auth-tab ' + (register ? 'active' : '') + '" data-auth-mode="register">注册账号</button></div>' +
      (error ? '<div class="auth-error" role="alert">' + esc(error) + '</div>' : '') +
      '<form id="auth-form" class="auth-form">' +
      (register ? '<label>姓名<input name="name" required maxlength="80" autocomplete="name" placeholder="你的真实姓名" value="' + v('name') + '"></label>' : '') +
      (register
        ? '<label>手机号<input name="phone" type="tel" required inputmode="numeric" maxlength="11" pattern="1[3-9][0-9]{9}" autocomplete="tel" placeholder="请输入 11 位中国大陆手机号" value="' + v('phone') + '"></label>' +
          '<label>常用转发邮箱（可选）<input name="email" type="email" autocomplete="email" placeholder="可选，如 PKU / 163 / QQ / Gmail" value="' + v('email') + '"></label>' +
          '<div class="auth-hint lab-mail-hint">注册后将自动开通课题组专属邮箱：<code>&lt;拼音姓名&gt;<span data-lab-phone>' + esc(values.phone || '手机号') + '</span>@pfjilab.org</code>，任务催办与权限通知直达邮箱。</div>'
        : '<label>手机号 / 邮箱<input name="email" type="text" required autocomplete="username" placeholder="11 位手机号或邮箱地址" value="' + v('email') + '"></label>') +
      (register ? '<label>加入方式<select id="workspace-mode" name="workspace_mode"><option value="join" ' + (workspaceMode === 'join' ? 'selected' : '') + '>加入已有课题组</option><option value="create" ' + (workspaceMode === 'create' ? 'selected' : '') + '>创建新课题组（我是 PI）</option></select></label>' : '') +
      (register && workspaceMode === 'join' ? '<label>课题组邀请码<input name="join_code" required maxlength="40" autocomplete="off" placeholder="向 PI 获取课题组邀请码" value="' + v('join_code') + '"></label>' : '') +
      (register && workspaceMode === 'create' ? '<label>课题组名称<input name="workspace_name" required maxlength="80" autocomplete="organization" placeholder="例如：Peifeng Ji Lab" value="' + v('workspace_name') + '"></label>' : '') +
      (register && workspaceMode === 'create' ? Branding.pickerHTML('auth', values, busy) : '') +
      (register ? '<label>角色 / 学术身份<select name="academic_role">' + ['博士生', '硕士生', '博士后', '研究助理', 'PI / 导师'].map(function (role) { return option('academic_role', role); }).join('') + '</select></label>' : '') +
      '<label>密码<span class="auth-password"><input name="password" type="' + (showPassword ? 'text' : 'password') + '" required minlength="8" autocomplete="' + (register ? 'new-password' : 'current-password') + '" placeholder="至少 8 位密码" value="' + v('password') + '">' +
      '<button type="button" class="auth-eye" data-auth-eye aria-label="' + (showPassword ? '隐藏密码' : '显示密码') + '">' + (showPassword ? '隐藏' : '显示') + '</button></span></label>' +
      '<button class="btn btn-primary auth-submit" type="submit" ' + (busy ? 'disabled' : '') + '>' + (busy ? '处理中…' : (register ? '创建账号并进入工作台' : '登录工作台')) + '</button>' +
      (register ? '<div class="auth-hint">每位成员拥有独立私密的项目与日报空间（仅本人与 PI 可见）。</div>' : '<div class="auth-hint">账号数据加密保存在课题组服务器，个人项目与日报严格私密隔离。</div>') +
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
    if (!document.getElementById('auth-stage')) {
      root.innerHTML = stageHTML();
      const canvas = root.querySelector('.auth-field');
      if (window.LabFX && canvas) field = window.LabFX.field(canvas, { host: root.querySelector('#auth-stage'), onPointer: hudPointer, light: true });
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
  window.LabAuthUI = { render: render };
})();
