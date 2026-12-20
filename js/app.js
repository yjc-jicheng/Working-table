/* 课题组工作台主界面 */
(function () {
  'use strict';
  const S = window.LabStore;
  const Charts = window.LabCharts;
  const Theme = window.LabTheme;
  const Branding = window.LabBranding;
  const ACCENT_PALETTES = [
    { id: 'terracotta', title: '北大砖红 · 画廊纸白', desc: '温润宣纸底色与燕园赭红书签，经典学术编辑室质感', color: '#9E3324', bg: '#F6F4EF', side: '#EFECE5' },
    { id: 'sage', title: '鼠尾草绿 · 静谧书房', desc: '植物标本馆般的宁静青绿与亚麻暖纸，久看不累', color: '#2A7B5F', bg: '#F3F6F3', side: '#EAEFE9' },
    { id: 'indigo', title: '牛津靛蓝 · 科研蓝纸', desc: '理性克制的学院深靛与微冷白纸，适合数据与文献精读', color: '#2B507E', bg: '#F4F5F8', side: '#EAECEF' },
    { id: 'amber', title: '暖琥珀 · 奶咖暖纸', desc: '午后书斋般的琥珀金棕与柔光米纸，松弛温暖', color: '#A8641C', bg: '#F7F4EE', side: '#F0EAE0' },
    { id: 'graphite', title: '瑞士炭墨 · 极简素灰', desc: '低饱和度瑞士现代主义铅灰与纯净白卡，纯粹专注', color: '#262522', bg: '#F5F5F3', side: '#ECECE8' }
  ];
  function applyAccentTheme(prefs) {
    const p = prefs || (S && S.preferences && S.preferences()) || {};
    if (Theme && Theme.setSkin) Theme.setSkin('classic', null);
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-skin', 'classic');
    const accent = ACCENT_PALETTES.some(function (x) { return x.id === p.accent; }) ? p.accent : 'terracotta';
    document.documentElement.dataset.accent = accent;
    const found = ACCENT_PALETTES.find(function (x) { return x.id === accent; }) || ACCENT_PALETTES[0];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', found.bg);
  }
  function workspacePage(workspace) {
    if (!S.isOnline() || !workspace) return '';
    const page = Branding.pageFor(workspace);
    return page && /^\/index\.html\?school=v3-[a-f0-9]{64}$/.test(page) ? page : '';
  }
  function goToWorkspacePage(workspace) {
    const page = workspacePage(workspace);
    if (!page) return false;
    const target = new URL(page, window.location.href);
    target.hash = window.location.hash;
    if (target.pathname + target.search === window.location.pathname + window.location.search) return false;
    window.location.replace(target.pathname + target.search + target.hash);
    return true;
  }
  function boot() {
    if (S.isOnline() && !S.isAuthenticated()) {
      document.body.classList.add('auth-mode');
      if (window.LabAuthUI) window.LabAuthUI.render();
      return;
    }
    // A school-specific URL gives Safari a new page-icon cache key after branding changes.
    if (goToWorkspacePage(S.workspace())) return;
    const personal = S.preferences();
    applyAccentTheme(personal);
    document.documentElement.toggleAttribute('data-reduced-motion', Boolean(personal.reducedMotion));

  /* ---------- 认证适配器 ---------- */
  const AuthAdapter = {
    current: function () { return S.currentUser(); },
    members: function () { return S.members(); },
    switchTo: function (id) { S.switchUser(id); },
    signOut: function () { return S.signOut(); },
  };

  /* ---------- 图标 ---------- */
  const ICONS = {
    library: '<path d="M4 4h4v16H4zM8 6h4v14H8zM14 5l4-1 4 15-4 1zM4 8h4M4 16h4"/>',
    dots: '<path d="M5 12h.1m6.9 0h.1m6.9 0h.1" stroke-width="3.8"/>',
    home: '<path d="M3 10.6 12 3l9 7.6V21H14v-7h-4v7H3z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
    book: '<path d="M12 6c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1z"/><path d="M12 6v14"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    pie: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M18 14c2 1 3 2.8 3 6"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9.1A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.9L14 9V3"/><path d="M8 15h8"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 1.8L21.5 19.5l-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    left: '<path d="m14 6-6 6 6 6"/>',
    right: '<path d="m10 6 6 6-6 6"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    file: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 2.2M9.5 2.5h5M19 6l1.5-1.5"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h1M10 10h1M13.5 10h1M17 10h.5M7 14h10"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-1.8"/>',
    shield: '<path d="M12 3 4.5 6.2v5.4c0 4.9 3.2 8.7 7.5 10.1 4.3-1.4 7.5-5.2 7.5-10.1V6.2z"/><path d="m9 12 2 2 4-4"/>',
    chat: '<path d="M20.5 11.8c0 4-3.8 7.2-8.5 7.2-1.4 0-2.7-.3-3.8-.8L3.5 19.5l1.3-3.5c-.9-1.2-1.3-2.6-1.3-4.2 0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2z"/><path d="M8.5 11.8h.01M12 11.8h.01M15.5 11.8h.01"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.6.5 1.1 1.3 1.3 2.4h5c.2-1.1.7-1.9 1.3-2.4A6 6 0 0 0 12 3z"/>',
    slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20l4-4 4 4M12 16v4M7 9h10M7 12h6"/>',
    policy: '<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 7h7M8 11h7M8 15h4"/>',
    thumb: '<path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4.2-6.3A1.8 1.8 0 0 1 14.5 6l-.7 4h5a2 2 0 0 1 2 2.3l-1.1 6A2 2 0 0 1 17.7 20H7"/>',
    pin: '<path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3z"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/>'
  };
  function icon(n, size) {
    return '<svg class="ni-icon" width="' + (size || 17) + '" height="' + (size || 17) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.home) + '</svg>';
  }
  function iconBtn(ic, label, attrs, extraClass) {
    return '<button type="button" class="icon-btn sm ' + (extraClass || '') + '" title="' + label + '" aria-label="' + label + '" ' + attrs + '>' + icon(ic, 15) + '</button>';
  }

  /* ---------- 通用工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function iso(d) {
    const x = new Date(d);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function today() { return iso(new Date()); }
  function shift(n) { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmt(s) { if (!s) return '—'; const p = String(s).slice(0, 10).split('-'); return p.length < 3 ? s : (+p[1]) + '月' + (+p[2]) + '日'; }
  function diffDays(s) { if (!s) return 999; return Math.round((new Date(String(s).slice(0, 10) + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000); }
  function dueLabel(s) {
    if (!s) return '未设截止';
    const d = diffDays(s);
    if (d === 0) return '今天到期';
    if (d === 1) return '明天到期';
    return d > 0 ? d + ' 天后到期' : '已逾期 ' + (-d) + ' 天';
  }
  function isOverdue(t) { return t.status !== 'done' && Boolean(t.due_date) && diffDays(t.due_date) < 0; }
  function member(id) { return S.member(id) || { name: '未指派', color: '#9AA0AC' }; }
  function project(id) { return S.find('projects', id); }
  function projectTitle(id) { const p = project(id); return p ? p.title : '未关联项目'; }
  function avatar(m, size) {
    const sz = size || 26;
    return '<span class="avatar" style="width:' + sz + 'px;height:' + sz + 'px;flex:0 0 ' + sz + 'px;font-size:' + Math.max(10, Math.round(sz * 0.42)) + 'px;background:' + esc(m.color || '#9AA0AC') + '">' + esc(String(m.name || '?').slice(0, 1)) + '</span>';
  }
  function val(id) { const e = document.getElementById(id); return e ? e.value : ''; }
  function statusText(s) { return { todo: '待开始', doing: '进行中', done: '已完成', delayed: '已延期' }[s] || s; }
  function statusBadge(s) {
    const map = { todo: 'b-gray', doing: 'b-blue', done: 'b-green', delayed: 'b-red' };
    return '<span class="badge ' + (map[s] || 'b-gray') + '">' + statusText(s) + '</span>';
  }
  function priorityBadge(p) {
    const map = { '高': 'b-red', '中': 'b-amber', '低': 'b-gray' };
    return '<span class="badge ' + (map[p] || 'b-gray') + '">' + esc(p || '中') + '优先</span>';
  }
  const PRIORITY_RANK = { '高': 0, '中': 1, '低': 2 };
  function taskOrder(a, b) {
    const pa = PRIORITY_RANK[a.priority] == null ? 1 : PRIORITY_RANK[a.priority], pb = PRIORITY_RANK[b.priority] == null ? 1 : PRIORITY_RANK[b.priority];
    return pa - pb || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999'));
  }
  const EVENT_TONE = { '组会': 'purple', '实验': 'blue', '写作': 'amber', '文献': 'cyan', '答辩': 'red' };
  function eventTone(type) { return EVENT_TONE[type] || 'gray'; }
  /* 只放行 http(s) 链接；裸 DOI 自动补全，其余一律不渲染为链接 */
  function safeUrl(u) {
    const s = String(u || '').trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (/^10\.\d{4,9}\/\S+$/.test(s)) return 'https://doi.org/' + s;
    return '';
  }
  function isPIUser() {
    const me = AuthAdapter.current();
    return Boolean(S.can('manage') || (me && me.role === 'pi'));
  }
  function canManageLab() {
    if (!S.isOnline()) return true;
    const me = AuthAdapter.current();
    const st = S.getState && S.getState();
    return Boolean(isPIUser() || (st && st.permissions && st.permissions.canManageLab) || (me && (me.role === 'pi' || me.role === 'admin')));
  }
  function normPaperState(s) {
    return { unread: '待读', reading: '略读', done: '精读' }[s] || (['待读', '略读', '精读'].indexOf(s) >= 0 ? s : '待读');
  }
  function scopePillHtml() {
    if (!S.isOnline()) return '<span class="scope-pill scope-private">' + icon('shield', 13) + '本地演示空间</span>';
    return isPIUser()
      ? '<span class="scope-pill scope-pi">' + icon('shield', 13) + '课题组长视角 · 全部成员项目</span>'
      : '<span class="scope-pill scope-private">' + icon('lock', 13) + '私密工作区 · 仅本人与 PI 可见</span>';
  }
  function projectBelongsTo(p, memberId) {
    if (!memberId) return true;
    return p.lead_id === memberId || p.owner_id === memberId || p.created_by === memberId || arr(p.member_ids).indexOf(memberId) >= 0;
  }
  /* 与服务端 canWriteRow 保持一致，用来隐藏当前成员无权使用的操作 */
  function canEdit(collection, row) {
    if (!S.isOnline() || isPIUser()) return true;
    const me = S.currentUser();
    if (!me || !row) return false;
    if (collection === 'logs') return row.author_id === me.id || row.created_by === me.id;
    if (collection === 'tasks') return row.assignee_id === me.id || row.created_by === me.id || row.owner_id === me.id;
    if (collection === 'projects') return projectBelongsTo(row, me.id);
    if (collection === 'protocols') return Boolean(row.can_manage) || row.created_by === me.id || row.owner_id === me.id;
    return row.created_by === me.id;
  }
  function toast(msg, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast-' + type : '');
    el.innerHTML = (type === 'error' ? icon('alert', 15) : type === 'success' ? icon('ok', 15) : '') + '<span></span>';
    el.lastChild.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 220); }, type === 'error' ? 4200 : 2600);
  }
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      const root = document.getElementById('confirm-root');
      root.innerHTML = '<div class="modal-mask" data-confirm="cancel"><div class="modal modal-sm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">' +
        '<div class="modal-body confirm-body"><span class="confirm-icon ' + (opts.danger ? 'danger' : '') + '">' + icon(opts.danger ? 'alert' : 'ok', 20) + '</span>' +
        '<div><h3 id="confirm-title">' + esc(opts.title) + '</h3>' + (opts.body ? '<p>' + esc(opts.body) + '</p>' : '') + '</div></div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-confirm="cancel">取消</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger-solid' : 'btn-primary') + '" data-confirm="ok">' + esc(opts.okText || '确定') + '</button></div></div></div>';
      function done(result) { root.innerHTML = ''; root.onclick = null; document.removeEventListener('keydown', onKey, true); resolve(result); }
      function onKey(e) {
        if (e.key === 'Escape') { e.stopPropagation(); done(false); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true); }
      }
      root.onclick = function (e) {
        const el = e.target.closest('[data-confirm]');
        if (!el || (el.classList.contains('modal-mask') && e.target !== el)) return;
        done(el.dataset.confirm === 'ok');
      };
      document.addEventListener('keydown', onKey, true);
      root.querySelector('[data-confirm="ok"]').focus();
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // 局域网 http 部署不是安全上下文，退回到 execCommand
    return new Promise(function (resolve, reject) {
      const box = document.createElement('textarea');
      box.value = text; box.setAttribute('readonly', ''); box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(box); box.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      box.remove();
      if (ok) resolve(); else reject(new Error('浏览器不支持自动复制，请手动选择文本'));
    });
  }
  function downloadText(filename, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' })), link = document.createElement('a');
    link.href = url; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- 数据派生 ---------- */
  function lastNDays(n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push(shift(-i));
    return out;
  }
  function logsByDay(n) {
    const days = lastNDays(n), logs = S.list('logs');
    return days.map(function (d) { return logs.filter(function (l) { return l.date === d; }); });
  }
  function startOfWeek(offset) {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const wd = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - wd + offset * 7);
    return d;
  }
  function weekLabel(offset) { const d = startOfWeek(offset); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    return Math.ceil(((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
  }
  function weekPeriodLabel() {
    const start = startOfWeek(0);
    return start.getFullYear() + ' 年第 ' + isoWeek(start) + ' 周（' + fmt(iso(start)) + ' — ' + fmt(iso(addDays(start, 6))) + '）';
  }
  function recentLogs() {
    return S.list('logs').slice().sort(function (a, b) { return String(b.created_at || b.date || '').localeCompare(String(a.created_at || a.date || '')); });
  }

  /* ---------- 导航与新模块状态 ---------- */
  const NAV = [
    { num: '01', group: '工作区', items: [
      { id: 'overview', label: '总览', icon: 'home' },
      { id: 'daily', label: '每日上报', icon: 'edit' }
    ] },
    { num: '02', group: '研究管理', items: [
      { id: 'projects', label: '论文项目管理', icon: 'folder' },
      { id: 'tasks', label: '科研任务看板', icon: 'check' },
      { id: 'experiments', label: '实验记录', icon: 'flask' },
      { id: 'papers', label: '文献管理', icon: 'book' },
      { id: 'calendar', label: '科研日历', icon: 'calendar' }
    ] },
    { num: '03', group: '数据与复盘', items: [
      { id: 'analyses', label: '数据分析', icon: 'chart' },
      { id: 'reviews', label: '可视化复盘', icon: 'pie' }
    ] },
    { num: '04', group: '协作与讨论', items: [
      { id: 'mailbox', label: '通知与邮箱', icon: 'inbox' },
      { id: 'nudges', label: '互相催办', icon: 'bell' },
      { id: 'ideas', label: '灵感墙', icon: 'bulb' },
      { id: 'wall', label: '吐槽墙', icon: 'chat' }
    ] },
    { num: '05', group: '知识与资产', items: [
      { id: 'protocols', label: '课题组 Protocol', icon: 'file' },
      { id: 'knowledge', label: '公共知识库', icon: 'library' },
      { id: 'meetings', label: '组会 PPT', icon: 'slides' },
      { id: 'rules', label: '规章制度', icon: 'policy' }
    ] },
    { num: '06', group: '课题组', items: [
      { id: 'members', label: '成员与权限', icon: 'users' },
      { id: 'settings', label: '设置', icon: 'settings' }
    ] }
  ];
  const CORE_VIEWS = new Set(['overview', 'daily', 'mailbox', 'settings']);
  const TITLES = {
    overview: ['工作区', '总览'], daily: ['工作区', '每日上报'],
    projects: ['研究管理', '论文项目管理'], tasks: ['研究管理', '科研任务看板'],
    experiments: ['研究管理', '实验记录'],
    papers: ['研究管理', '文献管理'], calendar: ['研究管理', '科研日历'],
    analyses: ['数据与复盘', '数据分析'], reviews: ['数据与复盘', '可视化复盘'],
    mailbox: ['协作与讨论', '通知与邮箱'], nudges: ['协作与讨论', '互相催办'],
    ideas: ['协作与讨论', '灵感墙'], wall: ['协作与讨论', '吐槽墙'],
    protocols: ['知识与资产', '课题组 Protocol'], knowledge: ['知识与资产', '公共知识库'],
    meetings: ['知识与资产', '组会 PPT'], rules: ['知识与资产', '规章制度'],
    resources: ['知识与资产', '资料中心'],
    members: ['课题组', '成员与权限'], settings: ['课题组', '设置']
  };
  function viewFromHash() {
    const v = (location.hash || '').replace('#/', '');
    return TITLES[v] ? v : 'overview';
  }

  const state = {
    view: viewFromHash(),
    renderedView: null,
    flashId: null,
    calOffset: 0,
    calMode: 'week',
    projectFilter: '全部',
    projectMember: '',
    taskQuery: '',
    taskProject: '',
    taskAssignee: '',
    paperFilter: '全部',
    paperCategory: '全部',
    paperQuery: '',
    paperSort: 'recent',
    wallFilter: '全部',
    ruleCategory: '全部',
    ruleQuery: '',
    knowledgeTab: '全部已发布',
    knowledgeQuery: '',
    meetingType: '全部',
    meetingPresenter: '',
    meetingQuery: '',
    ideaDomain: '全部',
    ideaStatus: '全部',
    ideaSort: 'latest',
    ideaQuery: '',
    experimentQuery: '',
    logScope: 'all',
    logLimit: 8,
    reportForm: null,
    aiDraft: null,
    aiLoading: false,
    savingLog: false,
    weeklyDraft: null,
    weeklyLoading: false
  };

  const hub = {
    rules: [], rulesTotalMembers: 0, rulesCanManage: false, rulesLoaded: false,
    knowledge: [], knowledgePending: 0, knowledgeCanManage: false, knowledgeLoaded: false,
    meetings: [], meetingsLoaded: false,
    meetingRequests: [], meetingPendingApprovals: 0,
    ideas: [], ideasLoaded: false,
    wall: [], wallLoaded: false,
    expandedRules: {},
    openIdeaComments: {},
    openWallComments: {},
    ideaComposerOpen: true,
    ideaComposeDomain: '空间多组学',
    wallComposeAnon: true,
    wallComposeMood: 'daily',
    wallComposeAlias: ''
  };

  function hiddenViewSet() {
    const raw = arr(S.preferences().hiddenViews);
    const out = new Set();
    raw.forEach(function (k) {
      const key = k === 'analytics' ? 'analyses' : k === 'review' ? 'reviews' : String(k || '').trim();
      if (key && !CORE_VIEWS.has(key)) out.add(key);
    });
    return out;
  }

  function loadRules(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { hub.rulesLoaded = true; return Promise.resolve(); }
    return S.request('/api/rules').then(function (out) {
      hub.rules = arr(out.rules);
      hub.rulesTotalMembers = Number(out.totalMembers) || S.list('members').length || 1;
      hub.rulesCanManage = Boolean(out.can_manage);
      hub.rulesLoaded = true;
      if (!quiet && state.view === 'rules' && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () { hub.rulesLoaded = true; });
  }
  function loadKnowledge(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { hub.knowledgeLoaded = true; return Promise.resolve(); }
    return S.request('/api/knowledge').then(function (out) {
      hub.knowledge = arr(out.posts);
      hub.knowledgePending = Number(out.pendingCount) || 0;
      hub.knowledgeCanManage = Boolean(out.can_manage);
      hub.knowledgeLoaded = true;
      if (!quiet && state.view === 'knowledge' && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () { hub.knowledgeLoaded = true; });
  }
  function loadMeetingRequests(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) return Promise.resolve();
    return S.request('/api/meeting-requests').then(function (out) {
      hub.meetingRequests = arr(out.requests);
      hub.meetingPendingApprovals = Number(out.pendingApprovalsCount) || 0;
      if (!quiet && ['meetings', 'nudges', 'mailbox'].indexOf(state.view) >= 0 && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () {});
  }
  function loadMeetings(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { hub.meetingsLoaded = true; return Promise.resolve(); }
    return Promise.all([
      S.request('/api/meetings'),
      S.request('/api/meeting-requests').catch(function () { return null; })
    ]).then(function ( pair ) {
      const out = pair[0] || {}, reqOut = pair[1];
      hub.meetings = arr(out.meetings);
      if (reqOut) {
        hub.meetingRequests = arr(reqOut.requests);
        hub.meetingPendingApprovals = Number(reqOut.pendingApprovalsCount) || 0;
      }
      hub.meetingsLoaded = true;
      if (!quiet && state.view === 'meetings' && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () { hub.meetingsLoaded = true; });
  }
  function loadIdeas(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { hub.ideasLoaded = true; return Promise.resolve(); }
    return S.request('/api/ideas').then(function (out) {
      hub.ideas = arr(out.ideas);
      hub.ideasLoaded = true;
      if (!quiet && state.view === 'ideas' && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () { hub.ideasLoaded = true; });
  }
  function loadWall(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { hub.wallLoaded = true; return Promise.resolve(); }
    return S.request('/api/wall').then(function (out) {
      hub.wall = arr(out.posts);
      hub.wallLoaded = true;
      if (!quiet && state.view === 'wall' && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else renderNav();
    }).catch(function () { hub.wallLoaded = true; });
  }
  function loadHubAll(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) return Promise.resolve();
    return Promise.allSettled([loadRules(true), loadKnowledge(true), loadMeetings(true), loadIdeas(true), loadWall(true)]).then(function () {
      if (['rules', 'knowledge', 'meetings', 'ideas', 'wall'].indexOf(state.view) >= 0 && !document.querySelector('#view input:focus, #view textarea:focus')) render();
      else if (!quiet) renderNav();
    });
  }

  function pendingIncomingMeetingRequests() {
    const me = AuthAdapter.current() || {};
    const source = hub.meetingRequests.length ? hub.meetingRequests : S.list('meeting_requests');
    return arr(source).filter(function (r) {
      return r.status === 'pending' && (isPIUser() || r.owner_id === me.id);
    });
  }
  function pendingMeetingApprovalsCount() {
    return hub.meetingPendingApprovals || pendingIncomingMeetingRequests().length;
  }
  function unackedMustReadCount() {
    return hub.rules.filter(function (r) { return r.must_read && !r.acked_by_me; }).length;
  }
  function navCount(id) {
    if (id === 'tasks') return S.list('tasks').filter(function (t) { return t.status !== 'done'; }).length;
    if (id === 'projects') return S.list('projects').length;
    if (id === 'papers') return S.list('papers').length;
    if (id === 'experiments') return S.list('experiments').length;
    if (id === 'calendar') return S.list('events').filter(function (e) { return diffDays(e.date) >= 0 && diffDays(e.date) <= 7; }).length;
    if (id === 'daily') return S.list('logs').filter(function (l) { return l.date === today(); }).length;
    if (id === 'mailbox') return mail.unread;
    if (id === 'nudges') { const me = AuthAdapter.current(); return S.list('nudges').filter(function (n) { return me && n.recipient_id === me.id && n.status === 'open'; }).length; }
    if (id === 'protocols') { const pa = pendingProtocolApprovals().length; return pa || S.list('protocols').length || null; }
    if (id === 'rules') { const u = unackedMustReadCount(); return u > 0 ? u : (hub.rules.length || null); }
    if (id === 'knowledge') {
      if (canManageLab() && hub.knowledgePending > 0) return hub.knowledgePending;
      return hub.knowledge.filter(function (p) { return p.status === 'approved'; }).length || null;
    }
    if (id === 'meetings') { const mp = pendingMeetingApprovalsCount(); return mp > 0 ? mp : (hub.meetings.length || null); }
    if (id === 'ideas') return hub.ideas.length || null;
    if (id === 'wall') return (S.isOnline() ? hub.wall.length : S.list('wall_posts').length) || null;
    return null;
  }
  function pendingProtocolApprovals() {
    const me = S.currentUser() || {};
    return S.list('protocol_access_requests').filter(function (request) {
      return request.status === 'pending' && (S.can('manage') || request.owner_id === me.id);
    });
  }
  function navUrgent(id) {
    if (id === 'mailbox') return mail.unread > 0;
    if (id === 'nudges') { const me = AuthAdapter.current(); return S.list('nudges').some(function (n) { return me && n.recipient_id === me.id && n.status === 'open'; }); }
    if (id === 'protocols') return pendingProtocolApprovals().length > 0;
    if (id === 'rules') return unackedMustReadCount() > 0;
    if (id === 'knowledge') return Boolean(canManageLab() && hub.knowledgePending > 0);
    if (id === 'meetings') return pendingMeetingApprovalsCount() > 0;
    return false;
  }
  const navById = new Map(NAV.flatMap(function (g) { return g.items; }).map(function (it) { return [it.id, it]; }));
  function navButton(id) {
    const it = navById.get(id);
    if (!it) return '';
    const active = state.view === id, count = navCount(id);
    return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" ' + (active ? 'aria-current="page" ' : '') +
      'data-action="nav" data-view="' + id + '">' + icon(it.icon) + '<span>' + it.label + '</span>' +
      (count ? '<span class="ni-count' + (navUrgent(id) ? ' is-urgent' : '') + '">' + count + '</span>' : '') + '</button>';
  }
  function renderNav() {
    const hidden = hiddenViewSet();
    const html = NAV.map(function (g) {
      const visible = g.items.filter(function (it) { return !hidden.has(it.id); });
      if (!visible.length) return '';
      return '<div class="nav-group"><div class="nav-group-title" data-num="' + esc(g.num) + '">' + esc(g.group) + '</div>' +
        visible.map(function (it) { return navButton(it.id); }).join('') + '</div>';
    }).join('');
    document.getElementById('nav').innerHTML = html;
  }
  function renderMemberSwitch() {
    const me = AuthAdapter.current();
    if (!me) { document.getElementById('member-switch').innerHTML = ''; return; }
    const online = S.isOnline();
    document.getElementById('member-switch').innerHTML = online ?
      '<div class="ms-account">' + avatar(me, 32) + '<span class="ms-who"><strong>' + esc(me.name) + '</strong><small>' + esc(me.academic_role || me.role || '') + '</small></span>' +
      iconBtn('logout', '退出登录', 'data-action="logout"') + '</div>' :
      '<div class="ms-label">演示身份</div><div class="ms-account">' + avatar(me, 32) + '<select id="user-select" aria-label="切换演示身份">' + AuthAdapter.members().map(function (m) {
        return '<option value="' + esc(m.id) + '" ' + (m.id === me.id ? 'selected' : '') + '>' + esc(m.name) + ' · ' + esc(m.role) + '</option>';
      }).join('') + '</select></div><div class="ms-hint">演示数据仅保存在本机浏览器</div>';
  }
  function renderBrand() {
    const el = document.getElementById('brand-sub');
    const workspace = S.workspace();
    if (el) el.textContent = workspace && workspace.name ? workspace.name : (S.isOnline() ? '我的课题组' : '智能感知与分子设计实验室');
    Branding.apply(workspace, true);
  }
  function renderTopbar() {
    const t = TITLES[state.view];
    document.getElementById('crumb').textContent = t[0] + ' / ' + t[1];
    document.getElementById('page-title').textContent = t[1];
    document.title = t[1] + ' · 课题组工作台';
  }
  function mountToday() {
    const wd = ['日', '一', '二', '三', '四', '五', '六'][new Date().getDay()];
    const text = fmt(today()) + ' 周' + wd, el = document.getElementById('today');
    if (window.LabFX) window.LabFX.mountClock(el, text); else el.textContent = text;
  }
  function renderChrome() {
    document.getElementById('menu-btn').innerHTML = icon('menu', 19);
    document.getElementById('search-btn').innerHTML = icon('search', 18);
    document.getElementById('search-trigger-icon').innerHTML = icon('search', 15);
    const timerIcon = document.querySelector('#timer-btn .tm-icon');
    if (timerIcon) timerIcon.innerHTML = icon('timer', 18);
    const mb = document.querySelector('#mail-btn .mb-icon'); if (mb) mb.innerHTML = icon('bell', 18);
    updateBell();
    if (/Mac|iPhone|iPad/.test(navigator.platform || '')) document.getElementById('search-kbd').textContent = '⌘ K';
  }
  function sectionHead(title, note, actionHtml) {
    return '<div class="section-head"><div><div class="section-title">' + title + '</div>' +
      (note ? '<div class="section-note">' + note + '</div>' : '') + '</div>' + (actionHtml ? '<div class="section-actions">' + actionHtml + '</div>' : '') + '</div>';
  }
  function addBtn(collection, label) {
    return '<button type="button" class="btn btn-primary btn-sm" data-action="new" data-collection="' + collection + '">' + icon('plus', 14) + (label || '新建') + '</button>';
  }
  function rowActions(collection, row) {
    if (!canEdit(collection, row)) return '';
    const attrs = 'data-collection="' + collection + '" data-id="' + esc(row.id) + '"';
    return '<span class="row-actions">' + iconBtn('edit', '编辑', 'data-action="edit" ' + attrs) + iconBtn('trash', '删除', 'data-action="del" ' + attrs, 'danger') + '</span>';
  }
  function empty(text, ic, actionHtml) {
    return '<div class="empty">' + (ic ? '<span class="empty-icon">' + icon(ic, 20) + '</span>' : '') + '<div>' + text + '</div>' + (actionHtml || '') + '</div>';
  }
  function chips(action, options, current) {
    return '<div class="chips" role="group">' + options.map(function (o) {
      const value = o.value == null ? o.label : o.value;
      return '<button type="button" class="chip ' + (current === value ? 'active' : '') + '" aria-pressed="' + (current === value) + '" data-action="' + action + '" data-value="' + esc(value) + '">' + esc(o.label) +
        (o.count == null ? '' : '<span class="chip-count">' + o.count + '</span>') + '</button>';
    }).join('') + '</div>';
  }
  function progressBar(value, done) {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    return '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="progress-fill ' + (done || pct >= 100 ? 'done' : '') + '" style="width:' + pct + '%"></div></div>';
  }
  function logItem(l, withActions) {
    const m = member(l.author_id);
    return '<div class="timeline-item" data-row-id="' + esc(l.id) + '">' + avatar(m, 30) + '<div class="tl-main">' +
      '<div class="tl-head"><span class="strong">' + esc(m.name) + '</span><span class="small muted">' + fmt(l.date) + '</span>' +
      (function () {
        const pids = arr(l.project_ids).length ? arr(l.project_ids) : (l.project_id ? [l.project_id] : []);
        return pids.length
          ? pids.map(function (pid) { return '<span class="badge b-blue">' + esc(projectTitle(pid)) + '</span>'; }).join('')
          : '<span class="badge b-gray">未关联项目</span>';
      })() + (l.hours ? '<span class="small muted">' + l.hours + ' 小时</span>' : '') +
      (withActions ? (l.applied ? '<span class="badge b-green">已回写</span>' : '<span class="badge b-gray">仅记录</span>') : '') +
      (withActions && canEdit('logs', l) ? '<span class="tl-actions">' + iconBtn('trash', '删除这条上报', 'data-action="del" data-collection="logs" data-id="' + esc(l.id) + '"', 'danger') + '</span>' : '') + '</div>' +
      '<div class="tl-body">' + esc(l.content) + '</div>' +
      (l.summary && l.summary.summary ? '<div class="tl-ai">' + icon('spark', 14) + '<span>' + esc(l.summary.summary) + '</span></div>' : '') +
      (withActions && l.summary && arr(l.summary.tags).length ? '<div class="tag-row">' + arr(l.summary.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</div></div>';
  }

  /* ---------- 视图：总览 ---------- */
  function viewOverview() {
    const me = AuthAdapter.current() || {};
    const tasks = S.list('tasks'), logs = S.list('logs'), events = S.list('events'), projects = S.list('projects');
    const days = lastNDays(14), byDay = logsByDay(14);
    const weekEvents = events.filter(function (e) { return diffDays(e.date) >= 0 && diffDays(e.date) <= 7; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    const recent = recentLogs().slice(0, 3);
    const open = tasks.filter(function (t) { return t.status !== 'done'; });
    const doing = tasks.filter(function (t) { return t.status === 'doing'; }).length;
    const delayed = tasks.filter(function (t) { return t.status === 'delayed'; }).length;
    const weekLogs = logs.filter(function (l) { return diffDays(l.date) > -7 && diffDays(l.date) <= 0; }).length;
    const mine = open.filter(function (t) { return t.assignee_id === me.id; }).sort(taskOrder);
    const mineOverdue = mine.filter(isOverdue).length;
    const mineSoon = mine.filter(function (t) { const d = diffDays(t.due_date); return d >= 0 && d <= 7; }).length;
    const reported = logs.some(function (l) { return l.author_id === me.id && l.date === today(); });
    const hour = new Date().getHours();
    const hello = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 13 ? '中午好' : hour < 18 ? '下午好' : '晚上好';

    const weekDone = tasks.filter(function (t) { return t.completed_at && diffDays(t.completed_at) > -7; }).length;
    const reporters = S.list('members').filter(function (m) { return m.status !== 'disabled'; });
    const reportedToday = reporters.filter(function (m) { return logs.some(function (l) { return l.author_id === m.id && l.date === today(); }); }).length;
    const piView = !S.isOnline() || isPIUser();
    let html = '<div class="hero block"><div><div class="hero-kicker">' + scopePillHtml() +
      '<span>第 <b>' + String(isoWeek(new Date())).padStart(2, '0') + '</b> 周</span>' +
      (piView ? '<span>今日全组上报 <b>' + reportedToday + '/' + reporters.length + '</b></span>' : '<span>近 7 天上报 <b>' + weekLogs + '</b> 条</span>') +
      '<span>本周完成 <b>' + weekDone + '</b></span>' +
      (delayed ? '<span>延期 <b class="text-red">' + delayed + '</b></span>' : '') + '</div>' +
      '<div class="hero-title">' + hello + '，<span class="accent-text">' + esc(me.name || '同学') + '</span></div>' +
      '<div class="hero-sub">' + (mine.length ? '你有 <b>' + mine.length + '</b> 项未完成任务' + (mineOverdue ? '，其中 <b class="text-red">' + mineOverdue + '</b> 项已逾期' : '') + (mineSoon ? '，<b>' + mineSoon + '</b> 项在一周内到期' : '') + '。' : '目前没有分配给你的未完成任务。') + '</div></div>' +
      '<div class="hero-side">' + (reported ? '<span class="report-state done">' + icon('ok', 16) + '今日已上报</span>' :
        '<span class="report-state">' + icon('edit', 15) + '今日尚未上报</span><button type="button" class="btn btn-primary" data-action="go-report">去上报' + icon('arrow', 15) + '</button>') + '</div></div>';

    html += '<div class="grid g4 block">' +
      metric('在研项目', projects.length, '论文 ' + projects.filter(function (p) { return p.kind === '论文'; }).length + ' · 课题 ' + projects.filter(function (p) { return p.kind !== '论文'; }).length, 'folder', 'blue', 'projects') +
      metric('未完成任务', open.length, '进行中 ' + doing + ' · 已延期 <b class="text-red">' + delayed + '</b>', 'check', 'cyan', 'tasks') +
      metric('文献库', S.list('papers').length, '待读 ' + S.list('papers').filter(function (p) { return p.read_state === '待读'; }).length + ' 篇', 'book', 'amber', 'papers') +
      metric('近 7 天上报', weekLogs, '累计 ' + logs.length + ' 条', 'edit', 'green', 'daily') +
      '</div>';

    html += '<div class="grid g2 block">' +
      '<div class="card"><div class="card-head"><h3>我的待办</h3><button type="button" class="link" data-action="nav" data-view="tasks">全部任务' + icon('arrow', 13) + '</button></div>' +
      (mine.length ? mine.slice(0, 5).map(function (t) {
        return '<div class="list-row"><span class="status-dot dot-' + t.status + '" title="' + statusText(t.status) + '"></span>' +
          '<div class="lr-main"><div class="lr-title">' + esc(t.title) + '</div><div class="lr-sub">' + esc(projectTitle(t.project_id)) + ' · <span class="' + (isOverdue(t) ? 'text-red' : '') + '">' + dueLabel(t.due_date) + '</span></div></div>' +
          priorityBadge(t.priority) +
          '<button type="button" class="btn btn-sm" data-action="advance-task" data-id="' + esc(t.id) + '">' + ({ todo: '开始', doing: '完成', delayed: '继续' }[t.status] || '推进') + '</button></div>';
      }).join('') + (mine.length > 5 ? '<div class="list-more">还有 ' + (mine.length - 5) + ' 项未显示</div>' : '') : empty('没有分配给你的未完成任务', 'ok')) + '</div>' +
      '<div class="card"><div class="card-head"><h3>未来一周安排</h3><button type="button" class="link" data-action="nav" data-view="calendar">打开日历' + icon('arrow', 13) + '</button></div>' +
      (weekEvents.length ? weekEvents.slice(0, 5).map(function (e) {
        return '<div class="list-row"><span class="badge b-' + eventTone(e.type) + '">' + esc(e.type) + '</span>' +
          '<div class="lr-main"><div class="lr-title ' + (e.done ? 'struck' : '') + '">' + esc(e.title) + '</div><div class="lr-sub">' + fmt(e.date) + ' · ' + esc(projectTitle(e.project_id)) + '</div></div>' +
          '<span class="small muted nowrap">' + (diffDays(e.date) === 0 ? '今天' : diffDays(e.date) + ' 天后') + '</span></div>';
      }).join('') : empty('未来一周暂无安排', 'calendar')) + '</div></div>';

    // 顺序让红、绿不相邻，色觉障碍下也能区分
    const statusSeg = [
      { label: '已完成', value: tasks.filter(function (t) { return t.status === 'done'; }).length, color: 'var(--st-done)' },
      { label: '进行中', value: doing, color: 'var(--st-doing)' },
      { label: '已延期', value: delayed, color: 'var(--st-delayed)' },
      { label: '待开始', value: tasks.filter(function (t) { return t.status === 'todo'; }).length, color: 'var(--st-todo)' }
    ];
    html += '<div class="grid g2"><div class="stack">' +
      '<div class="card"><div class="card-head"><h3>项目整体进度</h3><span class="sub">成员确认后更新</span></div>' +
      (projects.length ? projects.map(function (p) {
        return '<div class="progress-row"><div class="pr-main"><div class="pr-title">' + esc(p.title) + '</div>' +
          '<div class="pr-sub">' + esc(p.kind) + ' · 负责人 ' + esc(member(p.lead_id).name) + ' · 节点 ' + fmt(p.deadline) + '</div></div>' +
          '<div class="pr-track">' + progressBar(p.progress) + '</div><div class="pr-num">' + (Number(p.progress) || 0) + '%</div></div>';
      }).join('') : empty('还没有项目', 'folder', addBtn('projects', '新建项目'))) + '</div>' +
      '<div class="card"><div class="card-head"><h3>近 14 天上报活跃度</h3><span class="sub">每日上报条数</span></div>' +
      Charts.slot({ type: 'line', values: byDay.map(function (a) { return a.length; }), labels: days.map(function (d) { return (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)); }),
        tips: days.map(function (d, i) { return fmt(d) + '：' + byDay[i].length + ' 条上报'; }), label: '近 14 天每日上报条数' }) + '</div>' +
      '</div><div class="stack">' +
      '<div class="card"><div class="card-head"><h3>任务状态分布</h3><span class="sub">共 ' + tasks.length + ' 项</span></div>' +
      '<div class="donut-wrap">' + Charts.donut(statusSeg, String(tasks.length), '任务') +
      '<div class="donut-legend">' + statusSeg.map(function (s) {
        return '<div class="legend-row"><span class="swatch" style="background:' + s.color + '"></span><span>' + s.label + '</span><span class="strong">' + s.value + '</span></div>';
      }).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + (piView ? '组内最新动态' : '我的最近上报') + '</h3><button type="button" class="link" data-action="nav" data-view="daily">全部上报' + icon('arrow', 13) + '</button></div>' +
      (recent.length ? recent.map(function (l) { return logItem(l, false); }).join('') : empty('还没有上报记录，从今天的工作开始吧', 'inbox')) + '</div>' +
      '</div></div>';
    return html;
  }
  function metric(label, value, hint, ic, tone, view) {
    return '<button type="button" class="card metric" data-action="nav" data-view="' + view + '"><span class="m-top"><span class="m-label">' + label + '</span><span class="m-icon tone-' + tone + '">' + icon(ic, 16) + '</span></span>' +
      '<span class="m-value">' + value + '</span><span class="m-hint">' + hint + '</span></button>';
  }

  /* ---------- 视图：每日上报 ---------- */
  function viewDaily() {
    const f = state.reportForm || {};
    const me = AuthAdapter.current() || {};
    const aiReady = !S.isOnline() || Boolean(S.aiConfig().configured);
    const busy = state.aiLoading || state.savingLog;
    const reportNote = aiReady ? '填写工作内容，生成日报摘要与进度建议；也可以不经 AI 直接保存' : 'AI 服务尚未配置完整，可先直接保存上报，或联系 PI 完成设置';
    const projects = S.list('projects');
    let html = '<div class="card">' + sectionHead('今日工作上报', reportNote,
      '<button type="button" class="btn btn-sm" data-action="weekly-summary" ' + ((S.isOnline() && !aiReady) || state.weeklyLoading ? 'disabled' : '') + '>' + icon('file', 14) + (state.weeklyLoading ? '生成中…' : '生成本周周报') + '</button>') +
      '<div class="form-grid">' +
      '<label class="field"><span>日期</span><input type="date" id="rf-date" max="' + today() + '" value="' + esc(f.date || today()) + '"></label>' +
      '<label class="field"><span>投入时长（小时）</span><input type="number" id="rf-hours" min="0" max="24" step="0.5" value="' + esc(f.hours == null ? 6 : f.hours) + '"></label>' +
      '<label class="field full"><span>关联项目</span><select id="rf-project">' +
      (aiReady ? '<option value="auto" ' + (f.projectId === undefined || f.projectId === 'auto' ? 'selected' : '') + '>✨ AI 自动识别归类（推荐 · 支持一句话关联多个项目）</option>' : '') +
      projects.map(function (p) {
        return '<option value="' + esc(p.id) + '" ' + (f.projectId === p.id ? 'selected' : '') + '>' + esc(p.title) + '</option>';
      }).join('') + '<option value="" ' + (f.projectId === '' || (!aiReady && !projects.length) ? 'selected' : '') + '>未关联项目</option></select></label>' +
      '<label class="field full"><span>今天做了什么</span><textarea id="rf-content" rows="5" placeholder="直接自然描述今天的工作即可，无需写全项目名。例如：上午调了 PDMS 芯片通道流速和灌流稳定性，下午跑了空代和 DVP 的切片配准测试。">' + esc(f.content || '') + '</textarea>' +
      '<small class="field-hint">选择「AI 自动识别归类」时，AI 会提取关键词与科研语义，自动匹配并拆分归导到 0 个、1 个或多个对应项目，确认后生效。</small></label>' +
      '</div>' +
      '<div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="insert-template">插入上报模板</button><span class="grow"></span>' +
      '<button type="button" class="btn" data-action="save-log" ' + (busy ? 'disabled' : '') + '>' + (state.savingLog ? '保存中…' : '直接保存') + '</button>' +
      '<button type="button" class="btn btn-primary" data-action="generate-ai" ' + (busy || !aiReady ? 'disabled' : '') + '>' + icon('spark', 15) + (state.aiLoading ? 'AI 正在归类整理…' : (!aiReady ? 'AI 尚未配置' : 'AI 归类并生成摘要')) + '</button>' +
      '</div>' +
      (state.aiDraft ? aiResultHtml(state.aiDraft.res) : '') +
      '</div>';

    if (state.weeklyDraft) {
      const w = state.weeklyDraft;
      const column = function (title, items, fallback) {
        return '<div class="ai-section"><h4>' + title + '</h4>' + (arr(items).length ? arr(items).map(function (x) { return '<div class="ai-bullet">' + esc(x) + '</div>'; }).join('') : '<div class="small muted">' + fallback + '</div>') + '</div>';
      };
      html += '<div class="card block-top"><div class="card-head"><div><h3>本周周报</h3><div class="section-note">' + esc(weekPeriodLabel()) + ' · ' + (w.source === 'ai' ? '由 ' + esc(w.model || 'AI') + ' 生成' : '按规则汇总，未调用大模型') + '</div></div>' +
        '<div class="section-actions"><button type="button" class="btn btn-sm" data-action="weekly-copy">' + icon('copy', 14) + '复制</button>' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="weekly-save">存档</button>' +
        iconBtn('close', '关闭周报', 'data-action="weekly-close"') + '</div></div>' +
        '<div class="ai-summary">' + esc(w.summary || '') + '</div>' +
        '<div class="grid g3">' + column('本周亮点', w.highlights, '暂无') + column('阻塞点', w.blockers, '未发现阻塞点') + column('下周建议', w.nextSteps, '暂无') + '</div></div>';
    }

    const all = recentLogs();
    const list = state.logScope === 'mine' ? all.filter(function (l) { return l.author_id === me.id; }) : all;
    html += '<div class="card block-top">' + sectionHead('上报记录', '共 ' + list.length + ' 条',
      chips('log-scope', [{ label: '全部', value: 'all' }, { label: '只看我的', value: 'mine' }], state.logScope)) +
      (list.length ? list.slice(0, state.logLimit).map(function (l) { return logItem(l, true); }).join('') +
        (list.length > state.logLimit ? '<div class="list-more"><button type="button" class="btn btn-sm" data-action="more-logs">显示更多（还有 ' + (list.length - state.logLimit) + ' 条）</button></div>' : '') :
        empty('还没有上报记录', 'inbox')) + '</div>';

    const weekly = S.list('weekly_reports');
    if (weekly.length) {
      html += '<div class="card block-top">' + sectionHead('周报存档', '共 ' + weekly.length + ' 份') +
        weekly.map(function (r) {
          const sum = r.summary && typeof r.summary === 'object' ? r.summary : {};
          return '<details class="fold" data-row-id="' + esc(r.id) + '"><summary><span class="strong">' + esc(r.period || '周报') + '</span><span class="small muted">' + esc(member(r.created_by).name) + ' · ' + fmt(r.created_at) + '</span></summary>' +
            '<div class="fold-body"><p>' + esc(r.content || sum.summary || '') + '</p>' +
            [['本周亮点', sum.highlights], ['阻塞点', sum.blockers], ['下周建议', sum.nextSteps]].filter(function (x) { return arr(x[1]).length; }).map(function (x) {
              return '<div class="ai-section"><h4>' + x[0] + '</h4>' + arr(x[1]).map(function (line) { return '<div class="ai-bullet">' + esc(line) + '</div>'; }).join('') + '</div>';
            }).join('') +
            (canEdit('weekly_reports', r) ? '<div class="fold-actions"><button type="button" class="btn btn-sm btn-ghost btn-danger" data-action="del" data-collection="weekly_reports" data-id="' + esc(r.id) + '">删除存档</button></div>' : '') +
            '</div></details>';
        }).join('') + '</div>';
    }
    return html;
  }
  function aiResultHtml(r) {
    const source = r.source === 'ai' ? esc(r.model || 'AI 模型') : (r.source === 'demo' ? '本地演示生成器' : (r.aiError ? 'AI 暂不可用：' + esc(String(r.aiError).slice(0, 80)) : 'AI 暂不可用，已按规则整理'));
    // 服务端只回写当前成员有权修改的项目和任务，其余建议在这里标出来，避免误以为已生效
    const locked = function (collection, id) { const row = S.find(collection, id); return Boolean(row) && !canEdit(collection, row); };
    const lockNote = '<span class="chip-lock">需负责人或 PI 更新</span>';
    const anyLocked = arr(r.progress).some(function (p) { return locked('projects', p.projectId); }) || arr(r.taskUpdates).some(function (u) { return locked('tasks', u.taskId); });
    return '<div class="ai-result"><div class="ai-result-head"><div class="arh-title">' + icon('spark', 15) + '整理结果</div><span class="small muted">' + source + '</span></div>' +
      '<div class="ai-result-body"><div class="ai-summary">' + esc(r.summary) + '</div>' +
      '<div class="grid g2">' +
      '<div class="ai-section"><h4>AI 自动归类项目 &amp; 进度建议' + (arr(r.progress).length ? ' <span class="badge b-blue">' + arr(r.progress).length + ' 个项目</span>' : '') + '</h4>' +
      (arr(r.progress).length ? arr(r.progress).map(function (p) {
        const delta = Number(p.delta) || 0;
        const kws = arr(p.keywords).map(function (k) { return '<span class="ai-kw">' + esc(k) + '</span>'; }).join('');
        return '<div class="ai-proj-card">' +
          '<div class="ai-proj-head"><span class="strong ' + (delta < 0 ? 'text-red' : 'text-green') + '">' + (delta >= 0 ? '+' : '') + delta + '%</span>' +
          '<span class="strong">' + esc(p.title) + '</span>' +
          (p.hours ? '<span class="small muted">约 ' + esc(p.hours) + 'h</span>' : '') +
          (locked('projects', p.projectId) ? lockNote : '') +
          '<button type="button" class="ai-proj-del" data-action="ai-remove-project" data-id="' + esc(p.projectId) + '" title="移除该项目归类" aria-label="移除该项目归类">×</button></div>' +
          (kws ? '<div class="ai-kw-row">' + kws + '</div>' : '') +
          (p.reason ? '<div class="ai-proj-reason">' + esc(p.reason) + '</div>' : '') +
          '</div>';
      }).join('') : '<div class="small muted">未匹配到特定项目（将记为课题组通用日常，也可在下方手动补充）</div>') +
      (function () {
        const chosen = new Set(arr(r.progress).map(function (x) { return x.projectId; }));
        const rest = S.list('projects').filter(function (pr) { return !chosen.has(pr.id); });
        if (!rest.length) return '';
        return '<div class="ai-proj-add"><select id="ai-add-project-sel">' + rest.map(function (pr) {
          return '<option value="' + esc(pr.id) + '">' + esc(pr.title) + '</option>';
        }).join('') + '</select><button type="button" class="btn btn-sm" data-action="ai-add-project">+ 补充归类</button></div>';
      })() + '</div>' +
      '<div class="ai-section"><h4>任务状态整理</h4>' + (arr(r.taskUpdates).length ? arr(r.taskUpdates).map(function (u) {
        return '<div class="ai-chip">' + esc(String(u.title || '').slice(0, 18)) + ' · ' + statusText(u.from) + ' → <span class="strong">' + statusText(u.to) + '</span>' + (locked('tasks', u.taskId) ? lockNote : '') + '</div>';
      }).join('') : '<div class="small muted">本次无需调整任务状态</div>') + '</div>' +
      '<div class="ai-section"><h4>下一步建议</h4>' + (arr(r.suggestions).map(function (s) { return '<div class="ai-bullet">' + esc(s) + '</div>'; }).join('') || '<div class="small muted">无</div>') + '</div>' +
      '<div class="ai-section"><h4>工作类型标签</h4><div class="tag-row">' + arr(r.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></div>' +
      '</div><div class="ai-actions">' +
      '<button type="button" class="btn btn-primary" data-action="apply-ai" ' + (state.aiLoading ? 'disabled' : '') + '>应用并保存</button>' +
      '<button type="button" class="btn" data-action="discard-ai">放弃</button>' +
      '<span class="ai-warn">' + (anyLocked ? '上报会保存并计入复盘统计；标注「需负责人或 PI 更新」的建议不会自动回写' : '应用后将回写项目进度与任务状态，并计入复盘统计') + '</span></div></div></div>';
  }

  /* ---------- 视图：论文项目 ---------- */
  function viewProjects() {
    const all = S.list('projects'), tasks = S.list('tasks'), piView = !S.isOnline() || isPIUser();
    const byMember = piView && state.projectMember ? all.filter(function (p) { return projectBelongsTo(p, state.projectMember); }) : all;
    const list = byMember.filter(function (p) { return state.projectFilter === '全部' || p.kind === state.projectFilter; });
    const memberFilterHtml = piView ? '<select data-state="projectMember" aria-label="按成员筛选项目"><option value="">全部成员（' + all.length + '）</option>' +
      S.list('members').filter(function (m) { return m.status !== 'disabled'; }).map(function (m) {
        const cnt = all.filter(function (p) { return projectBelongsTo(p, m.id); }).length;
        return '<option value="' + esc(m.id) + '" ' + (state.projectMember === m.id ? 'selected' : '') + '>' + esc(m.name) + '（' + cnt + '）</option>';
      }).join('') + '</select>' +
      (state.projectMember ? '<button type="button" class="btn btn-sm btn-ghost" data-action="project-member-clear">清除成员筛选</button>' : '') : '';
    let html = sectionHead('论文与课题项目 ' + scopePillHtml(), piView ? 'PI 全局视角：可按课题组成员筛选查看所有在研论文与课题进展' : '每个项目的阶段节点、任务与日报记录仅本人与 PI 可见', addBtn('projects', '新建项目')) +
      '<div class="toolbar">' + chips('project-filter', ['全部', '论文', '课题'].map(function (k) {
        return { label: k, count: k === '全部' ? byMember.length : byMember.filter(function (p) { return p.kind === k; }).length };
      }), state.projectFilter) + memberFilterHtml + '<span class="small muted push">显示 ' + list.length + ' / ' + all.length + ' 项</span></div>';
    if (!list.length) return html + '<div class="card">' + empty(all.length ? '当前筛选条件下没有匹配的项目' : '还没有项目，创建第一个论文或课题项目', 'folder', all.length ? '' : addBtn('projects', '新建项目')) + '</div>';
    html += '<div class="grid g2">' + list.map(function (p) {
      const ms = arr(p.milestones);
      const done = ms.filter(function (m) { return m.done; }).length;
      const dleft = diffDays(p.deadline), finished = Number(p.progress) >= 100;
      const own = tasks.filter(function (t) { return t.project_id === p.id; });
      const ownDone = own.filter(function (t) { return t.status === 'done'; }).length;
      const editable = canEdit('projects', p);
      return '<article class="card project-card" data-row-id="' + esc(p.id) + '"><div class="card-top">' +
        '<div class="ct-main"><div class="badge-row"><span class="badge ' + (p.kind === '论文' ? 'b-blue' : 'b-purple') + '">' + esc(p.kind) + '</span>' +
        (finished ? '<span class="badge b-green">已完成</span>' : (p.deadline && dleft < 0 ? '<span class="badge b-red">已逾期 ' + (-dleft) + ' 天</span>' : (p.deadline && dleft <= 14 ? '<span class="badge b-amber">剩 ' + dleft + ' 天</span>' : ''))) + '</div>' +
        '<h3>' + esc(p.title) + '</h3><div class="small muted">目标：' + esc(p.goal || '—') + '</div></div>' + rowActions('projects', p) + '</div>' +
        '<div class="spread progress-head"><span class="small muted">整体进度</span><span class="strong">' + (Number(p.progress) || 0) + '%</span></div>' + progressBar(p.progress) +
        '<div class="meta-row">' + avatar(member(p.lead_id), 20) + '<span>' + esc(member(p.lead_id).name) + '</span><span class="sep">·</span><span>节点 ' + fmt(p.deadline) + '</span>' +
        (p.deadline && !finished && dleft > 14 ? '<span class="sep">·</span><span>剩 ' + dleft + ' 天</span>' : '') +
        '<button type="button" class="link push" data-action="project-tasks" data-id="' + esc(p.id) + '">任务 ' + ownDone + '/' + own.length + icon('arrow', 13) + '</button></div>' +
        '<div class="hr"></div><div class="spread"><span class="small strong">阶段任务 ' + done + '/' + ms.length + '</span>' +
        (editable ? '<button type="button" class="btn btn-sm btn-ghost" data-action="add-milestone" data-id="' + esc(p.id) + '">' + icon('plus', 13) + '添加阶段</button>' : '') + '</div>' +
        (ms.length ? '<div class="milestones">' + ms.map(function (m, i) {
          return '<div class="milestone ' + (m.done ? 'done' : '') + '"><label><input type="checkbox" data-action="toggle-milestone" data-id="' + esc(p.id) + '" data-index="' + i + '" ' + (m.done ? 'checked' : '') + ' ' + (editable ? '' : 'disabled') + '>' +
            '<span class="ms-title">' + esc(m.title) + '</span></label><span class="ms-due ' + (!m.done && m.due && diffDays(m.due) < 0 ? 'text-red' : '') + '">' + fmt(m.due) + '</span>' +
            (editable ? iconBtn('close', '移除阶段', 'data-action="del-milestone" data-id="' + esc(p.id) + '" data-index="' + i + '"', 'ms-del') : '') + '</div>';
        }).join('') + '</div>' : '<div class="small muted ms-empty">还没有阶段任务' + (editable ? '，把项目拆成几个关键节点更容易跟踪' : '') + '</div>') +
        (p.notes ? '<div class="note-box">' + esc(p.notes) + '</div>' : '') + '</article>';
    }).join('') + '</div>';
    return html;
  }

  /* ---------- 视图：任务看板 ---------- */
  function viewTasks() {
    const me = AuthAdapter.current() || {};
    const all = S.list('tasks');
    const q = state.taskQuery.trim().toLowerCase();
    const tasks = all.filter(function (t) {
      if (state.taskProject && t.project_id !== state.taskProject) return false;
      if (state.taskAssignee && t.assignee_id !== state.taskAssignee) return false;
      return !q || (String(t.title || '') + arr(t.tags).join(' ') + projectTitle(t.project_id) + member(t.assignee_id).name).toLowerCase().indexOf(q) >= 0;
    });
    const cols = [
      { key: 'todo', label: '待开始' },
      { key: 'doing', label: '进行中' },
      { key: 'done', label: '已完成' },
      { key: 'delayed', label: '已延期' }
    ];
    const overdue = all.filter(function (t) { return t.status === 'delayed' || isOverdue(t); }).length;
    const weekDue = all.filter(function (t) { return t.status !== 'done' && diffDays(t.due_date) >= 0 && diffDays(t.due_date) <= 7; }).length;
    const filtered = Boolean(q || state.taskProject || state.taskAssignee);
    let html = sectionHead('科研任务看板', '拖动卡片即可改变状态；按优先级和截止日期排序', addBtn('tasks', '新建任务')) +
      '<div class="grid g3 block">' +
      '<div class="card tight stat"><div class="small muted">一周内到期</div><div class="stat-value">' + weekDue + '</div></div>' +
      '<div class="card tight stat"><div class="small muted">延期或逾期</div><div class="stat-value">' + overdue + (overdue ? '<span class="badge b-red">需关注</span>' : '') + '</div></div>' +
      '<div class="card tight stat"><div class="small muted">任务完成率</div><div class="stat-value">' +
      (all.length ? Math.round(all.filter(function (t) { return t.status === 'done'; }).length / all.length * 100) : 0) + '%</div></div></div>' +
      '<div class="toolbar"><div class="search-box">' + icon('search', 15) + '<input type="search" id="task-search" data-state="taskQuery" placeholder="搜索任务、项目或负责人" value="' + esc(state.taskQuery) + '"></div>' +
      '<select data-state="taskProject" aria-label="按项目筛选"><option value="">全部项目</option>' + S.list('projects').map(function (p) {
        return '<option value="' + esc(p.id) + '" ' + (state.taskProject === p.id ? 'selected' : '') + '>' + esc(p.title) + '</option>';
      }).join('') + '</select>' +
      '<select data-state="taskAssignee" aria-label="按负责人筛选"><option value="">全部成员</option>' + S.list('members').map(function (m) {
        return '<option value="' + esc(m.id) + '" ' + (state.taskAssignee === m.id ? 'selected' : '') + '>' + esc(m.name) + (m.id === me.id ? '（我）' : '') + '</option>';
      }).join('') + '</select>' +
      (filtered ? '<button type="button" class="btn btn-sm btn-ghost" data-action="task-clear">清除筛选</button>' : '') +
      '<span class="small muted push">' + tasks.length + ' / ' + all.length + ' 项</span></div>' +
      '<div class="board">' + cols.map(function (col) {
        const list = tasks.filter(function (t) { return t.status === col.key; }).sort(taskOrder);
        return '<section class="board-col" data-status="' + col.key + '"><div class="board-col-head"><span class="flex"><span class="status-dot dot-' + col.key + '"></span>' + col.label + '<span class="cnt">' + list.length + '</span></span>' +
          iconBtn('plus', '在「' + col.label + '」新建任务', 'data-action="new" data-collection="tasks" data-status="' + col.key + '"') + '</div>' +
          (list.length ? list.map(function (t) {
            const m = member(t.assignee_id), editable = canEdit('tasks', t), late = isOverdue(t);
            return '<div class="board-card" ' + (editable ? 'draggable="true" ' : '') + 'data-row-id="' + esc(t.id) + '">' +
              '<div class="bc-top"><div class="badge-row">' + priorityBadge(t.priority) + (late ? '<span class="badge b-red">逾期</span>' : '') + '</div>' + rowActions('tasks', t) + '</div>' +
              '<div class="bc-title">' + esc(t.title) + '</div>' +
              '<div class="bc-project">' + esc(projectTitle(t.project_id)) + '</div>' +
              '<div class="bc-foot">' + avatar(m, 20) + '<span>' + esc(m.name) + '</span>' +
              '<span class="push ' + (late ? 'text-red' : '') + '" title="' + dueLabel(t.due_date) + '">' + fmt(t.due_date) + '</span></div>' +
              (editable && t.status !== 'done' ? '<button type="button" class="btn btn-sm bc-advance" data-action="advance-task" data-id="' + esc(t.id) + '">' + ({ todo: '开始', doing: '标记完成', delayed: '继续推进' }[t.status]) + icon('arrow', 13) + '</button>' : '') + '</div>';
          }).join('') : '<div class="board-empty">' + (filtered ? '无匹配任务' : '拖到这里，或点击 + 新建') + '</div>') + '</section>';
      }).join('') + '</div>';
    return html;
  }

  /* ---------- 视图：文献管理 ---------- */
  function viewPapers() {
    const all = S.list('papers');
    const q = state.paperQuery.trim().toLowerCase();
    const list = all.filter(function (p) {
      const rs = normPaperState(p.read_state);
      const okFilter = state.paperFilter === '全部' || rs === state.paperFilter;
      const okCategory = state.paperCategory === '全部' || (p.category || '待整理') === state.paperCategory;
      const okQuery = !q || (String(p.title || '') + (p.authors || '') + arr(p.tags).join('') + (p.venue || '') + (p.doi || '') + (p.url || '') + (p.note || '') + (p.abstract || '') + (p.category || '')).toLowerCase().indexOf(q) >= 0;
      return okFilter && okCategory && okQuery;
    });
    if (state.paperSort === 'year') list.sort(function (a, b) { return (Number(b.year) || 0) - (Number(a.year) || 0); });
    if (state.paperSort === 'rating') list.sort(function (a, b) { return (Number(b.rating) || 0) - (Number(a.rating) || 0); });
    const imports = '<button type="button" class="btn btn-sm btn-pku" data-action="zotero-import">' + icon('upload', 14) + '导入 Zotero</button>' +
      '<button type="button" class="btn btn-sm btn-pku" data-action="endnote-batch-open">' + icon('upload', 14) + '导入 EndNote</button>';
    let html = sectionHead('文献管理', '批量导入、查重，整理文献和阅读笔记',
      imports +
      '<button type="button" class="btn btn-sm" data-action="export-papers" ' + (all.length ? '' : 'disabled') + '>' + icon('download', 14) + '导出 CSV</button>' + addBtn('papers', '添加文献')) +
      '<div class="toolbar">' + chips('paper-filter', ['全部', '待读', '略读', '精读'].map(function (f) {
        return { label: f, count: f === '全部' ? all.length : all.filter(function (p) { return normPaperState(p.read_state) === f; }).length };
      }), state.paperFilter) +
      '<select class="mini paper-category-select" data-state="paperCategory" aria-label="按分类筛选"><option value="全部">全部分类</option>' + ['待整理', '方法学', '综述', '课题相关', '必读文献', '其他'].map(function (category) {
        return '<option value="' + esc(category) + '" ' + (state.paperCategory === category ? 'selected' : '') + '>' + esc(category) + '</option>';
      }).join('') + '</select>' +
      '<select class="push" data-state="paperSort" aria-label="排序方式">' + [['recent', '按添加顺序'], ['year', '按年份'], ['rating', '按评分']].map(function (o) {
        return '<option value="' + o[0] + '" ' + (state.paperSort === o[0] ? 'selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="search-box">' + icon('search', 15) + '<input type="search" id="paper-search" data-state="paperQuery" placeholder="搜索标题 / 作者 / DOI / 标签 / 笔记" value="' + esc(state.paperQuery) + '"></div></div>';
    if (!list.length) return html + '<div class="card">' + empty(all.length ? '没有匹配的文献' : '文献库还是空的，可手动添加或从 Zotero、EndNote 导入', 'book', all.length ? '' : '<div class="flex paper-import-actions">' + imports + addBtn('papers', '添加文献') + '</div>') + '</div>';
    html += '<div class="card table-card"><div class="table-scroll"><table class="table"><thead><tr><th style="width:30%">文献</th><th>分类 / 标签</th><th>关联项目</th><th>阅读状态</th><th>评分</th><th>笔记与文件</th><th aria-label="操作"></th></tr></thead><tbody>' +
      list.map(function (p) {
        const url = safeUrl(p.url || p.doi), editable = canEdit('papers', p), rating = Number(p.rating) || 0, rs = normPaperState(p.read_state);
        const files = arr(p.attachments).map(function (file) {
          return '<button type="button" class="paper-file-link" data-action="download-paper-file" data-id="' + esc(p.id) + '" data-file-id="' + esc(file.id) + '" data-filename="' + esc(file.name) + '">' + icon('download', 12) + esc(file.name) + '</button>' +
            (editable ? '<button type="button" class="icon-btn sm" data-action="delete-paper-file" data-id="' + esc(p.id) + '" data-file-id="' + esc(file.id) + '" title="移除附件" aria-label="移除附件">' + icon('close', 12) + '</button>' : '');
        }).join('');
        const upload = editable && S.isOnline() ? '<div class="paper-upload-row"><select id="paper-kind-' + esc(p.id) + '" class="mini" aria-label="附件类型"><option value="pdf">PDF 文献</option><option value="note">阅读笔记</option><option value="report">阅读报告</option><option value="other">其他</option></select><button type="button" class="btn btn-sm" data-action="pick-paper-file" data-input-id="paper-file-' + esc(p.id) + '">' + icon('upload', 12) + '上传</button><input type="file" id="paper-file-' + esc(p.id) + '" class="visually-hidden paper-file-input" data-id="' + esc(p.id) + '" data-kind-select-id="paper-kind-' + esc(p.id) + '" accept=".pdf,.docx,.xlsx,.txt,.csv,.tsv"></div>' : '';
        const noteText = p.note || p.abstract || '';
        return '<tr data-row-id="' + esc(p.id) + '"><td><div class="td-title">' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.title) + icon('link', 13) + '</a>' : esc(p.title)) + '</div>' +
          '<div class="td-sub">' + esc([p.authors, p.year || '', p.venue, p.doi ? ('DOI: ' + p.doi) : ''].filter(Boolean).join(' · ')) + (p.shared_by ? ' · 分享自 ' + esc(p.shared_by) : '') + '</div></td>' +
          '<td><span class="badge b-purple">' + esc(p.category || '待整理') + '</span><div class="tag-row">' + arr(p.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></td>' +
          '<td class="small">' + esc(projectTitle(p.project_id)) + '</td>' +
          '<td><select class="paper-state mini" data-id="' + esc(p.id) + '" aria-label="阅读状态" ' + (editable ? '' : 'disabled') + '>' + ['待读', '略读', '精读'].map(function (s) {
            return '<option ' + (rs === s ? 'selected' : '') + '>' + s + '</option>';
          }).join('') + '</select></td>' +
          '<td><div class="stars" role="group" aria-label="评分 ' + rating + ' / 5">' + [1, 2, 3, 4, 5].map(function (n) {
            return '<button type="button" class="star ' + (n <= rating ? 'on' : '') + '" ' + (editable ? 'data-action="rate-paper" data-id="' + esc(p.id) + '" data-value="' + n + '"' : 'disabled') + ' aria-label="' + n + ' 星">★</button>';
          }).join('') + '</div></td>' +
          '<td><div class="td-note" title="' + esc(noteText) + '">' + esc(noteText || '—') + '</div><div class="paper-files">' + files + '</div>' + upload + '</td>' +
          '<td>' + (editable ? '<button type="button" class="btn btn-sm paper-share" data-action="share-paper" data-id="' + esc(p.id) + '">转发</button>' + rowActions('papers', p) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    return html;
  }
  function normalizeBibDoi(raw) {
    const s = String(raw || '').trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '').replace(/[.,;]+$/, '');
    const m = s.match(/10\.\d{4,9}\/[^\s<>"'}]+/i);
    return m ? m[0] : '';
  }
  function openZoteroImport() {
    window.LabEndNote.open({
      S, esc, toast, render, closeModal, icon, showModal,
      readZotero: (text, name) => window.LabZotero.parse(text, name, parseBibliographyText)
    });
  }
  function parseBibliographyText(text, fileName, formatEntry) {
    const src = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!src) return [];
    const ext = String(fileName || '').toLowerCase();
    const mkEntry = formatEntry || function (f) {
      const title = String(f.title || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!title) return null;
      const yearMatch = String(f.year || '').match(/\b(18\d{2}|19\d{2}|20\d{2}|2100)\b/);
      const year = yearMatch ? yearMatch[1] : '';
      const doiVal = normalizeBibDoi(f.doi) || arr(f.urls).map(normalizeBibDoi).find(Boolean) || '';
      const firstUrl = arr(f.urls).map(safeUrl).find(Boolean) || (doiVal ? 'https://doi.org/' + doiVal : '');
      const tags = Array.from(new Set(arr(f.tags).flatMap(function (k) { return String(k || '').split(/[,;，；]/); }).map(function (k) { return k.trim(); }).filter(Boolean))).slice(0, 10);
      const authors = arr(f.authors).map(function (a) { return String(a || '').replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('; ').slice(0, 400);
      return {
        title: title,
        authors: authors,
        venue: String(f.venue || '').replace(/\s+/g, ' ').trim().slice(0, 200),
        year: year,
        doi: doiVal,
        abstract: String(f.abstract || '').replace(/\s+/g, ' ').trim().slice(0, 4000),
        tags: tags,
        url: firstUrl
      };
    };
    // 1. EndNote XML
    if (src.startsWith('<') || ext.endsWith('.xml')) {
      if (/<!ENTITY\b/i.test(src)) throw new Error('安全限制：不支持含外部实体的 XML 文件');
      const doc = new DOMParser().parseFromString(src, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 解析失败，请确认是从 EndNote 导出的标准 XML 文件');
      const records = Array.from(doc.getElementsByTagNameNS('*', 'record'));
      return records.map(function (node) {
        const all = function (tag) { return Array.from(node.getElementsByTagNameNS('*', tag)).map(function (el) { return (el.textContent || '').trim(); }).filter(Boolean); };
        const first = function () { for (let i = 0; i < arguments.length; i++) { const v = all(arguments[i])[0]; if (v) return v; } return ''; };
        return mkEntry({
          title: first('title'),
          authors: all('author'),
          venue: first('full-title', 'secondary-title', 'periodical-title', 'alt-title'),
          year: first('year', 'date'),
          doi: first('electronic-resource-num', 'doi'),
          abstract: first('abstract', 'notes'),
          tags: all('keyword'),
          urls: all('url')
        });
      }).filter(Boolean);
    }
    // 2. BibTeX (.bib or @article{...})
    if (ext.endsWith('.bib') || /^@[a-zA-Z]+\s*\{/m.test(src)) {
      const out = [];
      const re = /@([a-zA-Z]+)\s*\{\s*([^,\s]*)\s*,/g;
      let m;
      while ((m = re.exec(src)) !== null) {
        const type = m[1].toLowerCase();
        if (type === 'comment' || type === 'preamble' || type === 'string') continue;
        let idx = re.lastIndex, depth = 1;
        while (idx < src.length && depth > 0) {
          if (src[idx] === '{') depth++;
          else if (src[idx] === '}') depth--;
          idx++;
        }
        const body = src.slice(re.lastIndex, Math.max(re.lastIndex, idx - 1));
        const fields = {};
        let pos = 0;
        while (pos < body.length) {
          while (pos < body.length && /[\s,]/.test(body[pos])) pos++;
          const km = body.slice(pos).match(/^([a-zA-Z0-9_-]+)\s*=\s*/);
          if (!km) break;
          const key = km[1].toLowerCase();
          pos += km[0].length;
          let valStr = '';
          if (body[pos] === '{') {
            let d = 1; pos++;
            const st = pos;
            while (pos < body.length && d > 0) {
              if (body[pos] === '{') d++;
              else if (body[pos] === '}') d--;
              pos++;
            }
            valStr = body.slice(st, pos - 1);
          } else if (body[pos] === '"') {
            pos++;
            const st = pos;
            while (pos < body.length && !(body[pos] === '"' && body[pos - 1] !== '\\')) pos++;
            valStr = body.slice(st, pos);
            pos++;
          } else {
            const st = pos;
            while (pos < body.length && body[pos] !== ',' && body[pos] !== '\n') pos++;
            valStr = body.slice(st, pos).trim();
          }
          fields[key] = valStr.replace(/[{}]/g, '').trim();
        }
        const entry = mkEntry({
          title: fields.title,
          authors: (fields.author || '').split(/\s+and\s+/i),
          venue: fields.journal || fields.journaltitle || fields.booktitle || fields.publisher || '',
          year: fields.year || fields.date || '',
          doi: fields.doi || '',
          abstract: fields.abstract || '',
          tags: [fields.keywords || ''],
          urls: [fields.url || ''],
          files: (fields.file || '').split(';')
        });
        if (entry) out.push(entry);
        re.lastIndex = idx;
      }
      if (out.length) return out;
    }
    // 3. EndNote Tagged (.enw / %0 %T %A ...)
    if (/^%[0TAJD]\s+/m.test(src) || ext.endsWith('.enw') || ext.endsWith('.ciw')) {
      const out = [];
      let cur = null, lastTag = '';
      const flushEnw = function () {
        if (!cur) return;
        const first = function () { for (let i = 0; i < arguments.length; i++) { const v = (cur[arguments[i]] || [])[0]; if (v) return v; } return ''; };
        const entry = mkEntry({
          title: first('T', 'B'),
          authors: cur.A || [],
          venue: first('J', 'B', 'S', 'I'),
          year: first('D', '8'),
          doi: first('R', 'M'),
          abstract: (cur.X || cur.Z || []).join(' '),
          tags: cur.K || [],
          urls: cur.U || []
        });
        if (entry) out.push(entry);
        cur = null;
      };
      src.split(/\r\n?|\n/).forEach(function (line) {
        const tm = line.match(/^%([0-9A-Za-z~!@#$%^&*()])\s+(.*)$/);
        if (tm) {
          const tag = tm[1], valText = tm[2].trim();
          if (tag === '0') { flushEnw(); cur = {}; }
          if (!cur) cur = {};
          lastTag = tag;
          (cur[tag] || (cur[tag] = [])).push(valText);
        } else if (cur && lastTag && line.trim()) {
          const arrList = cur[lastTag];
          arrList[arrList.length - 1] += ' ' + line.trim();
        } else if (!line.trim() && cur && (cur.T || cur.A)) {
          flushEnw();
        }
      });
      flushEnw();
      if (out.length) return out;
    }
    // 4. RIS / RefMan (TY  - ... ER  -)
    const out = [];
    let item = null, lastKey = '';
    const flushRis = function () {
      if (!item) return;
      const first = function () { for (let i = 0; i < arguments.length; i++) { const v = (item[arguments[i]] || [])[0]; if (v) return v; } return ''; };
      const entry = mkEntry({
        title: first('TI', 'T1', 'CT', 'BT'),
        authors: item.AU || item.A1 || item.A2 || [],
        venue: first('JO', 'JF', 'T2', 'J2', 'JA', 'BT'),
        year: first('PY', 'Y1', 'DA', 'YR'),
        doi: first('DO', 'DI'),
        abstract: first('AB', 'N2', 'N1'),
        tags: item.KW || [],
        urls: [].concat(item.UR || [], item.L1 || [], item.L2 || [])
      });
      if (entry) out.push(entry);
      item = null;
    };
    src.split(/\r\n?|\n/).forEach(function (line) {
      const rm = line.match(/^([A-Z][A-Z0-9])\s*-\s*(.*)$/);
      if (rm) {
        const key = rm[1], valText = rm[2].trim();
        if (key === 'TY') { flushRis(); item = {}; }
        if (key === 'ER') { flushRis(); return; }
        if (!item) item = {};
        lastKey = key;
        (item[key] || (item[key] = [])).push(valText);
      } else if (item && lastKey && line.trim()) {
        const arrList = item[lastKey];
        arrList[arrList.length - 1] += ' ' + line.trim();
      }
    });
    flushRis();
    return out;
  }
  async function decodeBibFile(file) {
    if (file.size > 15 * 1024 * 1024) throw new Error('文献导出文件请控制在 15 MB 以内');
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(buf);
    if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (_) { return new TextDecoder('gb18030').decode(buf); }
  }
  function openEndnoteBatchModal() {
    showModal(
      '<div class="modal-head"><h3>' + icon('book', 18) + ' EndNote 文献批量导入</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
      '<div class="modal-body">' +
        '<div class="en-batch-drop" id="enb-drop" tabindex="0" role="button" aria-label="拖拽或点击选择 EndNote 导出文件">' +
          '<span class="enb-drop-icon">' + icon('upload', 22) + '</span>' +
          '<div class="enb-drop-title">拖拽文献导出文件到此处，或 <span class="enb-browse">点击选择文件</span></div>' +
          '<div class="enb-drop-sub">支持 <code>.ris</code> (RIS / RefMan) · <code>.enw</code> (EndNote Tagged) · <code>.xml</code> (EndNote XML) · <code>.bib</code> (BibTeX)，单次最多 500 篇</div>' +
          '<input type="file" id="enb-file" class="visually-hidden" accept=".ris,.enw,.ciw,.xml,.bib,.txt">' +
        '</div>' +
        '<div id="enb-status" class="enb-status" hidden></div>' +
        '<div id="enb-preview-wrap"></div>' +
      '</div>' +
      '<div class="modal-foot"><span id="enb-foot-info" class="small muted grow"></span><button type="button" class="btn" data-action="close-modal">取消</button>' +
      '<button type="button" class="btn btn-primary" id="enb-submit" disabled>确认批量导入</button></div>',
      { cls: 'modal-lg', focusSelector: '#enb-drop' }
    );
    const drop = document.getElementById('enb-drop'), fileInput = document.getElementById('enb-file');
    const statusEl = document.getElementById('enb-status'), wrapEl = document.getElementById('enb-preview-wrap');
    const footInfo = document.getElementById('enb-foot-info'), submitBtn = document.getElementById('enb-submit');
    let parsedRows = [], submitting = false;
    function classifyDuplicates(entries) {
      const existing = S.list('papers');
      const seenDoi = new Set(existing.map(function (p) { return normalizeBibDoi(p.doi || p.url).toLowerCase(); }).filter(Boolean));
      const seenTitle = new Set(existing.map(function (p) { return String(p.title || '').trim().toLowerCase(); }).filter(Boolean));
      return entries.slice(0, 500).map(function (entry) {
        const dKey = String(entry.doi || '').toLowerCase();
        const tKey = String(entry.title || '').trim().toLowerCase();
        const isDup = Boolean((dKey && seenDoi.has(dKey)) || (tKey && seenTitle.has(tKey)));
        if (!isDup) {
          if (dKey) seenDoi.add(dKey);
          if (tKey) seenTitle.add(tKey);
        }
        return { item: entry, duplicate: isDup, selected: !isDup };
      });
    }
    function updateSummary() {
      const selectedCount = parsedRows.filter(function (r) { return r.selected; }).length;
      const dupCount = parsedRows.filter(function (r) { return r.duplicate; }).length;
      const allCheck = document.getElementById('enb-check-all');
      if (allCheck) {
        const nonDup = parsedRows.filter(function (r) { return !r.duplicate; });
        allCheck.checked = nonDup.length > 0 && nonDup.every(function (r) { return r.selected; });
      }
      footInfo.textContent = parsedRows.length ? ('已勾选 ' + selectedCount + ' / ' + parsedRows.length + ' 篇（自动识别重复 ' + dupCount + ' 篇）') : '';
      submitBtn.disabled = submitting || selectedCount === 0;
      submitBtn.textContent = submitting ? '正在导入…' : (selectedCount ? '确认批量导入 (' + selectedCount + ' 篇)' : '确认批量导入');
    }
    function renderTable() {
      if (!parsedRows.length) { wrapEl.innerHTML = ''; updateSummary(); return; }
      const dupCount = parsedRows.filter(function (r) { return r.duplicate; }).length;
      const freshCount = parsedRows.length - dupCount;
      wrapEl.innerHTML = '<div class="enb-bar">' +
        '<label class="enb-all"><input type="checkbox" class="check" id="enb-check-all"><span>全选未重复文献（' + freshCount + ' 篇）</span></label>' +
        '<div class="badge-row"><span class="badge b-green">可导入 ' + freshCount + '</span>' + (dupCount ? '<span class="badge b-amber">已存在重复 ' + dupCount + '</span>' : '') + '</div></div>' +
        '<div class="enb-table-box"><table class="enb-table"><thead><tr><th style="width:38px"></th><th>文献标题 / 作者</th><th style="width:24%">期刊 · 年份</th><th style="width:94px">查重状态</th></tr></thead><tbody>' +
        parsedRows.map(function (r, idx) {
          const it = r.item;
          return '<tr class="' + (r.duplicate ? 'is-dup' : '') + '">' +
            '<td><input type="checkbox" class="check" data-enb-idx="' + idx + '" ' + (r.selected ? 'checked' : '') + '></td>' +
            '<td><div class="enb-row-title">' + esc(it.title) + '</div><div class="enb-row-sub">' + esc([it.authors, it.doi ? ('DOI: ' + it.doi) : ''].filter(Boolean).join(' · ') || '未注明作者') + '</div></td>' +
            '<td class="enb-row-meta">' + esc([it.venue, it.year].filter(Boolean).join(' · ') || '—') + '</td>' +
            '<td>' + (r.duplicate ? '<span class="badge b-amber">重复跳过</span>' : '<span class="badge b-green">可导入</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      updateSummary();
    }
    async function handleFile(file) {
      if (!file) return;
      statusEl.hidden = false;
      statusEl.className = 'enb-status';
      statusEl.textContent = '正在解析「' + file.name + '」…';
      try {
        const text = await decodeBibFile(file);
        const entries = parseBibliographyText(text, file.name);
        if (!entries.length) throw new Error('未能从该文件中识别出文献条目，请确认文件为 .ris / .enw / .xml / .bib 格式');
        parsedRows = classifyDuplicates(entries);
        statusEl.className = 'enb-status ok';
        statusEl.textContent = '已从「' + file.name + '」解析出 ' + parsedRows.length + ' 篇文献' + (entries.length > 500 ? '（单批截取前 500 篇）' : '') + '，系统已按 DOI 与标题自动查重。';
        renderTable();
      } catch (err) {
        parsedRows = [];
        renderTable();
        statusEl.className = 'enb-status err';
        statusEl.textContent = err.message || '解析失败，请检查文件格式';
      }
    }
    drop.addEventListener('click', function () { fileInput.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-dragover'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-dragover'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('is-dragover');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
    fileInput.addEventListener('change', function () { const f = fileInput.files && fileInput.files[0]; fileInput.value = ''; if (f) handleFile(f); });
    wrapEl.addEventListener('change', function (e) {
      const t = e.target;
      if (t.id === 'enb-check-all') {
        parsedRows.forEach(function (r) { if (!r.duplicate) r.selected = t.checked; });
        renderTable();
      } else if (t.dataset.enbIdx !== undefined) {
        const row = parsedRows[Number(t.dataset.enbIdx)];
        if (row) { row.selected = t.checked; updateSummary(); }
      }
    });
    submitBtn.addEventListener('click', async function () {
      const selected = parsedRows.filter(function (r) { return r.selected; }).map(function (r) { return r.item; });
      if (!selected.length || submitting) return;
      submitting = true; updateSummary();
      try {
        if (S.isOnline()) {
          const out = await S.request('/api/papers/batch', { method: 'POST', body: { items: selected } });
          await S.refresh();
          closeModal();
          render();
          toast('成功导入 ' + (out.importedCount || 0) + ' 篇文献' + (out.skippedCount ? '（自动跳过重复 ' + out.skippedCount + ' 篇）' : ''), 'success');
        } else {
          selected.forEach(function (it) { S.create('papers', Object.assign({ category: '待整理', read_state: '待读', rating: 0, note: it.abstract || '' }, it)); });
          closeModal();
          render();
          toast('已批量导入 ' + selected.length + ' 篇文献', 'success');
        }
      } catch (err) {
        submitting = false; updateSummary();
        toast('批量导入失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
      }
    });
  }
  function exportPapersCsv() {
    const cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    const rows = [['标题', '作者', '年份', '期刊/会议', '标签', '关联项目', '阅读状态', '评分', '链接', '笔记']].concat(S.list('papers').map(function (p) {
      return [p.title, p.authors, p.year, p.venue, arr(p.tags).join('；'), p.project_id ? projectTitle(p.project_id) : '', p.read_state, p.rating || '', p.url || '', p.note];
    }));
    // BOM 让 Excel 以 UTF-8 打开中文
    downloadText('文献库-' + today() + '.csv', '﻿' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n'), 'text/csv;charset=utf-8');
  }

  /* ---------- 视图：实验记录 ---------- */
  function viewExperiments() {
    const all = S.list('experiments').slice().sort(function (a, b) { return (b.date || b.created_at || '').localeCompare(a.date || a.created_at || ''); });
    const q = state.experimentQuery.trim().toLowerCase();
    const records = all.filter(function (r) {
      const text = [r.title, r.category, r.hypothesis, r.materials, r.procedure, r.observations, r.results, r.conclusion, r.next_steps].join(' ').toLowerCase();
      return !q || text.indexOf(q) >= 0 || projectTitle(r.project_id).toLowerCase().indexOf(q) >= 0;
    });
    let html = sectionHead('实验记录', '按项目与任务归档实验过程、观察结果和结论', addBtn('experiments', '新建记录')) +
      '<div class="toolbar"><div class="search-box wide">' + icon('search', 15) + '<input type="search" id="experiment-search" data-state="experimentQuery" placeholder="搜索实验记录、项目或结论" value="' + esc(state.experimentQuery) + '"></div><span class="small muted push">' + records.length + ' 条记录</span></div>';
    if (!records.length) return html + '<div class="card">' + empty(all.length ? '没有匹配的实验记录' : '还没有实验记录，创建一条记录来整理实验过程与结果', 'flask', all.length ? '' : addBtn('experiments', '新建记录')) + '</div>';
    html += '<div class="experiment-list">' + records.map(function (r) {
      const author = member(r.created_by);
      const editable = canEdit('experiments', r);
      const details = [
        ['实验假设 / 目的', r.hypothesis], ['材料与设备', r.materials], ['实验步骤', r.procedure],
        ['观察记录', r.observations], ['结果', r.results], ['结论', r.conclusion], ['后续计划', r.next_steps]
      ].filter(function (entry) { return entry[1]; });
      const attachments = r.attachments || [];
      return '<article class="card experiment-card" data-row-id="' + esc(r.id) + '"><div class="card-top"><div class="ct-main"><div class="badge-row">' +
        '<span class="badge b-purple">' + esc(r.category || '实验') + '</span><span class="small muted">' + fmt(r.date || r.created_at) + '</span>' +
        (r.project_id ? '<span class="badge b-blue">' + esc(projectTitle(r.project_id)) + '</span>' : '') +
        (r.task_id ? '<span class="badge b-gray">' + esc((S.find('tasks', r.task_id) || {}).title || '关联任务') + '</span>' : '') +
        '</div><h3>' + esc(r.title) + '</h3><div class="small muted">记录人：' + esc(author.name || '成员') + '</div></div>' + rowActions('experiments', r) +
        '</div>' + (details.length ? '<div class="experiment-details">' + details.map(function (entry) {
          return '<section><h4>' + esc(entry[0]) + '</h4><p>' + esc(entry[1]) + '</p></section>';
        }).join('') + '</div>' : '<div class="small muted ms-empty">可继续补充实验目的、步骤、观察和结论。</div>') +
        '<div class="experiment-attachments"><div class="spread"><h4>附件</h4>' + (S.isOnline() && editable ? '<button type="button" class="btn btn-sm" data-action="pick-experiment-files" data-input-id="exp-files-' + esc(r.id) + '">' + icon('upload', 14) + '添加附件</button>' : '') + '</div>' +
        (attachments.length ? '<div class="attachment-list">' + attachments.map(function (a) {
          return '<div class="attachment-row"><span class="attachment-icon">' + icon('file', 14) + '</span><span class="attachment-name" title="' + esc(a.name) + '">' + esc(a.name) + '</span><span class="small muted">' + formatFileSize(a.size) + '</span>' +
            iconBtn('download', '下载', 'data-action="download-experiment-file" data-experiment-id="' + esc(r.id) + '" data-attachment-id="' + esc(a.id) + '" data-filename="' + esc(a.name) + '"') +
            (S.isOnline() && editable ? iconBtn('trash', '移除', 'data-action="delete-experiment-file" data-experiment-id="' + esc(r.id) + '" data-attachment-id="' + esc(a.id) + '"', 'danger') : '') + '</div>';
        }).join('') + '</div>' : '<div class="small muted">' + (S.isOnline() ? '暂无附件' + (editable ? '，可上传 PDF、图片、表格或文档（单个不超过 10 MB）' : '') : '附件上传需要联网工作台') + '</div>') +
        (S.isOnline() && editable ? '<input class="experiment-file-input" id="exp-files-' + esc(r.id) + '" data-experiment-id="' + esc(r.id) + '" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.csv,.tsv,.txt,.docx,.xlsx">' : '') +
        '</div></article>';
    }).join('') + '</div>';
    return html;
  }
  function formatFileSize(size) {
    const bytes = Number(size) || 0;
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /* ---------- 视图：科研日历 ---------- */
  function viewCalendar() {
    const evs = S.list('events'), month = state.calMode === 'month';
    const days = [];
    let title, focusMonth = '';
    if (month) {
      const first = new Date(); first.setHours(0, 0, 0, 0); first.setDate(1); first.setMonth(first.getMonth() + state.calOffset);
      const gridStart = addDays(first, -((first.getDay() + 6) % 7));
      focusMonth = iso(first).slice(0, 7);
      for (let i = 0; i < 42; i++) days.push(iso(addDays(gridStart, i)));
      if (days[35].slice(0, 7) !== focusMonth) days.length = 35;
      title = first.getFullYear() + ' 年 ' + (first.getMonth() + 1) + ' 月';
    } else {
      const start = startOfWeek(state.calOffset);
      for (let i = 0; i < 7; i++) days.push(iso(addDays(start, i)));
      title = fmt(days[0]) + ' — ' + fmt(days[6]);
    }
    const inRange = evs.filter(function (e) { return month ? String(e.date || '').slice(0, 7) === focusMonth : days.indexOf(e.date) >= 0; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    const planned = inRange.length, done = inRange.filter(function (e) { return e.done; }).length;
    const unit = month ? '月' : '周', maxPerCell = month ? 3 : 20;
    const weekdays = ['一', '二', '三', '四', '五', '六', '日'];
    let html = sectionHead('科研日历', '双击日期即可快速添加日程；点击已有日程可编辑修改', addBtn('events', '新建日程')) +
      '<div class="card"><div class="cal-bar"><div class="flex">' + iconBtn('left', '上一' + unit, 'data-action="cal-prev"') +
      '<button type="button" class="btn btn-sm" data-action="cal-today">' + (month ? '本月' : '本周') + '</button>' + iconBtn('right', '下一' + unit, 'data-action="cal-next"') +
      '<span class="cal-title">' + title + '</span><span class="cal-dbl-hint">双击日期即可快速添加日程</span></div>' +
      '<div class="flex"><span class="small muted">计划 ' + planned + ' 项 · 完成 ' + done + ' 项</span>' +
      chips('cal-mode', [{ label: '周', value: 'week' }, { label: '月', value: 'month' }], state.calMode) + '</div></div>' +
      '<div class="cal-grid ' + (month ? 'month' : 'week') + '">' + weekdays.map(function (w) { return '<div class="cal-head">周' + w + '</div>'; }).join('') +
      days.map(function (d, i) {
        const list = evs.filter(function (e) { return e.date === d; });
        const isToday = d === today(), outside = month && d.slice(0, 7) !== focusMonth;
        return '<div class="cal-cell ' + (isToday ? 'today ' : '') + (outside ? 'outside' : '') + '" tabindex="0" role="group" data-calendar-date="' + d + '" aria-label="' + d + '，双击或按回车新建日程"><div class="cc-head"><span class="cc-num"><span class="cc-wd">周' + weekdays[i % 7] + ' </span>' + (+d.slice(8, 10)) + (isToday ? '<em>今天</em>' : '') + '</span><span class="cc-dbl-tip" aria-hidden="true">双击添加</span>' +
          '</div>' +
          list.slice(0, maxPerCell).map(function (e) {
            const cls = 'cal-ev tone-' + eventTone(e.type) + (e.done ? ' done' : '');
            const label = (e.done ? '✓ ' : '') + esc(e.title);
            return canEdit('events', e) ? '<button type="button" class="' + cls + '" title="' + esc(e.type + ' · ' + e.title) + '" data-action="edit" data-collection="events" data-id="' + esc(e.id) + '">' + label + '</button>' :
              '<div class="' + cls + '" title="' + esc(e.type + ' · ' + e.title) + '">' + label + '</div>';
          }).join('') + (list.length > maxPerCell ? '<div class="cal-more">还有 ' + (list.length - maxPerCell) + ' 项</div>' : '') + '</div>';
      }).join('') + '</div></div>';

    const weeks = [-3, -2, -1, 0];
    const inWeek = function (offset, onlyDone) {
      const s = iso(startOfWeek(offset)), e = iso(startOfWeek(offset + 1));
      return evs.filter(function (x) { return x.date >= s && x.date < e && (!onlyDone || x.done); }).length;
    };
    html += '<div class="grid g2 block-top">' +
      '<div class="card"><div class="card-head"><h3>' + (month ? '本月' : '本周') + '计划清单</h3><span class="sub">' + planned + ' 项</span></div>' +
      (inRange.length ? inRange.map(function (e) {
        const editable = canEdit('events', e);
        return '<div class="list-row" data-row-id="' + esc(e.id) + '"><input type="checkbox" class="check" data-action="toggle-event" data-id="' + esc(e.id) + '" ' + (e.done ? 'checked' : '') + ' ' + (editable ? '' : 'disabled') + ' aria-label="标记完成">' +
          '<div class="lr-main"><div class="lr-title ' + (e.done ? 'struck' : '') + '">' + esc(e.title) + '</div>' +
          '<div class="lr-sub">' + fmt(e.date) + ' · ' + esc(projectTitle(e.project_id)) + '</div></div>' +
          '<span class="badge b-' + eventTone(e.type) + '">' + esc(e.type) + '</span>' + rowActions('events', e) + '</div>';
      }).join('') : empty((month ? '本月' : '本周') + '暂无安排', 'calendar')) + '</div>' +
      '<div class="card"><div class="card-head"><h3>计划与实际完成</h3><span class="sub">近 4 周 · 日程数</span></div>' +
      Charts.slot({ type: 'bar', label: '近 4 周计划与完成的日程数', labels: weeks.map(function (o) { return o === 0 ? '本周' : weekLabel(o) + ' 周'; }), series: [
        { name: '计划', color: 'var(--chart-2)', values: weeks.map(function (o) { return inWeek(o, false); }) },
        { name: '完成', color: 'var(--chart-1)', values: weeks.map(function (o) { return inWeek(o, true); }) }
      ] }) +
      '<div class="small muted chart-note">勾选清单中的完成项，统计会实时更新。</div></div></div>';
    return html;
  }

  /* ---------- 视图：数据分析 ---------- */
  function viewAnalyses() {
    const list = S.list('analyses');
    return sectionHead('数据分析', '记录数据清洗与预处理脚本、统计分析与关键结论，便于复现', addBtn('analyses', '新建分析记录')) +
      (list.length ? '<div class="grid g2">' + list.map(function (a) {
        return '<article class="card" data-row-id="' + esc(a.id) + '"><div class="card-top"><div class="ct-main">' +
          '<div class="badge-row"><span class="badge ' + (a.tool === 'Python' ? 'b-green' : a.tool === 'Stata' ? 'b-purple' : 'b-blue') + '">' + esc(a.tool) + '</span></div>' +
          '<h3>' + esc(a.title) + '</h3>' +
          '<div class="small muted">' + esc(projectTitle(a.project_id)) + ' · ' + fmt(a.created_at) + '</div></div>' + rowActions('analyses', a) + '</div>' +
          '<div class="hr"></div>' +
          '<dl class="kv-list"><dt>数据集</dt><dd><span class="mono">' + esc(a.dataset || '—') + '</span></dd><dt>脚本</dt><dd><span class="mono">' + esc(a.script || '—') + '</span></dd></dl>' +
          (a.result ? '<div class="note-box"><span class="strong">关键结论</span>　' + esc(a.result) + '</div>' : '') + '</article>';
      }).join('') + '</div>' : '<div class="card">' + empty('暂无分析记录', 'chart', addBtn('analyses', '新建分析记录')) + '</div>');
  }

  /* ---------- 视图：可视化复盘 ---------- */
  function viewReviews() {
    const logs = S.list('logs'), tasks = S.list('tasks'), projects = S.list('projects');
    const last14 = lastNDays(14), byDay = logsByDay(14);
    const hours = byDay.reduce(function (a, list) { return a + list.reduce(function (x, l) { return x + (Number(l.hours) || 0); }, 0); }, 0);
    const tagCount = {};
    logs.forEach(function (l) { arr(l.summary && l.summary.tags).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
    const tagRank = Object.keys(tagCount).map(function (k) { return { label: k, value: tagCount[k] }; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
    const weekOffsets = [-7, -6, -5, -4, -3, -2, -1, 0];
    const weekName = function (o) { return o === 0 ? '本周' : weekLabel(o); };
    const inWeek = function (dateStr, o) { const d = String(dateStr || '').slice(0, 10); return d >= iso(startOfWeek(o)) && d < iso(startOfWeek(o + 1)); };
    const weekly = weekOffsets.map(function (o) { return logs.filter(function (l) { return inWeek(l.date, o); }).length; });
    const doneWeekly = weekOffsets.map(function (o) { return tasks.filter(function (t) { return t.status === 'done' && t.completed_at && inWeek(iso(t.completed_at), o); }).length; });

    let html = '<div class="grid g4 block">' +
      metric('近 14 天上报', logs.filter(function (l) { return last14.indexOf(l.date) >= 0; }).length, '工作记录条数', 'edit', 'blue', 'daily') +
      metric('累计投入', Math.round(hours) + ' h', '近 14 天合计时长', 'calendar', 'green', 'daily') +
      metric('已完成任务', tasks.filter(function (t) { return t.status === 'done'; }).length, '共 ' + tasks.length + ' 项任务', 'check', 'amber', 'tasks') +
      metric('文献精读', S.list('papers').filter(function (p) { return p.read_state === '精读'; }).length, '文献库 ' + S.list('papers').length + ' 篇', 'book', 'purple', 'papers') +
      '</div>';

    html += '<div class="grid g2 block">' +
      '<div class="card"><div class="card-head"><h3>近 8 周工作上报量</h3><span class="sub">每周条数</span></div>' +
      Charts.slot({ type: 'line', label: '近 8 周每周上报条数', values: weekly, labels: weekOffsets.map(weekName), tips: weekOffsets.map(function (o, i) { return (o === 0 ? '本周' : weekLabel(o) + ' 当周') + '：' + weekly[i] + ' 条上报'; }) }) + '</div>' +
      '<div class="card"><div class="card-head"><h3>任务完成量</h3><span class="sub">近 8 周 · 每周完成数</span></div>' +
      Charts.slot({ type: 'bar', label: '近 8 周每周完成任务数', labels: weekOffsets.map(weekName), series: [{ name: '完成任务', color: 'var(--st-done)', values: doneWeekly }] }) + '</div></div>';

    // 上报热力图：近 12 周，每列一周
    const heatStart = startOfWeek(-11), dayCount = {};
    logs.forEach(function (l) { dayCount[l.date] = (dayCount[l.date] || 0) + 1; });
    let heatMax = 1, heat = '';
    for (let i = 0; i < 84; i++) heatMax = Math.max(heatMax, dayCount[iso(addDays(heatStart, i))] || 0);
    for (let w = 0; w < 12; w++) {
      heat += '<div class="heat-col">';
      for (let d = 0; d < 7; d++) {
        const key = iso(addDays(heatStart, w * 7 + d)), n = dayCount[key] || 0;
        heat += key > today() ? '<i class="heat-cell future"></i>' : '<i class="heat-cell l' + (n ? Math.ceil(n / heatMax * 4) : 0) + '" data-tip="' + fmt(key) + '：' + n + ' 条上报"></i>';
      }
      heat += '</div>';
    }
    const tagMax = tagRank.length ? tagRank[0].value : 1;
    html += '<div class="grid g2 block">' +
      '<div class="card"><div class="card-head"><h3>上报热力图</h3><span class="sub">近 12 周 · 每格一天</span></div>' +
      '<div class="heat"><div class="heat-days"><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span><span>日</span></div><div class="heat-grid">' + heat + '</div></div>' +
      '<div class="heat-legend"><span>少</span><i class="heat-cell l0"></i><i class="heat-cell l1"></i><i class="heat-cell l2"></i><i class="heat-cell l3"></i><i class="heat-cell l4"></i><span>多</span></div></div>' +
      '<div class="card"><div class="card-head"><h3>工作类型分布</h3><span class="sub">按上报标签统计 · 次数</span></div>' +
      (tagRank.length ? '<div class="hbars">' + tagRank.map(function (s) {
        return '<div class="hbar" data-tip="' + esc(s.label) + '：' + s.value + ' 次"><span class="hbar-label">' + esc(s.label) + '</span><span class="hbar-track"><i style="width:' + Math.max(2, s.value / tagMax * 100).toFixed(1) + '%"></i></span><span class="hbar-value">' + s.value + '</span></div>';
      }).join('') + '</div>' : empty('经 AI 整理的上报会带上工作类型标签', 'pie')) + '</div></div>';

    html += '<div class="grid g2">' +
      '<div class="card"><div class="card-head"><h3>项目进度对比</h3><span class="sub">当前快照</span></div>' +
      (projects.length ? projects.map(function (p) {
        return '<div class="progress-row"><div class="pr-main"><div class="pr-title">' + esc(p.title) + '</div>' +
          '<div class="pr-sub">' + esc(p.kind) + ' · ' + esc(member(p.lead_id).name) + '</div></div>' +
          '<div class="pr-track">' + progressBar(p.progress) + '</div><div class="pr-num">' + (Number(p.progress) || 0) + '%</div></div>';
      }).join('') : empty('还没有项目', 'folder')) + '</div>' +
      '<div class="card">' + sectionHead('定期复盘记录', '量化进展，持续优化研究过程', addBtn('reviews', '新增复盘')) +
      (S.list('reviews').length ? S.list('reviews').map(function (r) {
        return '<div class="timeline-item" data-row-id="' + esc(r.id) + '"><span class="tl-dot"></span><div class="tl-main">' +
          '<div class="tl-head"><span class="strong">' + esc(r.period) + '</span><span class="small muted">' + fmt(r.created_at) + '</span><span class="tl-actions">' + rowActions('reviews', r) + '</span></div>' +
          '<div class="tl-body">' + esc(r.content) + '</div></div></div>';
      }).join('') : empty('暂无复盘记录', 'inbox')) + '</div></div>';
    return html;
  }

  /* ---------- 视图：成员与权限 ---------- */
  function viewMembers() {
    const workspace = S.workspace() || {}, me = AuthAdapter.current() || {};
    const invite = S.isOnline() ? '<div class="card invite block"><div><div class="strong">' + esc(workspace.name || '当前课题组') + '</div><div class="small muted">新成员注册时输入邀请码，就会进入同一个课题组。邀请码属于加入凭据，请通过可信渠道发送。</div></div>' +
      '<div class="invite-code"><span class="mono">' + esc(workspace.join_code || '—') + '</span><button type="button" class="btn btn-sm" data-action="copy-join-code">' + icon('copy', 14) + '复制</button>' +
      (S.can('manage') ? '<button type="button" class="btn btn-sm btn-ghost" data-action="rotate-join-code">更新邀请码</button>' : '') + '</div></div>' : '';
    const members = S.list('members');
    let html = sectionHead('成员与权限', S.isOnline() ? '成员通过邀请码加入课题组，PI 可停用或恢复成员账号' : '演示模式下可直接添加成员', S.isOnline() ? '' : addBtn('members', '添加成员')) + invite +
      '<div class="grid g2">' + members.map(function (m) {
        const own = S.list('projects').filter(function (p) { return p.lead_id === m.id; }).length;
        const doing = S.list('tasks').filter(function (t) { return t.assignee_id === m.id && t.status === 'doing'; }).length;
        const logs = S.list('logs').filter(function (l) { return l.author_id === m.id && diffDays(l.date) > -7 && diffDays(l.date) <= 0; }).length;
        const disabled = m.status === 'disabled', self = m.id === me.id;
        let action = '';
        if (!self && S.can('manage')) {
          action = S.isOnline() ? '<button type="button" class="btn btn-sm btn-ghost ' + (disabled ? '' : 'btn-danger') + '" data-action="member-status" data-id="' + esc(m.id) + '" data-status="' + (disabled ? 'active' : 'disabled') + '">' + (disabled ? '恢复' : '停用') + '</button>' :
            iconBtn('trash', '移除成员', 'data-action="del" data-collection="members" data-id="' + esc(m.id) + '"', 'danger');
        }
        return '<div class="card member-card ' + (disabled ? 'is-disabled' : '') + '"><div class="flex member-head">' + avatar(m, 44) +
          '<div class="lr-main"><div class="strong">' + esc(m.name) + (self ? '<span class="badge b-blue">我</span>' : '') + (m.role === 'pi' ? '<span class="badge b-purple">PI</span>' : '') + (disabled ? '<span class="badge b-gray">已停用</span>' : '') + '</div>' +
          '<div class="small muted">' + esc([m.academic_role || (m.role === 'pi' || m.role === 'member' ? '' : m.role), (m.phone || m.email)].filter(Boolean).join(' · ')) + '</div></div>' + action + '</div>' +
          '<div class="member-stats">' +
          '<div><div class="stat-num">' + own + '</div><div class="small muted">负责项目</div></div>' +
          '<div><div class="stat-num">' + doing + '</div><div class="small muted">进行中任务</div></div>' +
          '<div><div class="stat-num">' + logs + '</div><div class="small muted">近 7 天上报</div></div></div></div>';
      }).join('') + '</div>';
    return html;
  }

  /* ---------- 视图：互相催办 ---------- */
  function nudgeStatusText(status) {
    return { open: '待处理', acknowledged: '已读', done: '已完成', dismissed: '已忽略' }[status] || status || '待处理';
  }
  function nudgeStatusBadge(status) {
    const tone = { open: 'b-amber', acknowledged: 'b-blue', done: 'b-green', dismissed: 'b-gray' }[status] || 'b-gray';
    return '<span class="badge ' + tone + '">' + nudgeStatusText(status) + '</span>';
  }
  function nudgeChannels(channels) {
    return arr(channels).map(function (channel) { return { in_app: '工作台通知', email: '域名邮箱直达', sms: '短信通知' }[channel] || channel; }).join(' · ');
  }
  /* ---------- 通知与实验室邮箱 ---------- */
  const mail = { items: [], unread: 0, labEmail: '', personalEmail: '', notify: true, pending: false, loaded: false, filter: 'all', selected: null, welcomeShown: false };
  const DELIVERY = { sent: ['b-green', '✓ 邮件已发送'], queued: ['b-amber', '邮件发送中'], error: ['b-red', '邮件发送失败'] };
  function deliveryBadge(st) {
    const d = DELIVERY[st]; return d ? '<span class="badge ' + d[0] + '">' + d[1] + '</span>' : '';
  }
  function nudgeMailBadge(n) {
    const it = mail.items.filter(function (x) { return x.nudge_id === n.id && x.delivery_status; })[0];
    const st = (it && it.delivery_status) || n.email_status || n.delivery_status;
    return deliveryBadge(st) || '<span class="badge b-gray">域名邮箱通知</span>';
  }
  function mailCheckSvg(size) {
    const sz = size || 22;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10.5V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7.5"/><path d="m3 7 9 6 9-6"/><path d="m16 19 2 2 4-4"/></svg>';
  }
  function senderInitial(from) {
    const raw = String(from || '').trim().replace(/^\[[^\]]*\]\s*/, '');
    const m = raw.match(/[\u4e00-\u9fa5A-Za-z0-9]/);
    return m ? m[0].toUpperCase() : 'P';
  }
  function fmtTime(t) {
    if (!t) return '';
    const d = new Date(t); if (isNaN(d)) return String(t);
    const z = function (x) { return (x < 10 ? '0' : '') + x; };
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function applyMail(out) {
    if (!out) return;
    mail.items = Array.isArray(out.items) ? out.items : mail.items;
    mail.unread = Number(out.unreadCount) || 0;
    mail.labEmail = out.labEmail || mail.labEmail; mail.personalEmail = out.personalEmail || '';
    mail.notify = out.emailNotifyEnabled !== false; mail.pending = Boolean(out.welcomeNoticePending); mail.loaded = true;
  }
  function updateBell() {
    const b = document.getElementById('mail-btn'); if (!b) return;
    const dot = b.querySelector('.mb-badge'); if (dot) { dot.textContent = mail.unread > 99 ? '99+' : String(mail.unread); dot.hidden = !mail.unread; }
    b.setAttribute('aria-label', mail.unread ? '通知与邮箱（' + mail.unread + ' 条未读）' : '通知与邮箱');
  }
  function loadMail(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) return Promise.resolve();
    return S.request('/api/notifications').then(function (out) {
      const before = mail.unread + ':' + mail.items.length;
      applyMail(out); updateBell();
      if (state.view === 'mailbox' && !document.querySelector('#view input:focus') && before !== mail.unread + ':' + mail.items.length) render(); else if (!quiet || state.view !== 'mailbox') renderNav();
      maybeWelcome();
    }).catch(function () { /* 通知接口暂不可用时保持静默 */ });
  }
  function maybeWelcome() {
    if (mail.pending && !mail.welcomeShown && !modalOpen()) { mail.welcomeShown = true; openWelcome(); }
  }
  function openWelcome() {
    const em = mail.labEmail || (AuthAdapter.current() || {}).lab_email || '';
    showModal(
      '<div class="wm-hero">' +
        '<button type="button" class="wm-close" data-action="close-modal" title="关闭" aria-label="关闭">' + icon('close', 15) + '</button>' +
        '<div class="wm-hero-row">' +
          '<div class="wm-squircle">' + mailCheckSvg(22) + '</div>' +
          '<div class="wm-headings">' +
            '<span class="wm-eyebrow"><span class="wm-live-dot"></span>PEIFENG JI LAB · 域名邮箱已激活</span>' +
            '<h3 class="wm-title">实验室专属域名邮箱已开通</h3>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="wm-body">' +
        '<div class="wm-cred">' +
          '<div class="wm-cred-top"><span class="wm-cred-label">您的实验室邮箱</span><span class="wm-pill-active"><span class="wm-live-dot"></span>已激活</span></div>' +
          '<div class="wm-cred-main">' +
            '<code class="wm-email-code">' + esc(em) + '</code>' +
            '<button type="button" class="btn btn-sm wm-copy-btn" data-action="copy-mail" data-text="' + esc(em) + '">' + icon('copy', 13) + '<span>复制</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="wm-features">' +
          '<div class="wm-feat"><span class="wm-feat-icon">' + icon('bell', 15) + '</span><div class="wm-feat-text"><strong>催办直达邮件</strong>任务催办与截止提醒会自动发信通知</div></div>' +
          '<div class="wm-feat"><span class="wm-feat-icon">' + icon('inbox', 15) + '</span><div class="wm-feat-text"><strong>支持外部收信</strong>发往该邮箱的外部邮件将直接收入工作台收件箱</div></div>' +
        '</div>' +
        '<div class="wm-fwd">' +
          '<div class="wm-fwd-head"><label for="welcome-personal" class="wm-fwd-title">同步转发到个人常用邮箱</label><span class="wm-fwd-opt">可选</span></div>' +
          '<input type="email" id="welcome-personal" class="wm-fwd-input" placeholder="输入 PKU / QQ / Gmail 等常用邮箱，催办邮件同步抄送" value="' + esc(mail.personalEmail) + '" autocomplete="email">' +
          '<div class="wm-fwd-caption">随时可在左侧导航「通知与邮箱」中绑定或修改转发地址。</div>' +
        '</div>' +
      '</div>' +
      '<div class="wm-foot">' +
        '<button type="button" class="btn wm-foot-btn" data-action="welcome-go">前往通知与邮箱</button>' +
        '<button type="button" class="btn btn-primary wm-foot-btn" data-action="welcome-ack">我知道了，进入工作台</button>' +
      '</div>',
      { cls: 'modal-welcome', focusSelector: '[data-action="welcome-ack"]' }
    );
  }
  function ackWelcome(goMail) {
    const pe = val('welcome-personal').trim();
    const body = pe ? { personalEmail: pe } : {};
    S.request('/api/me/welcome-ack', { method: 'POST', body: body }).then(function () {
      mail.pending = false; if (pe) mail.personalEmail = pe;
      closeModal(); toast('已确认，欢迎进入课题组工作台', 'success');
      if (goMail) setView('mailbox'); else render();
    }).catch(function (err) { toast('保存失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
  }
  function mailFiltered() {
    return mail.items.filter(function (x) {
      if (mail.filter === 'unread') return !x.read_at;
      if (mail.filter === 'nudge') return x.type === 'nudge' || x.type === 'protocol_request' || x.type === 'protocol_access' || x.type === 'meeting_request' || x.type === 'meeting_access' || Boolean(x.meeting_request_id);
      if (mail.filter === 'mail') return x.type === 'inbound' || x.type === 'welcome';
      return true;
    });
  }
  const MAIL_TYPE = {
    nudge: ['b-amber', '催办提醒'],
    protocol_request: ['b-pku', '权限申请'],
    protocol_access: ['b-pku', 'Protocol 审批'],
    meeting_request: ['b-pku', '组会 PPT 审批'],
    meeting_access: ['b-pku', '组会 PPT 审批'],
    welcome: ['b-blue', '系统通知'],
    inbound: ['b-green', '实验室邮件']
  };
  function findMeetingRequestById(reqId, meetingId) {
    const pool = hub.meetingRequests.length ? hub.meetingRequests : S.list('meeting_requests');
    if (reqId) {
      const byId = arr(pool).find(function (r) { return r.id === reqId; });
      if (byId) return byId;
    }
    if (meetingId) {
      return arr(pool).find(function (r) { return r.meeting_id === meetingId && r.status === 'pending'; }) || null;
    }
    return null;
  }
  function findPendingProtoRequest(reqId) {
    if (!reqId) return null;
    const me = AuthAdapter.current() || {};
    const req = S.list('protocol_access_requests').find(function (r) { return r.id === reqId; });
    if (!req || req.status !== 'pending') return null;
    const canAct = (req.owner_id === me.id && !req.owner_approved_at) || (S.can('manage') && !req.pi_approved_at);
    return canAct ? req : null;
  }
  async function decideMeetingRequest(reqId, decision, btnEl) {
    if (!reqId) return;
    if (btnEl) btnEl.disabled = true;
    try {
      const act = decision === 'approve' ? 'approve' : 'reject';
      await S.request('/api/meeting-requests/' + encodeURIComponent(reqId) + '/' + act, { method: 'POST', body: {} });
      await Promise.allSettled([loadMeetings(true), loadMeetingRequests(true), loadMail(true), S.refresh ? S.refresh() : Promise.resolve()]);
      render();
      toast(decision === 'approve' ? '已批准组会 PPT 下载权限' : '已拒绝该下载申请', 'success');
    } catch (err) {
      if (btnEl) btnEl.disabled = false;
      toast('审批操作失败：' + (err && err.message ? err.message : '请重试'), 'error');
    }
  }
  function viewMailbox() {
    const me = AuthAdapter.current() || {};
    const em = mail.labEmail || me.lab_email || '';
    const list = mailFiltered();
    const sel = list.filter(function (x) { return x.id === mail.selected; })[0] || null;
    const pill = function (v, label) {
      const badgeHtml = v === 'unread' && mail.unread ? '<span class="mail-chip-badge">' + mail.unread + '</span>' : '';
      return '<button type="button" class="chip ' + (mail.filter === v ? 'active' : '') + '" aria-pressed="' + (mail.filter === v) + '" data-action="mail-filter" data-value="' + v + '">' + label + badgeHtml + '</button>';
    };
    let html = '<div class="card mail-id-bar">' +
      '<div class="mib-left">' +
        '<div class="mib-squircle">' + mailCheckSvg(20) + '</div>' +
        '<div class="mib-main">' +
          '<div class="mib-eyebrow-row"><span class="mib-caption">实验室专属域名邮箱</span>' + (em ? '<span class="wm-pill-active"><span class="wm-live-dot"></span>已激活</span>' : '') + '</div>' +
          '<div class="mib-controls-row">' +
            '<code class="mib-email">' + (em ? esc(em) : '尚未开通') + '</code>' +
            (em ? '<button type="button" class="btn btn-sm wm-copy-btn" data-action="copy-mail" data-text="' + esc(em) + '">' + icon('copy', 13) + '<span>复制</span></button>' : '') +
            '<span class="mib-divider" aria-hidden="true"></span>' +
            '<label class="switch mib-inline-switch"><input type="checkbox" data-action="mail-notify" ' + (mail.notify ? 'checked' : '') + '><span class="sw-track"></span><span class="mib-sw-label">邮件通知</span></label>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mib-right">' +
        '<label for="mail-personal" class="mib-caption">同步转发至个人常用邮箱</label>' +
        '<div class="mib-fwd-box">' +
          '<input type="email" id="mail-personal" class="mib-fwd-input" placeholder="QQ / PKU / 163 / Gmail 常用邮箱" value="' + esc(mail.personalEmail) + '">' +
          '<button type="button" class="btn btn-primary mib-save-btn" data-action="mail-save">保存</button>' +
        '</div>' +
      '</div>' +
    '</div>';

    html += '<div class="mail-toolbar">' +
      '<div class="chips mail-filters">' + pill('all', '全部') + pill('unread', '未读') + pill('nudge', '催办与审批') + pill('mail', '实验室邮件') + '</div>' +
      '<button type="button" class="btn btn-sm mail-readall" data-action="mail-readall" ' + (mail.unread ? '' : 'disabled') + '>' + icon('ok', 14) + '全部标为已读</button>' +
    '</div>';

    if (!mail.loaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载收件箱…</div></div>';

    html += '<div class="mail-layout">' +
      '<div class="mail-list-panel">' +
        '<div class="ml-header"><span>收件箱</span><span>' + (mail.unread ? mail.unread + ' 封未读 · 共 ' + list.length + ' 封' : '共 ' + list.length + ' 封') + '</span></div>' +
        (list.length ? '<div class="mail-list">' + list.map(function (x) {
          const t = MAIL_TYPE[x.type] || ['b-gray', '通知'];
          const unread = !x.read_at;
          const active = x.id === mail.selected;
          const snippet = String(x.body || '').replace(/\s+/g, ' ').trim();
          return '<button type="button" class="mail-item' + (unread ? ' unread' : '') + (active ? ' active' : '') + '" data-action="mail-open" data-id="' + esc(x.id) + '">' +
            '<div class="mi-head">' +
              (unread ? '<span class="mi-unread-dot" aria-label="未读"></span>' : '') +
              '<span class="mi-sender">' + esc(x.from || 'Peifeng Ji Lab') + '</span>' +
              '<span class="mi-time">' + esc(fmtTime(x.created_at)) + '</span>' +
            '</div>' +
            '<div class="mi-subject">' + esc(x.title || '(无主题)') + '</div>' +
            '<div class="mi-snippet">' + esc(snippet || '无正文预览') + '</div>' +
            '<div class="mi-tags"><span class="badge ' + t[0] + '">' + t[1] + '</span>' + deliveryBadge(x.delivery_status) + '</div>' +
          '</button>';
        }).join('') + '</div>' : '<div class="ml-empty">' + empty('当前筛选下暂无通知或邮件', 'inbox') + '</div>') +
      '</div>';

    html += '<div class="mail-reader-panel">' + (sel ? (function () {
      const t = MAIL_TYPE[sel.type] || ['b-gray', '通知'];
      const fromName = sel.from || 'Peifeng Ji Lab';
      const hasNudgeJump = Boolean(sel.nudge_id || sel.type === 'nudge');
      const hasProtoJump = Boolean(sel.protocol_id || sel.type === 'protocol_access' || sel.type === 'protocol_request');
      const hasMeetingJump = Boolean(sel.meeting_id || sel.meeting_request_id || sel.type === 'meeting_request' || sel.type === 'meeting_access');
      const mtReqId = sel.meeting_request_id || '';
      const mtReq = mtReqId ? findMeetingRequestById(mtReqId, sel.meeting_id) : null;
      const canInlineApproveMeeting = Boolean(mtReqId && sel.requester_id !== me.id && (mtReq ? (mtReq.status === 'pending' && (isPIUser() || mtReq.owner_id === me.id)) : (isPIUser() || sel.type === 'meeting_request')));
      const protoReq = findPendingProtoRequest(sel.request_id || sel.protocol_request_id);
      const hasAnyFoot = Boolean(hasNudgeJump || hasProtoJump || hasMeetingJump || canInlineApproveMeeting || (mtReq && mtReq.status !== 'pending') || protoReq);
      return '<div class="mr-top"><div class="badge-row"><span class="badge ' + t[0] + '">' + t[1] + '</span>' + deliveryBadge(sel.delivery_status) + '</div><span class="mr-time">' + esc(fmtTime(sel.created_at)) + '</span></div>' +
        '<h2 class="mr-subject">' + esc(sel.title || '(无主题)') + '</h2>' +
        '<div class="mr-meta-box">' +
          '<span class="mr-avatar" aria-hidden="true">' + esc(senderInitial(fromName)) + '</span>' +
          '<div class="mr-meta-text">' +
            '<div class="mr-from"><strong>' + esc(fromName) + '</strong></div>' +
            '<div class="mr-to">收件至 <code>' + esc(em || '工作台收件箱') + '</code>' + (mail.personalEmail && sel.delivery_status === 'sent' ? ' · 同步转发 <code>' + esc(mail.personalEmail) + '</code>' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mail-body">' + esc(sel.body || '') + '</div>' +
        (hasAnyFoot ? '<div class="mr-foot">' +
          (canInlineApproveMeeting ? '<button type="button" class="btn btn-sm btn-sage" data-action="mt-req-approve" data-req-id="' + esc(mtReqId) + '">' + icon('ok', 14) + '批准下载</button><button type="button" class="btn btn-sm btn-danger" data-action="mt-req-reject" data-req-id="' + esc(mtReqId) + '">拒绝</button>' :
            (mtReq && mtReq.status !== 'pending' ? '<span class="badge ' + (mtReq.status === 'approved' ? 'b-green' : 'b-gray') + '">' + (mtReq.status === 'approved' ? '✓ 已批准下载' : '已拒绝申请') + '</span>' : '')) +
          (protoReq ? '<button type="button" class="btn btn-sm btn-sage" data-action="protocol-approve" data-id="' + esc(protoReq.id) + '">' + icon('ok', 14) + '同意下载</button><button type="button" class="btn btn-sm btn-danger" data-action="protocol-deny" data-id="' + esc(protoReq.id) + '">拒绝</button>' : '') +
          (hasMeetingJump ? '<button type="button" class="btn btn-sm ' + (canInlineApproveMeeting ? 'btn-ghost' : 'btn-primary') + '" data-action="nav" data-view="meetings">前往组会 PPT' + icon('arrow', 13) + '</button>' : '') +
          (hasProtoJump ? '<button type="button" class="btn btn-sm ' + ((hasNudgeJump || hasMeetingJump || protoReq) ? 'btn-ghost' : 'btn-primary') + '" data-action="nav" data-view="protocols">前往课题组 Protocol' + icon('arrow', 13) + '</button>' : '') +
          (hasNudgeJump ? '<button type="button" class="btn btn-sm ' + ((hasProtoJump || hasMeetingJump) ? 'btn-ghost' : 'btn-primary') + '" data-action="nav" data-view="nudges">前往互相催办' + icon('arrow', 13) + '</button>' : '') +
        '</div>' : '');
    })() : '<div class="mr-empty">' +
      '<div class="mr-empty-icon">' + mailCheckSvg(22) + '</div>' +
      '<div class="mr-empty-title">选择一封邮件或通知阅读</div>' +
      '<div class="mr-empty-sub">组内任务催办、组会 PPT 与 Protocol 权限审批（同时支持邮件内一键批准）及外部发往 <code>' + esc(em || '@pfjilab.org') + '</code> 的邮件都会收入此处。</div>' +
    '</div>') + '</div></div>';

    return html;
  }
  function mailClick(a, el) {
    if (a === 'copy-mail') {
      const text = el.dataset.text || '';
      const done = function () {
        const sp = el.querySelector('span');
        el.classList.add('is-copied');
        if (sp) sp.textContent = '已复制 ✓';
        setTimeout(function () { el.classList.remove('is-copied'); if (sp) sp.textContent = '复制'; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { toast('复制失败，请手动复制', 'error'); });
      else { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (_) { toast('复制失败，请手动复制', 'error'); } ta.remove(); }
      return true;
    }
    if (a === 'open-mailbox') { setView('mailbox'); return true; }
    if (a === 'welcome-ack') { ackWelcome(false); return true; }
    if (a === 'welcome-go') { ackWelcome(true); return true; }
    if (a === 'mail-filter') { mail.filter = el.dataset.value; render(); return true; }
    if (a === 'mail-open') {
      const id = el.dataset.id, it = mail.items.filter(function (x) { return x.id === id; })[0];
      mail.selected = id;
      if (it && !it.read_at) {
        it.read_at = new Date().toISOString(); mail.unread = Math.max(0, mail.unread - 1); updateBell();
        S.request('/api/notifications/' + encodeURIComponent(id) + '/read', { method: 'POST', body: {} }).catch(function () { it.read_at = null; mail.unread++; updateBell(); render(); });
      }
      render();
      if (window.innerWidth <= 820) {
        setTimeout(function () { const r = document.querySelector('.mail-reader-panel'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
      }
      return true;
    }
    if (a === 'mail-readall') {
      S.request('/api/notifications/read-all', { method: 'POST', body: {} }).then(function () {
        const now = new Date().toISOString(); mail.items.forEach(function (x) { if (!x.read_at) x.read_at = now; }); mail.unread = 0; updateBell(); render(); toast('已全部标为已读', 'success');
      }).catch(function (err) { toast('操作失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      return true;
    }
    if (a === 'mail-save') {
      const nextEmail = val('mail-personal').trim();
      S.request('/api/me/mail-settings', { method: 'PATCH', body: { personalEmail: nextEmail } }).then(function () {
        mail.personalEmail = nextEmail; toast(nextEmail ? '个人转发邮箱已保存' : '已清除个人转发邮箱', 'success'); render();
      }).catch(function (err) { toast('保存失败：' + (err && err.message ? err.message : '请检查邮箱格式'), 'error'); });
      return true;
    }
    if (a === 'mail-notify') {
      const on = el.checked;
      S.request('/api/me/mail-settings', { method: 'PATCH', body: { emailNotifyEnabled: on } }).then(function () { mail.notify = on; toast(on ? '邮件通知已开启' : '邮件通知已关闭', 'success'); })
        .catch(function (err) { el.checked = !on; toast('保存失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      return true;
    }
    return false;
  }

  function viewNudges() {
    const me = AuthAdapter.current() || {};
    const all = S.list('nudges').slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    const incoming = all.filter(function (n) { return n.recipient_id === me.id; });
    const outgoing = all.filter(function (n) { return n.created_by === me.id; });
    const card = function (n, received) {
      const sender = member(n.created_by), recipient = member(n.recipient_id), task = n.task_id ? S.find('tasks', n.task_id) : null;
      const contact = received ? sender : recipient;
      const canReceive = received && n.status !== 'done' && n.status !== 'dismissed';
      const canCancel = !received && n.status === 'open';
      const mtReq = n.meeting_request_id ? findMeetingRequestById(n.meeting_request_id, n.meeting_id) : null;
      const showInlineMeetingApprove = Boolean(canReceive && n.meeting_request_id && (!mtReq || mtReq.status === 'pending'));
      const protoReq = canReceive && n.protocol_request_id ? findPendingProtoRequest(n.protocol_request_id) : null;
      return '<article class="card nudge-card ' + (n.status === 'open' ? 'nudge-open' : '') + '" data-row-id="' + esc(n.id) + '">' +
        '<div class="card-top"><div class="ct-main"><div class="badge-row">' +
        (n.protocol_request_id ? '<span class="badge b-pku">Protocol 审批催办</span>' : '') +
        (n.meeting_request_id ? '<span class="badge b-pku">组会 PPT 审批催办</span>' : '') +
        nudgeStatusBadge(n.status) + priorityBadge(n.priority) + (n.due_date ? '<span class="small muted">截止 ' + fmt(n.due_date) + '</span>' : '') + '</div>' +
        '<h3>' + esc(n.message || '未填写内容') + '</h3><div class="small muted">' + (received ? '来自 ' + esc(sender.name) : '发给 ' + esc(recipient.name)) + ' · ' + fmt(n.created_at) + '</div></div>' +
        (canCancel ? iconBtn('trash', '撤回催办', 'data-action="del" data-collection="nudges" data-id="' + esc(n.id) + '"', 'danger') : '') + '</div>' +
        '<div class="nudge-meta">' + nudgeMailBadge(n) +
        (n.meeting_title ? '<span>组会 PPT：' + esc(n.meeting_title) + '</span>' : '') +
        (n.protocol_title ? '<span>Protocol：' + esc(n.protocol_title) + '</span>' : '') +
        (n.project_id ? '<span>项目：' + esc(projectTitle(n.project_id)) + '</span>' : '') + (task ? '<span>任务：' + esc(task.title) + '</span>' : '') + (nudgeChannels(n.channels) ? '<span>' + esc(nudgeChannels(n.channels)) + '</span>' : '') +
        (contact.email || contact.phone ? '<span class="nudge-contact">' + (contact.email ? '<a href="' + esc('mailto:' + contact.email) + '">发邮件</a>' : '') + (contact.phone ? '<a href="' + esc('sms:' + contact.phone) + '">发短信</a><a href="' + esc('tel:' + contact.phone) + '">打电话</a>' : '') + '</span>' : '') + '</div>' +
        (canReceive ? '<div class="form-actions nudge-actions">' +
          (showInlineMeetingApprove ? '<button type="button" class="btn btn-sm btn-sage" data-action="mt-req-approve" data-req-id="' + esc(n.meeting_request_id) + '">' + icon('ok', 14) + '批准下载</button><button type="button" class="btn btn-sm btn-danger" data-action="mt-req-reject" data-req-id="' + esc(n.meeting_request_id) + '">拒绝</button>' : '') +
          (protoReq ? '<button type="button" class="btn btn-sm btn-sage" data-action="protocol-approve" data-id="' + esc(protoReq.id) + '">' + icon('ok', 14) + '同意下载</button><button type="button" class="btn btn-sm btn-danger" data-action="protocol-deny" data-id="' + esc(protoReq.id) + '">拒绝</button>' : '') +
          '<button type="button" class="btn btn-sm" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="acknowledged">标记已读</button><button type="button" class="btn btn-sm btn-primary" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="done">已处理</button><button type="button" class="btn btn-sm btn-ghost" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="dismissed">忽略</button>' +
        '</div>' : '') +
        '</article>';
    };
    let html = sectionHead('互相催办', '针对科研任务或 Protocol 权限发起提醒，支持工作台实时通知与实验室域名邮箱自动发信。', addBtn('nudges', '发起催办'));
    html += '<div class="mail-hint-banner"><span class="mhb-icon">' + mailCheckSvg(17) + '</span><div class="mhb-text"><strong>域名邮箱实时通知已启用</strong><span>发起催办后，系统会自动发信至对方 <code>@pfjilab.org</code> 专属邮箱（并抄送其绑定的个人常用邮箱），同时同步到「通知与邮箱」收件箱。</span></div></div>';
    html += '<div class="grid g2 nudge-columns"><div><div class="subhead"><h3>收到的催办</h3><span class="small muted">' + incoming.filter(function (n) { return n.status === 'open'; }).length + ' 条待处理</span></div>' +
      (incoming.length ? incoming.map(function (n) { return card(n, true); }).join('') : '<div class="card">' + empty('暂时没有收到催办', 'bell') + '</div>') + '</div>';
    html += '<div><div class="subhead"><h3>我发出的催办</h3><span class="small muted">' + outgoing.length + ' 条</span></div>' +
      (outgoing.length ? outgoing.map(function (n) { return card(n, false); }).join('') : '<div class="card">' + empty('还没有发起催办', 'bell', addBtn('nudges', '发起催办')) + '</div>') + '</div></div>';
    return html;
  }

  /* ---------- 视图：课题组 Protocol（锁定保护 + 邮件/网页审批 + 本地 .md 导出） ---------- */
  function formatProtocolMarkdown(p, rawContent) {
    const owner = member(p.owner_id || p.created_by);
    const ownerName = p.owner_name || (owner && owner.name) || '课题组成员';
    const lines = [
      '# ' + (p.title || '课题组 Protocol'),
      '',
      '- **分类**：' + (p.category || '标准实验流程'),
      '- **版本**：v' + (p.version || 1),
      '- **状态**：' + (p.status === 'archived' ? '已归档' : '生效中'),
      '- **创建者**：' + ownerName,
      '- **适用范围**：' + (p.purpose || '未填写'),
      '- **更新时间**：' + String(p.updated_at || p.created_at || today()).slice(0, 10),
      '',
      '---',
      ''
    ];
    if (p.summary) {
      lines.push('> ' + p.summary, '');
    }
    lines.push('## 详细步骤与正文', '', String(rawContent != null ? rawContent : (p.content || '暂无文字内容')).trim(), '');
    return lines.join('\n');
  }
  function safeMdFilename(title) {
    return (String(title || 'Protocol').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'Protocol') + '.md';
  }
  function viewProtocols() {
    const me = S.currentUser() || {}, mine = S.list('protocols').slice().sort(function (a, b) { return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || '')); });
    const catalog = S.list('protocol_catalog').filter(function (p) { return !mine.some(function (own) { return own.id === p.id; }); });
    const requests = S.list('protocol_access_requests'), manage = S.can('manage');
    let html = sectionHead('课题组 Protocol', '创建者与 PI 可直接查阅并下载 .md 文档；申请他人 Protocol 后将发邮件通知创建者与 PI，对方可在网页或邮件中直接批准。', addBtn('protocols', '新建 Protocol'));
    const filesFor = function (protocol, editable) {
      const files = arr(protocol.attachments).map(function (file) {
        return '<button type="button" class="paper-file-link" data-action="download-protocol-file" data-id="' + esc(protocol.id) + '" data-file-id="' + esc(file.id) + '" data-filename="' + esc(file.name) + '">' + icon('download', 12) + esc(file.name) + '</button>' +
          (editable ? '<button type="button" class="icon-btn sm" data-action="delete-protocol-file" data-id="' + esc(protocol.id) + '" data-file-id="' + esc(file.id) + '" title="移除附件" aria-label="移除附件">' + icon('close', 12) + '</button>' : '');
      }).join('');
      const upload = editable && S.isOnline() ? '<div class="protocol-upload-row"><button type="button" class="btn btn-sm" data-action="pick-protocol-file" data-input-id="protocol-file-' + esc(protocol.id) + '">' + icon('upload', 12) + '上传附件</button><input type="file" id="protocol-file-' + esc(protocol.id) + '" class="visually-hidden protocol-file-input" data-id="' + esc(protocol.id) + '" accept=".pdf,.docx,.xlsx,.txt,.csv,.tsv"></div>' : '';
      return '<div class="paper-files">' + files + '</div>' + upload;
    };
    const approvalQueue = requests.filter(function (request) {
      return request.status === 'pending' && (manage || request.owner_id === me.id);
    });
    if (approvalQueue.length) html += '<div class="card proto-approval-card"><h3>待我审批的 Protocol 下载申请 (' + approvalQueue.length + ')</h3><div class="stack-sm">' + approvalQueue.map(function (request) {
      const isOwner = request.owner_id === me.id, isPI = manage;
      const canApprove = (isOwner && !request.owner_approved_at) || (isPI && !request.pi_approved_at);
      return '<div class="protocol-request-row"><div><strong>' + esc(request.protocol_title || 'Protocol') + '</strong><div class="small muted">' + esc(request.requester_name || '成员') + ' 申请查阅与下载 · ' + (request.owner_approved_at ? '上传者已同意' : '等待上传者') + ' · ' + (request.pi_approved_at ? 'PI 已同意' : '等待 PI') + '</div></div>' +
        (canApprove ? '<div class="form-actions wrap"><button type="button" class="btn btn-sm btn-sage" data-action="protocol-approve" data-id="' + esc(request.id) + '">' + icon('ok', 13) + '同意下载</button><button type="button" class="btn btn-sm btn-danger" data-action="protocol-deny" data-id="' + esc(request.id) + '">拒绝</button></div>' : '<span class="badge b-green">✓ 已同意</span>') + '</div>';
    }).join('') + '</div></div>';
    html += '<h2 class="subhead">我的 Protocol' + (manage ? ' 与全组内容' : '') + '</h2>';
    html += mine.length ? '<div class="grid g2 protocol-grid">' + mine.map(function (p) {
      const editable = canEdit('protocols', p), owner = member(p.owner_id || p.created_by);
      const locked = Boolean(p.locked);
      return '<article class="card protocol-card' + (locked ? ' is-locked' : '') + '" data-row-id="' + esc(p.id) + '"><div class="card-top"><div class="ct-main"><div class="badge-row"><span class="badge ' + (p.status === 'archived' ? 'b-gray' : 'b-green') + '">' + (p.status === 'archived' ? '已归档' : '生效中') + '</span><span class="small muted">v' + esc(p.version || 1) + '</span>' + (locked ? '<span class="proto-lock-pill">' + icon('lock', 12) + '受权限保护</span>' : '<span class="badge b-pku">可查阅下载</span>') + '</div><h3>' + esc(p.title) + '</h3><div class="small muted">' + esc(p.purpose || '未填写适用范围') + ' · 创建者 ' + esc(owner && owner.name || '成员') + '</div></div>' + (editable ? rowActions('protocols', p) : '') + '</div>' +
        (!locked
          ? '<div class="protocol-content">' + esc(p.content || '暂无文字内容') + '</div>' + filesFor(p, editable) +
            '<div class="protocol-card-foot"><span class="small muted">最近更新：' + fmt(p.updated_at || p.created_at) + '</span>' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="export-protocol-md" data-id="' + esc(p.id) + '">' + icon('download', 13) + '下载 (.md)</button></div>'
          : '<div class="proto-lock-box"><div class="proto-lock-note">' + icon('lock', 14) + '<span>提交后将发邮件通知创建者与 PI，对方可在网页或邮件中直接批准。</span></div></div>') +
      '</article>';
    }).join('') + '</div>' : '<div class="card">' + empty('你还没有上传 Protocol', 'file', addBtn('protocols', '新建 Protocol')) + '</div>';
    if (!manage) {
      html += '<h2 class="subhead">其他成员的 Protocol 目录</h2>';
      html += catalog.length ? '<div class="grid g2 protocol-grid">' + catalog.map(function (p) {
        const request = requests.filter(function (r) { return r.protocol_id === p.id; }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); })[0];
        const approved = Boolean(request && request.status === 'approved');
        const waiting = Boolean(request && request.status === 'pending');
        const attachments = approved ? filesFor(p, false) : '';
        return '<article class="card protocol-card protocol-catalog-card' + (!approved ? ' is-locked' : '') + '"><div class="badge-row">' +
          (approved ? '<span class="badge b-green">✓ 已获授权可下载</span>' : '<span class="proto-lock-pill">' + icon('lock', 12) + '仅创建者与 PI 可直接下载</span>') +
          '<span class="small muted">v' + esc(p.version || 1) + '</span></div><h3>' + esc(p.title) + '</h3><p class="small muted">' + esc(p.purpose || '未填写适用范围') + ' · 创建者 ' + esc(p.owner_name || (member(p.owner_id) || {}).name || '成员') + '</p>' +
          (approved
            ? attachments + '<div class="protocol-catalog-actions"><span class="small muted">已通过审批</span><button type="button" class="btn btn-sm btn-primary" data-action="export-protocol-md-remote" data-id="' + esc(p.id) + '">' + icon('download', 13) + '下载 (.md)</button></div>'
            : '<div class="proto-lock-box">' +
                (p.summary ? '<div class="proto-lock-summary">' + esc(p.summary) + '</div>' : '') +
                '<div class="proto-lock-note">' + icon('lock', 14) + '<span>提交申请后将发邮件通知创建者与 PI，对方可在网页或邮件中直接批准。</span></div>' +
                '<div class="proto-lock-cta">' +
                  (waiting
                    ? '<span class="badge b-amber">审批中 · 等待创建者与 PI 批准</span>'
                    : '<button type="button" class="btn btn-sm" data-action="request-protocol" data-id="' + esc(p.id) + '">' + icon('lock', 13) + '申请查阅与下载</button>') +
                '</div>' +
              '</div>') +
        '</article>';
      }).join('') + '</div>' : '<div class="card"><div class="small muted">其他成员暂未上传 Protocol。</div></div>';
    }
    return html;
  }

  /* ---------- 模块 A：规章制度 (#/rules) ---------- */
  const RULE_CATEGORIES = ['实验室安全', '日常考勤与请假', '仪器与试剂管理', '数据与代码规范', '财务与报销', '通用制度'];
  const RULE_PRESETS = [
    {
      label: '实验室安全准入',
      title: '实验室安全准入与危化品操作规范',
      category: '实验室安全',
      version: '1.0',
      pinned: true,
      must_read: true,
      content: '一、安全准入要求\n1. 新入组成员须完成学校与院系实验室安全培训并通过考核后，方可申请门禁及实验台位权限。\n2. 进入湿实验区必须规范穿戴实验服、护目镜及防护手套，严禁在实验区内饮食或存放个人食物。\n\n二、危化品与生物安全\n1. 易燃易爆、剧毒及管制类试剂严格执行「双人双锁、领用登记」制度，用毕立即归位。\n2. 有机废液、医疗锐器与生物垃圾须分类投入指定回收桶，严禁混放或直排下水道。\n\n三、夜间与离场检查\n1. 开展过夜反应或高温高压实验须提前报备并在仪器旁张贴运行说明卡（注明负责人及联系电话）。\n2. 最后离开实验室的成员须确认水、电、气、门窗及超净台紫外灯状态安全。'
    },
    {
      label: '日常考勤与组会',
      title: '课题组日常考勤、学术组会与请假制度',
      category: '日常考勤与请假',
      version: '1.0',
      pinned: true,
      must_read: true,
      content: '一、日常科研作息\n1. 鼓励规律作息与专注科研，工作日核心协作时段保持组内沟通顺畅，每日或每周按时在工作台完成科研进展上报。\n\n二、组会与学术汇报\n1. 全体成员按时参加每周固定学术组会；轮值汇报人请提前在工作台「组会 PPT」模块归档汇报幻灯片或 PDF。\n2. 文献精读与课题进展汇报应突出科学问题、关键数据质控与下一步验证计划。\n\n三、请假与外出报备\n1. 因病、因事或外出参加学术会议无法到岗/参会者，请至少提前 1 天向 PI 说明并安排好在研实验交接。'
    },
    {
      label: '数据与代码归档',
      title: '原始测序数据、实验记录与分析代码归档规范',
      category: '数据与代码规范',
      version: '1.0',
      pinned: false,
      must_read: true,
      content: '一、原始数据管理\n1. 所有高通量测序原始数据（FASTQ/BAM）、显微成像原图及质谱原始文件须在产出 7 日内备份至课题组存储服务器指定课题目录，严禁仅保存在个人笔记本电脑。\n2. 目录命名统一采用「YYYYMMDD_项目简称_样本批次_负责人」格式，并附带 README 与样本元数据表。\n\n二、代码复现与论文归档\n1. 论文投稿及发表前，所有统计与生信分析脚本须整理至组内代码仓库，确保环境配置（conda/renv/docker）与图表生成一键可复现。\n2. 毕业或离组前须完成实验记录本、样本库存清单、电子数据与代码资产的完整交接。'
    },
    {
      label: '采购与财务报销',
      title: '试剂耗材申购与科研财务报销细则',
      category: '财务与报销',
      version: '1.0',
      pinned: false,
      must_read: false,
      content: '一、试剂与耗材申购\n1. 申购前请先核查组内公共库存，避免重复购买；大额试剂或定制芯片需提前与 PI 沟通确认预算科目。\n2. 到货后及时验货入库，做好冻存位置与批号登记。\n\n二、发票与报销规范\n1. 增值税发票抬头、纳税人识别号须严格按学校财务处标准开具，并附正规采购清单、订单截图及支付凭证。\n2. 每月集中提交当月报销单据，跨学期票据请勿积压以免逾期失效。'
    }
  ];

  function viewRules() {
    const canManage = canManageLab() || hub.rulesCanManage;
    const all = hub.rules.slice().sort(function (a, b) {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
    });
    const q = state.ruleQuery.trim().toLowerCase();
    const list = all.filter(function (r) {
      const okCat = state.ruleCategory === '全部' || r.category === state.ruleCategory;
      const okQ = !q || (String(r.title || '') + ' ' + String(r.category || '') + ' ' + String(r.content || '')).toLowerCase().indexOf(q) >= 0;
      return okCat && okQ;
    });
    const mustReadAll = all.filter(function (r) { return r.must_read; });
    const mustReadAcked = mustReadAll.filter(function (r) { return r.acked_by_me; }).length;
    const totalMembers = Math.max(1, hub.rulesTotalMembers || S.list('members').length || 1);

    let html = sectionHead(
      '规章制度',
      '课题组安全准入、日常协作、数据资产归档与财务规范手册；必读制度请阅读后点击确认知晓。',
      canManage ? '<button type="button" class="btn btn-primary btn-sm" data-action="rule-new">' + icon('plus', 14) + '发布规章制度</button>' : ''
    );

    html += '<div class="hub-summary-strip card tight block">' +
      '<div class="hss-item"><span class="hss-label">现行规章制度</span><strong class="hss-val">' + all.length + ' 项</strong></div>' +
      '<div class="hss-sep"></div>' +
      '<div class="hss-item"><span class="hss-label">必读制度确认进度</span><strong class="hss-val">' + mustReadAcked + ' / ' + mustReadAll.length + ' 项已确认</strong></div>' +
      '<div class="hss-sep"></div>' +
      '<div class="hss-item grow"><span class="hss-note">' + (mustReadAll.length > mustReadAcked ? '<span class="badge b-amber">待确认 ' + (mustReadAll.length - mustReadAcked) + ' 项必读制度</span> 请仔细阅读下方标有「必读」的制度条款并确认知晓' : '<span class="badge b-green">✓ 全部必读制度已确认</span> 感谢遵守课题组规范，共同维护安全有序的科研环境') + '</span></div>' +
    '</div>';

    html += '<div class="toolbar">' +
      chips('rule-cat', ['全部'].concat(RULE_CATEGORIES).map(function (c) {
        return { label: c, count: c === '全部' ? all.length : all.filter(function (r) { return r.category === c; }).length };
      }), state.ruleCategory) +
      '<div class="search-box push">' + icon('search', 15) + '<input type="search" id="rule-search" data-state="ruleQuery" placeholder="搜索制度标题或条款内容" value="' + esc(state.ruleQuery) + '"></div>' +
    '</div>';

    if (!hub.rulesLoaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载规章制度…</div></div>';
    if (!list.length) {
      return html + '<div class="card">' + empty(all.length ? '当前筛选条件下没有匹配的制度条款' : '暂未发布规章制度，PI 或管理员可使用预设模板一键创建', 'policy',
        (!all.length && canManage) ? '<button type="button" class="btn btn-primary btn-sm" data-action="rule-new">' + icon('plus', 14) + '发布第一项规章制度</button>' : '') + '</div>';
    }

    html += '<div class="rules-list">' + list.map(function (r) {
      const ackCount = Number(r.ack_count) || 0;
      const pct = Math.min(100, Math.round(ackCount / totalMembers * 100));
      const isLong = String(r.content || '').length > 320;
      const expanded = Boolean(hub.expandedRules[r.id]);
      const displayContent = (!isLong || expanded) ? String(r.content || '') : (String(r.content || '').slice(0, 320) + '…');
      return '<article class="card rule-card' + (r.pinned ? ' is-pinned' : '') + (r.must_read && !r.acked_by_me ? ' needs-ack' : '') + '" data-row-id="' + esc(r.id) + '">' +
        '<div class="card-top">' +
          '<div class="ct-main">' +
            '<div class="badge-row">' +
              (r.pinned ? '<span class="badge b-pku">' + icon('pin', 12) + '置顶</span>' : '') +
              (r.must_read ? '<span class="badge b-amber">必读制度</span>' : '') +
              '<span class="badge b-gray">' + esc(r.category || '通用制度') + '</span>' +
              '<span class="rule-ver">v' + esc(r.version || '1.0') + '</span>' +
              (r.acked_by_me ? '<span class="badge b-green">✓ 已确认阅读</span>' : '') +
            '</div>' +
            '<h3 class="rule-title">' + esc(r.title) + '</h3>' +
            '<div class="small muted">发布人：' + esc(r.author_name || '课题组管理员') + ' · 更新于 ' + fmt(r.updated_at || r.created_at) + '</div>' +
          '</div>' +
          (canManage ? '<span class="row-actions">' +
            iconBtn('edit', '编辑制度', 'data-action="rule-edit" data-id="' + esc(r.id) + '"') +
            iconBtn('trash', '删除制度', 'data-action="rule-del" data-id="' + esc(r.id) + '"', 'danger') +
          '</span>' : '') +
        '</div>' +
        '<div class="rule-body">' + esc(displayContent) + '</div>' +
        (isLong ? '<div class="rule-expand-row"><button type="button" class="link" data-action="rule-toggle-expand" data-id="' + esc(r.id) + '">' + (expanded ? '收起正文' : '展开阅读全文') + '</button></div>' : '') +
        '<div class="rule-foot">' +
          '<div class="rule-progress-wrap">' +
            '<div class="rule-progress-meta"><span>全组阅读确认进度</span><strong>' + ackCount + ' / ' + totalMembers + ' 人已确认阅读</strong></div>' +
            '<div class="progress-track"><div class="progress-fill ' + (pct >= 100 ? 'done' : '') + '" style="width:' + pct + '%"></div></div>' +
          '</div>' +
          '<div class="rule-ack-cta">' +
            (r.acked_by_me
              ? '<span class="rule-acked-pill">' + icon('ok', 15) + '已确认知晓</span>'
              : '<button type="button" class="btn btn-sage btn-sm" data-action="rule-ack" data-id="' + esc(r.id) + '">' + icon('ok', 14) + '我已阅读并知晓</button>') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    return html;
  }

  function openRuleModal(ruleId) {
    const existing = ruleId ? hub.rules.find(function (r) { return r.id === ruleId; }) : null;
    const item = existing || { title: '', category: '实验室安全', version: '1.0', pinned: false, must_read: true, content: '' };
    const presetsHtml = existing ? '' : (
      '<div class="preset-strip"><span class="preset-label">快速套用模板：</span>' +
      RULE_PRESETS.map(function (p, idx) {
        return '<button type="button" class="chip" data-rule-preset="' + idx + '">' + esc(p.label) + '</button>';
      }).join('') + '</div>'
    );
    showModal(
      '<form id="rule-modal-form" class="modal-form" data-id="' + esc(ruleId || '') + '">' +
        '<div class="modal-head"><h3>' + icon('policy', 18) + ' ' + (existing ? '编辑规章制度' : '发布规章制度') + '</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          presetsHtml +
          '<div class="form-grid">' +
            '<label class="field full"><span>制度标题<i class="req">*</i></span><input type="text" name="title" maxlength="200" required placeholder="例如：实验室安全准入与危化品管理规范" value="' + esc(item.title) + '"></label>' +
            '<label class="field"><span>制度分类</span><select name="category">' + RULE_CATEGORIES.map(function (c) {
              return '<option value="' + esc(c) + '" ' + (item.category === c ? 'selected' : '') + '>' + esc(c) + '</option>';
            }).join('') + '</select></label>' +
            '<label class="field"><span>版本号</span><input type="text" name="version" maxlength="20" placeholder="1.0" value="' + esc(item.version || '1.0') + '"></label>' +
            '<div class="field full rule-checks-row">' +
              '<label class="inline-check"><input type="checkbox" class="check" name="pinned" ' + (item.pinned ? 'checked' : '') + '><span>置顶展示</span></label>' +
              '<label class="inline-check"><input type="checkbox" class="check" name="must_read" ' + (item.must_read ? 'checked' : '') + '><span>设为全员必读（要求成员点击「我已阅读并知晓」）</span></label>' +
            '</div>' +
            '<label class="field full"><span>制度正文条款<i class="req">*</i></span><textarea name="content" rows="10" required placeholder="请按章节清晰列出具体制度要求…">' + esc(item.content) + '</textarea></label>' +
          '</div>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">' + (existing ? '保存更新' : '正式发布') + '</button></div>' +
      '</form>',
      { cls: 'modal-lg' }
    );
    const form = document.getElementById('rule-modal-form');
    form.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-rule-preset]');
      if (!btn) return;
      const p = RULE_PRESETS[Number(btn.dataset.rulePreset)];
      if (!p) return;
      form.elements.title.value = p.title;
      form.elements.category.value = p.category;
      form.elements.version.value = p.version;
      form.elements.pinned.checked = Boolean(p.pinned);
      form.elements.must_read.checked = Boolean(p.must_read);
      form.elements.content.value = p.content;
      toast('已填入「' + p.label + '」模板，可按需修改后发布');
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const payload = {
        title: form.elements.title.value.trim(),
        category: form.elements.category.value,
        version: form.elements.version.value.trim() || '1.0',
        pinned: form.elements.pinned.checked,
        must_read: form.elements.must_read.checked,
        content: form.elements.content.value.trim()
      };
      if (!payload.title || !payload.content) { toast('请填写制度标题与正文条款', 'error'); return; }
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = '保存中…';
      try {
        if (S.isOnline()) {
          if (ruleId) await S.request('/api/rules/' + encodeURIComponent(ruleId), { method: 'PATCH', body: payload });
          else await S.request('/api/rules', { method: 'POST', body: payload });
          await loadRules(true);
        } else {
          if (ruleId) Object.assign(existing, payload, { updated_at: new Date().toISOString() });
          else hub.rules.unshift(Object.assign({ id: 'rul_' + Date.now(), acked_by_me: false, ack_count: 0, author_name: (AuthAdapter.current() || {}).name || 'PI', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, payload));
        }
        closeModal();
        render();
        toast(ruleId ? '规章制度已更新' : '规章制度已发布', 'success');
      } catch (err) {
        btn.disabled = false; btn.textContent = existing ? '保存更新' : '正式发布';
        toast('保存失败：' + (err.message || '请重试'), 'error');
      }
    });
  }

  function rulesClick(a, el) {
    if (a === 'rule-cat') { state.ruleCategory = el.dataset.value; render(); return true; }
    if (a === 'rule-new') { openRuleModal(null); return true; }
    if (a === 'rule-edit') { openRuleModal(el.dataset.id); return true; }
    if (a === 'rule-toggle-expand') { hub.expandedRules[el.dataset.id] = !hub.expandedRules[el.dataset.id]; render(); return true; }
    if (a === 'rule-ack') {
      const id = el.dataset.id;
      el.disabled = true;
      if (!S.isOnline()) {
        const r = hub.rules.find(function (x) { return x.id === id; });
        if (r && !r.acked_by_me) { r.acked_by_me = true; r.ack_count = (Number(r.ack_count) || 0) + 1; }
        render(); toast('已记录你的阅读确认', 'success'); return true;
      }
      S.request('/api/rules/' + encodeURIComponent(id) + '/ack', { method: 'POST', body: {} }).then(function (out) {
        const idx = hub.rules.findIndex(function (x) { return x.id === id; });
        if (idx >= 0 && out.rule) hub.rules[idx] = out.rule;
        render(); toast('已确认阅读知晓', 'success');
      }).catch(function (err) { el.disabled = false; toast('确认失败：' + err.message, 'error'); });
      return true;
    }
    if (a === 'rule-del') {
      const r = hub.rules.find(function (x) { return x.id === el.dataset.id; });
      if (!r) return true;
      confirmDialog({ title: '删除规章制度「' + r.title.slice(0, 28) + '」？', body: '删除后成员将无法查阅该制度，已有的阅读确认记录也会一并移除。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline() ? S.request('/api/rules/' + encodeURIComponent(r.id), { method: 'DELETE' }).then(function () { return loadRules(true); }) : Promise.resolve(hub.rules = hub.rules.filter(function (x) { return x.id !== r.id; }));
        p.then(function () { render(); toast('制度已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 模块 B：公共知识库 (#/knowledge · 投稿审核制) ---------- */
  const KNOWLEDGE_CATEGORIES = ['AI 与工具', '生信与编程', '湿实验技巧', '论文与绘图'];
  const KNOWLEDGE_TABS = ['全部已发布', 'AI 与工具', '生信与编程', '湿实验技巧', '论文与绘图', '我的投稿'];

  function knowledgeStatusBadge(st) {
    if (st === 'approved') return '<span class="badge b-green">已公开发布</span>';
    if (st === 'rejected') return '<span class="badge b-red">退回需修改</span>';
    return '<span class="badge b-amber">待审核</span>';
  }

  function viewKnowledge() {
    const me = AuthAdapter.current() || {};
    const canManage = canManageLab() || hub.knowledgeCanManage;
    const all = hub.knowledge.slice().sort(function (a, b) {
      return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
    });
    const pendingList = all.filter(function (p) { return p.status === 'pending'; });
    const approvedList = all.filter(function (p) { return p.status === 'approved'; });
    const mineList = all.filter(function (p) { return p.author_id === me.id; });
    const q = state.knowledgeQuery.trim().toLowerCase();

    let base = approvedList;
    if (state.knowledgeTab === '我的投稿') base = mineList;
    else if (KNOWLEDGE_CATEGORIES.indexOf(state.knowledgeTab) >= 0) {
      base = approvedList.filter(function (p) { return p.category === state.knowledgeTab; });
    }
    const list = base.filter(function (p) {
      if (!q) return true;
      const hay = [p.title, p.category, p.summary, p.content, p.author_name, arr(p.tags).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });

    let html = sectionHead(
      '公共知识库',
      canManage ? '汇集全组科研工具经验、生信脚本、实验避坑指南与论文绘图技巧；成员投稿由 PI / 管理员审核通过后公开。'
                : '分享与查阅课题组沉淀的科研经验与实用技巧（成员投稿提交后需经 PI / 管理员审核通过才会公开发布）。',
      '<button type="button" class="btn btn-primary btn-sm" data-action="kn-new">' + icon('plus', 14) + '投稿知识文章</button>'
    );

    if (canManage && pendingList.length) {
      html += '<div class="card kn-review-queue block">' +
        '<div class="kn-rq-head"><div class="kn-rq-title"><span class="kn-rq-dot"></span><h3>待审核投稿 (' + pendingList.length + ')</h3></div><span class="small muted">审核通过后将对全组成员公开展示</span></div>' +
        '<div class="kn-rq-list">' + pendingList.map(function (p) {
          return '<div class="kn-rq-row">' +
            '<div class="kn-rq-main">' +
              '<div class="badge-row"><span class="badge b-amber">待审核</span><span class="badge b-gray">' + esc(p.category || 'AI 与工具') + '</span><span class="small muted">投稿人：' + esc(p.author_name || '成员') + ' · ' + fmtTime(p.updated_at || p.created_at) + '</span></div>' +
              '<div class="kn-rq-item-title">' + esc(p.title) + '</div>' +
              (p.summary ? '<div class="kn-rq-summary">' + esc(p.summary) + '</div>' : '') +
            '</div>' +
            '<div class="kn-rq-actions">' +
              '<button type="button" class="btn btn-sm" data-action="kn-read" data-id="' + esc(p.id) + '">' + icon('eye', 14) + '查看全文</button>' +
              '<button type="button" class="btn btn-sm btn-sage" data-action="kn-approve" data-id="' + esc(p.id) + '">' + icon('ok', 14) + '审核通过</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-action="kn-reject-open" data-id="' + esc(p.id) + '">退回修改</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div></div>';
    }

    html += '<div class="toolbar">' +
      chips('kn-tab', KNOWLEDGE_TABS.map(function (tab) {
        let cnt = approvedList.length;
        if (tab === '我的投稿') cnt = mineList.length;
        else if (tab !== '全部已发布') cnt = approvedList.filter(function (p) { return p.category === tab; }).length;
        return { label: tab, count: cnt };
      }), state.knowledgeTab) +
      '<div class="search-box push">' + icon('search', 15) + '<input type="search" id="kn-search" data-state="knowledgeQuery" placeholder="搜索文章标题、标签、摘要或作者" value="' + esc(state.knowledgeQuery) + '"></div>' +
    '</div>';

    if (!hub.knowledgeLoaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载公共知识库…</div></div>';
    if (!list.length) {
      return html + '<div class="card">' + empty(
        state.knowledgeTab === '我的投稿' ? '你还没有提交过知识库投稿，分享你的科研技巧或工具心得吧' : (approvedList.length ? '当前分类或搜索条件下暂无文章' : '公共知识库暂无已发布文章，欢迎撰写第一篇经验分享'),
        'library',
        '<button type="button" class="btn btn-primary btn-sm" data-action="kn-new">' + icon('plus', 14) + '投稿知识文章</button>'
      ) + '</div>';
    }

    html += '<div class="grid g2 kn-grid">' + list.map(function (p) {
      const showStatus = state.knowledgeTab === '我的投稿' || p.status !== 'approved';
      const summary = p.summary || String(p.content || '').replace(/\s+/g, ' ').slice(0, 130);
      return '<article class="card kn-card" data-row-id="' + esc(p.id) + '">' +
        '<div class="kn-card-body" data-action="kn-read" data-id="' + esc(p.id) + '" role="button" tabindex="0">' +
          '<div class="badge-row">' +
            '<span class="badge b-pku">' + esc(p.category || 'AI 与工具') + '</span>' +
            (showStatus ? knowledgeStatusBadge(p.status) : '') +
            arr(p.tags).slice(0, 4).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') +
          '</div>' +
          '<h3 class="kn-title">' + esc(p.title) + '</h3>' +
          '<p class="kn-summary">' + esc(summary) + '</p>' +
        '</div>' +
        (p.status === 'rejected' && p.review_note ? '<div class="kn-feedback-box"><strong>审核退回意见：</strong>' + esc(p.review_note) + '</div>' : '') +
        '<div class="kn-foot">' +
          '<div class="kn-author">' + avatar(S.member(p.author_id) || { name: p.author_name || '成', color: '#7A7265' }, 24) +
            '<span>' + esc(p.author_name || '课题组成员') + '</span><span class="muted">· ' + fmt(p.updated_at || p.created_at) + '</span></div>' +
          '<div class="kn-stats">' +
            (p.status === 'approved' ? '<button type="button" class="kn-stat-btn' + (p.liked_by_me ? ' active' : '') + '" data-action="kn-like" data-id="' + esc(p.id) + '">👍 <span>' + (Number(p.like_count) || 0) + '</span></button>' : '') +
            '<button type="button" class="kn-stat-btn" data-action="kn-read" data-id="' + esc(p.id) + '">' + icon('chat', 13) + '<span>' + (Number(p.comment_count != null ? p.comment_count : arr(p.comments).length) || 0) + '</span></button>' +
            (p.can_edit ? '<button type="button" class="btn btn-sm btn-ghost" data-action="kn-edit" data-id="' + esc(p.id) + '">' + (p.status === 'rejected' ? '修改重投' : '编辑') + '</button>' : '') +
            (p.can_delete ? iconBtn('trash', '删除文章', 'data-action="kn-del" data-id="' + esc(p.id) + '"', 'danger') : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    return html;
  }

  function openKnowledgeFormModal(postId) {
    const existing = postId ? hub.knowledge.find(function (x) { return x.id === postId; }) : null;
    const canManage = canManageLab() || hub.knowledgeCanManage;
    const item = existing || { title: '', category: 'AI 与工具', tags: [], summary: '', content: '', links: [] };
    const linksText = arr(item.links).map(function (l) { return (l.label ? l.label + ' | ' : '') + (l.url || ''); }).filter(Boolean).join('\n');
    showModal(
      '<form id="kn-modal-form" class="modal-form" data-id="' + esc(postId || '') + '">' +
        '<div class="modal-head"><h3>' + icon('library', 18) + ' ' + (existing ? '编辑知识库文章' : '投稿知识文章') + '</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          (!canManage ? '<div class="kn-mod-banner">' + icon('shield', 16) + '<span>提交后需经 PI / 管理员审核通过才会公开发布；你可随时在「我的投稿」查看审核进度。</span></div>' : '<div class="kn-mod-banner is-manager">' + icon('ok', 16) + '<span>当前为管理员 / PI 身份，提交后将直接公开发布至课题组公共知识库。</span></div>') +
          (existing && existing.status === 'rejected' && existing.review_note ? '<div class="kn-feedback-box block"><strong>上次退回修改意见：</strong>' + esc(existing.review_note) + '（保存修改后将自动重新提交审核）</div>' : '') +
          '<div class="form-grid">' +
            '<label class="field full"><span>文章标题<i class="req">*</i></span><input type="text" name="title" maxlength="200" required placeholder="例如：单细胞空间转录组 Seurat v5 质控与去批次实战指南" value="' + esc(item.title) + '"></label>' +
            '<label class="field"><span>所属专栏</span><select name="category">' + KNOWLEDGE_CATEGORIES.map(function (c) {
              return '<option value="' + esc(c) + '" ' + (item.category === c ? 'selected' : '') + '>' + esc(c) + '</option>';
            }).join('') + '</select></label>' +
            '<label class="field"><span>关键词标签（逗号分隔）</span><input type="text" name="tags" placeholder="例如：Seurat, 空间组学, 绘图配色" value="' + esc(arr(item.tags).join('，')) + '"></label>' +
            '<label class="field full"><span>核心摘要（选填，列表卡片展示）</span><input type="text" name="summary" maxlength="300" placeholder="一句话概括文章解决的核心问题或适用场景" value="' + esc(item.summary || '') + '"></label>' +
            '<label class="field full"><span>正文内容<i class="req">*</i></span><textarea name="content" rows="11" required placeholder="支持分段记录操作步骤、命令行参数、注意事项与排错心得…">' + esc(item.content) + '</textarea></label>' +
            '<label class="field full"><span>参考链接 / 代码仓库（选填，每行一条，格式：名称 | https://...）</span><textarea name="links" rows="3" placeholder="官方文档 | https://satijalab.org/seurat/\nGitHub 示例脚本 | https://github.com/...">' + esc(linksText) + '</textarea></label>' +
          '</div>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">' + (existing ? (existing.status === 'rejected' ? '保存并重新提交审核' : '保存修改') : (canManage ? '直接发布' : '提交审核')) + '</button></div>' +
      '</form>',
      { cls: 'modal-lg' }
    );
    const form = document.getElementById('kn-modal-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const links = form.elements.links.value.split(/\r\n?|\n/).map(function (line) {
        const s = line.trim();
        if (!s) return null;
        const parts = s.split('|');
        const rawUrl = parts.length > 1 ? parts.slice(1).join('|').trim() : parts[0].trim();
        const url = safeUrl(rawUrl);
        if (!url) return null;
        const label = parts.length > 1 ? parts[0].trim() : url;
        return { label: label.slice(0, 80), url: url };
      }).filter(Boolean);
      const payload = {
        title: form.elements.title.value.trim(),
        category: form.elements.category.value,
        tags: form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 8),
        summary: form.elements.summary.value.trim(),
        content: form.elements.content.value.trim(),
        links: links
      };
      if (!payload.title || !payload.content) { toast('请填写文章标题与正文内容', 'error'); return; }
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = '提交中…';
      try {
        if (S.isOnline()) {
          const out = postId
            ? await S.request('/api/knowledge/' + encodeURIComponent(postId), { method: 'PATCH', body: payload })
            : await S.request('/api/knowledge', { method: 'POST', body: payload });
          await loadKnowledge(true);
          if (out.post && out.post.status === 'pending' && !canManage) state.knowledgeTab = '我的投稿';
        } else {
          const me = AuthAdapter.current() || {};
          if (existing) Object.assign(existing, payload, { status: canManage ? 'approved' : 'pending', updated_at: new Date().toISOString() });
          else hub.knowledge.unshift(Object.assign({ id: 'kn_' + Date.now(), status: canManage ? 'approved' : 'pending', author_id: me.id, author_name: me.name || '成员', like_count: 0, liked_by_me: false, comment_count: 0, comments: [], can_edit: true, can_delete: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, payload));
        }
        closeModal(); render();
        toast(canManage ? '文章已公开发布至知识库' : '投稿已提交，等待 PI / 管理员审核', 'success');
      } catch (err) {
        btn.disabled = false; btn.textContent = '重新提交';
        toast('提交失败：' + (err.message || '请重试'), 'error');
      }
    });
  }

  function openKnowledgeRejectModal(postId) {
    const post = hub.knowledge.find(function (x) { return x.id === postId; });
    if (!post) return;
    showModal(
      '<form id="kn-reject-form" class="modal-form" data-id="' + esc(post.id) + '">' +
        '<div class="modal-head"><h3>退回修改 · 填写审核反馈</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          '<p class="small muted form-lead">正在退回「<strong>' + esc(post.title) + '</strong>」（投稿人：' + esc(post.author_name || '成员') + '）。作者修改后可重新提交审核。</p>' +
          '<label class="field full"><span>修改建议与反馈<i class="req">*</i></span><textarea name="review_note" rows="4" required placeholder="请指出需要补充的步骤、参数说明或校验细节…">' + esc(post.review_note || '') + '</textarea></label>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-danger-solid">确认退回修改</button></div>' +
      '</form>'
    );
    const form = document.getElementById('kn-reject-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const note = form.elements.review_note.value.trim();
      if (!note) { toast('请填写退回修改意见', 'error'); return; }
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        if (S.isOnline()) {
          await S.request('/api/knowledge/' + encodeURIComponent(post.id) + '/reject', { method: 'POST', body: { review_note: note } });
          await loadKnowledge(true);
        } else {
          post.status = 'rejected'; post.review_note = note;
        }
        closeModal(); render(); toast('已退回投稿并通知作者修改', 'success');
      } catch (err) {
        btn.disabled = false; toast('操作失败：' + err.message, 'error');
      }
    });
  }

  function openKnowledgeReaderModal(postId) {
    const post = hub.knowledge.find(function (x) { return x.id === postId; });
    if (!post) return;
    const canManage = canManageLab() || hub.knowledgeCanManage;
    const validLinks = arr(post.links).map(function (l) {
      const u = safeUrl(l && l.url);
      return u ? { label: (l && l.label) || u, url: u } : null;
    }).filter(Boolean);
    const comments = arr(post.comments);
    showModal(
      '<div class="modal-head"><div class="badge-row"><span class="badge b-pku">' + esc(post.category || 'AI 与工具') + '</span>' + knowledgeStatusBadge(post.status) + '</div>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
      '<div class="modal-body kn-reader-body">' +
        '<h2 class="kn-reader-title">' + esc(post.title) + '</h2>' +
        '<div class="kn-reader-meta">' +
          avatar(S.member(post.author_id) || { name: post.author_name || '成', color: '#7A7265' }, 28) +
          '<div><strong>' + esc(post.author_name || '课题组成员') + '</strong><div class="small muted">发布于 ' + fmtTime(post.updated_at || post.created_at) + '</div></div>' +
          '<span class="grow"></span>' +
          (post.can_edit ? '<button type="button" class="btn btn-sm" data-action="kn-edit" data-id="' + esc(post.id) + '">' + icon('edit', 13) + '编辑</button>' : '') +
        '</div>' +
        (arr(post.tags).length ? '<div class="tag-row kn-reader-tags">' + arr(post.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        (post.summary ? '<div class="kn-reader-lead">' + esc(post.summary) + '</div>' : '') +
        '<div class="kn-reader-content">' + esc(post.content || '') + '</div>' +
        (validLinks.length ? '<div class="kn-reader-links"><h4>参考链接与相关资源</h4><div class="kn-link-chips">' + validLinks.map(function (l) {
          return '<a class="kn-ext-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + icon('link', 13) + '<span>' + esc(l.label) + '</span></a>';
        }).join('') + '</div></div>' : '') +
        (canManage && post.status === 'pending' ? '<div class="kn-reader-modbar">' +
          '<span>该投稿正在等待审核：</span>' +
          '<div class="flex"><button type="button" class="btn btn-sm btn-sage" data-action="kn-approve" data-id="' + esc(post.id) + '">' + icon('ok', 14) + '审核通过并公开</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-action="kn-reject-open" data-id="' + esc(post.id) + '">退回修改</button></div></div>' : '') +
        (post.status === 'approved' ? (
          '<div class="kn-reader-helpful">' +
            '<button type="button" class="btn ' + (post.liked_by_me ? 'btn-pku' : '') + '" data-action="kn-like" data-id="' + esc(post.id) + '">👍 有帮助 (' + (Number(post.like_count) || 0) + ')</button>' +
            '<span class="small muted">觉得这篇经验有参考价值？点个赞鼓励作者持续沉淀</span>' +
          '</div>' +
          '<div class="kn-reader-comments">' +
            '<h4>交流与补充 (' + comments.length + ')</h4>' +
            (comments.length ? '<div class="wc-comment-list">' + comments.map(function (c) {
              return '<div class="wc-comment-item"><div class="wc-comment-top"><strong>' + esc(c.author_name || '成员') + '</strong><span>· ' + fmtTime(c.created_at) + '</span></div><div class="wc-comment-text">' + esc(c.content) + '</div></div>';
            }).join('') + '</div>' : '<div class="small muted">暂无评论，欢迎补充你的实践体会或提问。</div>') +
            '<form id="kn-comment-form" class="kn-comment-form" data-id="' + esc(post.id) + '">' +
              '<input type="text" name="content" maxlength="1000" required placeholder="补充经验细节、适用条件或提问…">' +
              '<button type="submit" class="btn btn-primary btn-sm">发表评论</button>' +
            '</form>' +
          '</div>'
        ) : '') +
      '</div>',
      { cls: 'modal-lg', focusSelector: '[data-action="close-modal"]' }
    );
    const cForm = document.getElementById('kn-comment-form');
    if (cForm) {
      cForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const content = cForm.elements.content.value.trim();
        if (!content) return;
        const btn = cForm.querySelector('[type="submit"]');
        btn.disabled = true;
        try {
          if (S.isOnline()) {
            const out = await S.request('/api/knowledge/' + encodeURIComponent(post.id) + '/comment', { method: 'POST', body: { content: content } });
            const idx = hub.knowledge.findIndex(function (x) { return x.id === post.id; });
            if (idx >= 0 && out.post) hub.knowledge[idx] = out.post;
          } else {
            post.comments = arr(post.comments).concat({ id: 'kcm_' + Date.now(), author_name: (AuthAdapter.current() || {}).name || '成员', content: content, created_at: new Date().toISOString() });
            post.comment_count = post.comments.length;
          }
          render();
          openKnowledgeReaderModal(post.id);
          toast('评论已发布', 'success');
        } catch (err) {
          btn.disabled = false; toast('评论失败：' + err.message, 'error');
        }
      });
    }
  }

  function knowledgeClick(a, el) {
    if (a === 'kn-tab') { state.knowledgeTab = el.dataset.value; render(); return true; }
    if (a === 'kn-new') { openKnowledgeFormModal(null); return true; }
    if (a === 'kn-edit') { closeModal(); openKnowledgeFormModal(el.dataset.id); return true; }
    if (a === 'kn-read') { openKnowledgeReaderModal(el.dataset.id); return true; }
    if (a === 'kn-reject-open') { closeModal(); openKnowledgeRejectModal(el.dataset.id); return true; }
    if (a === 'kn-approve') {
      const id = el.dataset.id;
      el.disabled = true;
      const p = S.isOnline()
        ? S.request('/api/knowledge/' + encodeURIComponent(id) + '/approve', { method: 'POST', body: {} }).then(function () { return loadKnowledge(true); })
        : Promise.resolve((function () { const x = hub.knowledge.find(function (k) { return k.id === id; }); if (x) x.status = 'approved'; })());
      p.then(function () { if (modalOpen()) closeModal(); render(); toast('已审核通过并公开发布', 'success'); })
        .catch(function (err) { el.disabled = false; toast('审核失败：' + err.message, 'error'); });
      return true;
    }
    if (a === 'kn-like') {
      const id = el.dataset.id;
      const reopenReader = Boolean(document.querySelector('#modal-root .kn-reader-body'));
      if (!S.isOnline()) {
        const x = hub.knowledge.find(function (k) { return k.id === id; });
        if (x) { x.liked_by_me = !x.liked_by_me; x.like_count = Math.max(0, (Number(x.like_count) || 0) + (x.liked_by_me ? 1 : -1)); }
        render(); if (reopenReader) openKnowledgeReaderModal(id); return true;
      }
      S.request('/api/knowledge/' + encodeURIComponent(id) + '/like', { method: 'POST', body: {} }).then(function (out) {
        const idx = hub.knowledge.findIndex(function (k) { return k.id === id; });
        if (idx >= 0 && out.post) hub.knowledge[idx] = out.post;
        render(); if (reopenReader) openKnowledgeReaderModal(id);
      }).catch(function (err) { toast('操作失败：' + err.message, 'error'); });
      return true;
    }
    if (a === 'kn-del') {
      const post = hub.knowledge.find(function (k) { return k.id === el.dataset.id; });
      if (!post) return true;
      confirmDialog({ title: '删除知识文章「' + post.title.slice(0, 26) + '」？', body: '删除后文章及评论将一并移除，不可恢复。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline()
          ? S.request('/api/knowledge/' + encodeURIComponent(post.id), { method: 'DELETE' }).then(function () { return loadKnowledge(true); })
          : Promise.resolve(hub.knowledge = hub.knowledge.filter(function (k) { return k.id !== post.id; }));
        p.then(function () { render(); toast('文章已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 模块 C：组会 PPT 保存 (#/meetings) ---------- */
  const MEETING_TYPES = ['常规组会', '课题进展', '文献精读', '特邀报告'];
  const MEETING_MAX_BYTES = 95 * 1024 * 1024;

  function slideBadgeInfo(fileName, mime) {
    const lower = String(fileName || '').toLowerCase();
    if (lower.endsWith('.pdf') || mime === 'application/pdf') return { ext: 'PDF', cls: 'ft-pdf', pdf: true };
    if (lower.endsWith('.pptx')) return { ext: 'PPTX', cls: 'ft-pptx', pdf: false };
    if (lower.endsWith('.ppt')) return { ext: 'PPT', cls: 'ft-pptx', pdf: false };
    if (lower.endsWith('.key')) return { ext: 'KEY', cls: 'ft-key', pdf: false };
    if (lower.endsWith('.odp')) return { ext: 'ODP', cls: 'ft-key', pdf: false };
    if (lower.endsWith('.zip')) return { ext: 'ZIP', cls: 'ft-zip', pdf: false };
    return { ext: 'SLIDE', cls: 'ft-zip', pdf: false };
  }

  function viewMeetings() {
    const all = hub.meetings.slice().sort(function (a, b) {
      return String(b.meeting_date || b.created_at || '').localeCompare(String(a.meeting_date || a.created_at || ''));
    });
    const pendingApprovals = pendingIncomingMeetingRequests();
    const q = state.meetingQuery.trim().toLowerCase();
    const presenters = Array.from(new Set(all.map(function (m) { return m.presenter_name; }).filter(Boolean)));
    const list = all.filter(function (m) {
      const okType = state.meetingType === '全部' || m.session_type === state.meetingType;
      const okPres = !state.meetingPresenter || m.presenter_name === state.meetingPresenter;
      const okQ = !q || [m.title, m.presenter_name, m.session_type, m.summary, m.file_name, arr(m.tags).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
      return okType && okPres && okQ;
    });

    let html = sectionHead(
      '组会 PPT 归档',
      '上传者与 PI 可直接预览和下载；其他成员申请后经上传者或 PI（网页或邮件）批准即可下载。',
      '<button type="button" class="btn btn-primary btn-sm" data-action="mt-upload-open">' + icon('upload', 14) + '上传组会 PPT</button>'
    );

    if (pendingApprovals.length) {
      html += '<div class="card proto-approval-card">' +
        '<div class="proto-approval-head"><div class="proto-approval-title"><span class="proto-approval-icon">' + icon('slides', 17) + '</span><span>待审批的组会 PPT 下载申请 (' + pendingApprovals.length + ')</span></div>' +
        '<span class="small muted">批准后申请人可在线预览 PDF 或下载原文件</span></div>' +
        '<div class="proto-req-list">' + pendingApprovals.map(function (req) {
          const reqUser = S.member(req.requester_id) || { name: req.requester_name || '成', color: '#7A7265' };
          return '<div class="proto-req-row">' +
            '<div class="proto-req-main">' + avatar(reqUser, 32) +
              '<div class="proto-req-info">' +
                '<div class="proto-req-headline"><strong>' + esc(req.requester_name || reqUser.name) + '</strong> 申请下载组会资料「<strong>' + esc(req.meeting_title || '组会 PPT') + '</strong>」</div>' +
                (req.reason ? '<div class="proto-req-reason">申请说明：' + esc(req.reason) + '</div>' : '') +
                '<div class="proto-req-meta"><span>文件：' + esc(req.file_name || '—') + '</span><span>· 申请于 ' + esc(fmtTime(req.created_at)) + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="proto-req-actions">' +
              '<button type="button" class="btn btn-sm btn-sage" data-action="mt-req-approve" data-req-id="' + esc(req.id) + '">' + icon('ok', 14) + '批准下载</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-action="mt-req-reject" data-req-id="' + esc(req.id) + '">拒绝</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div></div>';
    }

    html += '<div class="toolbar">' +
      chips('mt-type', ['全部'].concat(MEETING_TYPES).map(function (t) {
        return { label: t, count: t === '全部' ? all.length : all.filter(function (m) { return m.session_type === t; }).length };
      }), state.meetingType) +
      '<select data-state="meetingPresenter" aria-label="按汇报人筛选"><option value="">全部汇报人</option>' + presenters.map(function (name) {
        return '<option value="' + esc(name) + '" ' + (state.meetingPresenter === name ? 'selected' : '') + '>' + esc(name) + '</option>';
      }).join('') + '</select>' +
      '<div class="search-box push">' + icon('search', 15) + '<input type="search" id="mt-search" data-state="meetingQuery" placeholder="搜索报告标题、汇报人、标签或摘要" value="' + esc(state.meetingQuery) + '"></div>' +
    '</div>';

    if (!hub.meetingsLoaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载组会归档…</div></div>';
    if (!list.length) {
      return html + '<div class="card">' + empty(
        all.length ? '没有找到匹配的组会报告' : '暂未上传组会 PPT，汇报结束后可将 PPTX / PDF / Keynote 归档于此便于组内受控查阅',
        'slides',
        '<button type="button" class="btn btn-primary btn-sm" data-action="mt-upload-open">' + icon('upload', 14) + '上传第一份组会 PPT</button>'
      ) + '</div>';
    }

    html += '<div class="grid g2 mt-grid">' + list.map(function (m) {
      const ft = slideBadgeInfo(m.file_name, m.mime_type);
      const presMember = S.member(m.presenter_id) || { name: m.presenter_name || '汇', color: '#7A7265' };
      const canManage = Boolean(m.can_manage != null ? m.can_manage : m.can_edit);
      const canDownload = S.isOnline() ? Boolean(m.can_download != null ? m.can_download : !m.locked) : true;
      const locked = !canDownload;
      const fileUrl = canDownload ? (m.file_url || ('/api/meetings/' + encodeURIComponent(m.id) + '/file')) : '';
      const approvedUsers = arr(m.approved_users);
      let accessPill = '';
      if (locked) accessPill = '<span class="proto-lock-pill">' + icon('lock', 12) + '仅上传者与 PI 可下载</span>';
      else if (canManage) accessPill = '<span class="badge b-pku">可管理 · 受控下载</span>';
      else accessPill = '<span class="badge b-green">✓ 已获授权可下载</span>';

      let actionsHtml = '';
      if (locked) {
        if (m.access_status === 'pending') {
          actionsHtml = '<span class="badge b-amber">审批中</span>' +
            '<button type="button" class="btn btn-sm" data-action="mt-remind" data-id="' + esc(m.id) + '" data-req-id="' + esc(m.request_id || '') + '">' + icon('bell', 13) + '催办审批</button>';
        } else {
          actionsHtml = (m.access_status === 'rejected' ? '<span class="badge b-red">上次未通过</span>' : '') +
            '<button type="button" class="btn btn-sm" data-action="mt-request-open" data-id="' + esc(m.id) + '">' + icon('lock', 13) + '申请下载权限</button>';
        }
      } else {
        actionsHtml = (ft.pdf && S.isOnline() ? '<button type="button" class="btn btn-sm" data-action="mt-preview-pdf" data-id="' + esc(m.id) + '">' + icon('eye', 14) + '在线预览</button>' : '') +
          (S.isOnline()
            ? '<a class="btn btn-sm btn-primary" href="' + esc(fileUrl) + '" download="' + esc(m.file_name || 'slides') + '" data-action="mt-download-track" data-id="' + esc(m.id) + '">' + icon('download', 14) + '下载文件</a>'
            : '<span class="small muted">演示条目</span>');
      }

      return '<article class="card mt-card' + (locked ? ' is-locked' : '') + '" data-row-id="' + esc(m.id) + '">' +
        '<div class="mt-card-top">' +
          '<div class="mt-file-badge ' + ft.cls + '"><span>' + ft.ext + '</span><small>' + formatFileSize(m.file_size) + '</small></div>' +
          '<div class="ct-main">' +
            '<div class="badge-row">' +
              '<span class="badge b-gray">' + esc(m.session_type || '常规组会') + '</span>' +
              '<span class="mt-date">' + esc(m.meeting_date || (m.created_at || '').slice(0, 10)) + '</span>' +
              accessPill +
            '</div>' +
            '<h3 class="mt-title">' + esc(m.title) + '</h3>' +
            '<div class="mt-presenter">' + avatar(presMember, 22) + '<span>汇报人：<strong>' + esc(m.presenter_name || presMember.name) + '</strong>' + (m.uploader_name && m.uploader_name !== m.presenter_name ? ' · 上传者：' + esc(m.uploader_name) : '') + '</span></div>' +
          '</div>' +
          (canManage ? '<span class="row-actions">' +
            iconBtn('edit', '编辑信息', 'data-action="mt-edit" data-id="' + esc(m.id) + '"') +
            iconBtn('trash', '删除归档', 'data-action="mt-del" data-id="' + esc(m.id) + '"', 'danger') +
          '</span>' : '') +
        '</div>' +
        (arr(m.tags).length ? '<div class="tag-row">' + arr(m.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        (m.summary ? '<div class="mt-summary">' + esc(m.summary) + '</div>' : '') +
        (canManage && approvedUsers.length ? '<div class="proto-auth-strip"><span class="proto-auth-label">已授权下载成员：</span>' + approvedUsers.map(function (u) {
          return '<span class="proto-user-chip">' + esc(u.name || '成员') + '<button type="button" class="proto-revoke-btn" title="撤销 ' + esc(u.name || '') + ' 的下载权限" aria-label="撤销权限" data-action="mt-revoke" data-id="' + esc(m.id) + '" data-user-id="' + esc(u.id) + '">×</button></span>';
        }).join('') + '</div>' : '') +
        '<div class="mt-foot">' +
          '<span class="small muted mt-fname" title="' + esc(m.file_name || '') + '">' + esc(m.file_name || '汇报附件') + ' · 下载 ' + (Number(m.download_count) || 0) + ' 次</span>' +
          '<div class="mt-actions">' + actionsHtml + '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    return html;
  }

  function openMeetingUploadModal() {
    const me = AuthAdapter.current() || {};
    const members = S.list('members').filter(function (m) { return m.status !== 'disabled'; });
    showModal(
      '<form id="mt-upload-form" class="modal-form">' +
        '<div class="modal-head"><h3>' + icon('slides', 18) + ' 上传组会 PPT / 报告归档</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          '<div class="mt-dropzone" id="mt-drop" tabindex="0" role="button" aria-label="拖拽或点击选择组会文件">' +
            '<span class="enb-drop-icon">' + icon('upload', 22) + '</span>' +
            '<div class="enb-drop-title" id="mt-drop-label">拖拽 PPT / PDF 文件到此处，或 <span class="enb-browse">点击选择文件</span></div>' +
            '<div class="enb-drop-sub">支持 <code>.pptx</code> · <code>.ppt</code> · <code>.pdf</code> · <code>.key</code> · <code>.odp</code> · <code>.zip</code>，单个文件最大 <strong>95 MB</strong></div>' +
            '<input type="file" id="mt-file-input" class="visually-hidden" accept=".pptx,.ppt,.pdf,.key,.odp,.zip">' +
          '</div>' +
          '<div class="mt-progress-box" id="mt-progress-box" hidden>' +
            '<div class="spread small"><span id="mt-progress-text">正在上传…</span><strong id="mt-progress-pct">0%</strong></div>' +
            '<div class="progress-track"><div class="progress-fill" id="mt-progress-bar" style="width:0%"></div></div>' +
          '</div>' +
          '<div class="form-grid block-top">' +
            '<label class="field full"><span>报告标题<i class="req">*</i></span><input type="text" name="title" id="mt-title-inp" maxlength="200" required placeholder="选择文件后将自动带入文件名，可修改"></label>' +
            '<label class="field"><span>组会日期<i class="req">*</i></span><input type="date" name="meeting_date" required value="' + today() + '"></label>' +
            '<label class="field"><span>组会类型</span><select name="session_type">' + MEETING_TYPES.map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('') + '</select></label>' +
            '<label class="field"><span>汇报人</span><select name="presenter_id">' + members.map(function (m) {
              return '<option value="' + esc(m.id) + '" ' + (m.id === me.id ? 'selected' : '') + '>' + esc(m.name) + '</option>';
            }).join('') + '</select></label>' +
            '<label class="field"><span>关键词标签（逗号分隔）</span><input type="text" name="tags" placeholder="例如：空间转录组, 阶段汇报"></label>' +
            '<label class="field full"><span>内容纪要 / 关键结论（选填）</span><textarea name="summary" rows="3" placeholder="简要记录本次汇报的核心结论、讨论问题或后续跟进计划…"></textarea></label>' +
          '</div>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary" id="mt-submit-btn">上传并归档</button></div>' +
      '</form>',
      { cls: 'modal-lg' }
    );
    const drop = document.getElementById('mt-drop'), fileInp = document.getElementById('mt-file-input');
    const dropLabel = document.getElementById('mt-drop-label'), titleInp = document.getElementById('mt-title-inp');
    const progBox = document.getElementById('mt-progress-box'), progBar = document.getElementById('mt-progress-bar');
    const progText = document.getElementById('mt-progress-text'), progPct = document.getElementById('mt-progress-pct');
    const form = document.getElementById('mt-upload-form'), submitBtn = document.getElementById('mt-submit-btn');
    let chosenFile = null, uploading = false;

    function pickFile(f) {
      if (!f) return;
      if (!/\.(pptx|ppt|pdf|key|odp|zip)$/i.test(f.name)) {
        toast('仅支持 .pptx / .ppt / .pdf / .key / .odp / .zip 格式文件', 'error'); return;
      }
      if (f.size > MEETING_MAX_BYTES) {
        toast('文件大小超过 95 MB 上限，请压缩后再上传', 'error'); return;
      }
      chosenFile = f;
      drop.classList.add('has-file');
      dropLabel.innerHTML = '已选择：<strong>' + esc(f.name) + '</strong>（' + formatFileSize(f.size) + '）';
      if (!titleInp.value.trim()) titleInp.value = f.name.replace(/\.(pptx|ppt|pdf|key|odp|zip)$/i, '');
    }
    drop.addEventListener('click', function () { if (!uploading) fileInp.click(); });
    drop.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !uploading) { e.preventDefault(); fileInp.click(); } });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-dragover'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-dragover'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('is-dragover');
      if (!uploading && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) pickFile(e.dataTransfer.files[0]);
    });
    fileInp.addEventListener('change', function () { const f = fileInp.files && fileInp.files[0]; fileInp.value = ''; if (f) pickFile(f); });

    function uploadRawWithProgress(file) {
      return new Promise(function (resolve, reject) {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/meetings/upload', true);
        xhr.withCredentials = true;
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');
        xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
        xhr.upload.onprogress = function (ev) {
          if (!ev.lengthComputable) return;
          const pct = Math.min(100, Math.round(ev.loaded / ev.total * 100));
          progBar.style.width = pct + '%';
          progPct.textContent = pct + '%';
          progText.textContent = '正在上传文件（' + formatFileSize(ev.loaded) + ' / ' + formatFileSize(ev.total) + '）…';
        };
        xhr.onload = function () {
          let out = {};
          try { out = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
          if (xhr.status >= 200 && xhr.status < 300 && out.file) resolve(out.file);
          else reject(new Error(out.message || ('上传失败（HTTP ' + xhr.status + '）')));
        };
        xhr.onerror = function () { reject(new Error('网络中断，文件上传失败')); };
        xhr.send(file);
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (uploading) return;
      if (!chosenFile) { toast('请先选择需要上传的 PPT 或 PDF 文件', 'error'); return; }
      const title = form.elements.title.value.trim();
      if (!title) { toast('请填写报告标题', 'error'); titleInp.focus(); return; }
      const presId = form.elements.presenter_id.value;
      const presObj = S.member(presId) || me;
      uploading = true;
      submitBtn.disabled = true; submitBtn.textContent = '上传中…';
      progBox.hidden = false; progBar.style.width = '2%'; progPct.textContent = '0%';
      try {
        if (S.isOnline()) {
          const uploadedFile = await uploadRawWithProgress(chosenFile);
          progText.textContent = '正在保存归档记录…'; progBar.style.width = '100%'; progPct.textContent = '100%';
          await S.request('/api/meetings', {
            method: 'POST',
            body: {
              title: title,
              meeting_date: form.elements.meeting_date.value || today(),
              session_type: form.elements.session_type.value,
              presenter_id: presId,
              presenter_name: presObj && presObj.name || '',
              tags: form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 10),
              summary: form.elements.summary.value.trim(),
              stored_name: uploadedFile.stored_name,
              file_name: uploadedFile.file_name,
              file_size: uploadedFile.file_size,
              mime_type: uploadedFile.mime_type
            }
          });
          await loadMeetings(true);
        } else {
          hub.meetings.unshift({
            id: 'mtg_' + Date.now(), title: title, meeting_date: form.elements.meeting_date.value || today(),
            session_type: form.elements.session_type.value, presenter_id: presId, presenter_name: presObj && presObj.name || '成员',
            tags: form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean),
            summary: form.elements.summary.value.trim(), file_name: chosenFile.name, file_size: chosenFile.size,
            mime_type: chosenFile.type, download_count: 0, can_edit: true, created_at: new Date().toISOString()
          });
        }
        closeModal(); render();
        toast('组会报告已成功上传归档', 'success');
      } catch (err) {
        uploading = false;
        submitBtn.disabled = false; submitBtn.textContent = '重试上传';
        toast('上传失败：' + (err.message || '请稍后重试'), 'error');
      }
    });
  }

  function openMeetingEditModal(meetingId) {
    const m = hub.meetings.find(function (x) { return x.id === meetingId; });
    if (!m) return;
    const members = S.list('members').filter(function (u) { return u.status !== 'disabled' || u.id === m.presenter_id; });
    showModal(
      '<form id="mt-edit-form" class="modal-form">' +
        '<div class="modal-head"><h3>编辑组会报告信息</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body"><div class="form-grid">' +
          '<label class="field full"><span>报告标题<i class="req">*</i></span><input type="text" name="title" maxlength="200" required value="' + esc(m.title) + '"></label>' +
          '<label class="field"><span>组会日期</span><input type="date" name="meeting_date" value="' + esc(m.meeting_date || today()) + '"></label>' +
          '<label class="field"><span>组会类型</span><select name="session_type">' + MEETING_TYPES.map(function (t) { return '<option value="' + esc(t) + '" ' + (m.session_type === t ? 'selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>汇报人</span><select name="presenter_id">' + members.map(function (u) { return '<option value="' + esc(u.id) + '" ' + (u.id === m.presenter_id ? 'selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>关键词标签</span><input type="text" name="tags" value="' + esc(arr(m.tags).join('，')) + '"></label>' +
          '<label class="field full"><span>内容纪要</span><textarea name="summary" rows="4">' + esc(m.summary || '') + '</textarea></label>' +
        '</div></div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">保存修改</button></div>' +
      '</form>'
    );
    const form = document.getElementById('mt-edit-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const payload = {
        title: form.elements.title.value.trim(),
        meeting_date: form.elements.meeting_date.value,
        session_type: form.elements.session_type.value,
        presenter_id: form.elements.presenter_id.value,
        tags: form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 10),
        summary: form.elements.summary.value.trim()
      };
      if (!payload.title) { toast('请填写标题', 'error'); return; }
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
      try {
        if (S.isOnline()) { await S.request('/api/meetings/' + encodeURIComponent(m.id), { method: 'PATCH', body: payload }); await loadMeetings(true); }
        else Object.assign(m, payload);
        closeModal(); render(); toast('组会归档信息已更新', 'success');
      } catch (err) { btn.disabled = false; toast('保存失败：' + err.message, 'error'); }
    });
  }

  function openMeetingRequestModal(meetingId) {
    const m = hub.meetings.find(function (x) { return x.id === meetingId; });
    if (!m) return;
    showModal(
      '<form id="mt-request-form" class="modal-form">' +
        '<div class="modal-head"><h3>' + icon('lock', 17) + ' 申请组会 PPT 下载权限</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          '<div class="kn-mod-banner">' + icon('inbox', 16) + '<span>提交后将邮件通知上传者与 PI，对方可在网页或邮件中一键批准；批准后你也会收到通知并可直接预览或下载。</span></div>' +
          '<p class="small muted form-lead">申请资料：<strong>' + esc(m.title) + '</strong>（汇报人：' + esc(m.presenter_name || '成员') + ' · ' + esc(m.file_name || '') + '）</p>' +
          '<label class="field full"><span>申请用途说明（选填）</span><textarea name="reason" rows="3" maxlength="500" placeholder="例如：正在复现相关分析流程，希望参考本次组会的实验参数与图表设计…"></textarea></label>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">提交下载申请</button></div>' +
      '</form>'
    );
    const form = document.getElementById('mt-request-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const reason = form.elements.reason.value.trim();
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = '提交中…';
      try {
        await S.request('/api/meetings/' + encodeURIComponent(m.id) + '/request', { method: 'POST', body: { reason: reason } });
        await loadMeetings(true);
        closeModal(); render();
        toast('下载申请已提交，并已邮件通知上传者与 PI', 'success');
      } catch (err) {
        btn.disabled = false; btn.textContent = '提交下载申请';
        toast('申请失败：' + (err && err.message ? err.message : '请重试'), 'error');
      }
    });
  }

  function openMeetingPdfModal(meetingId) {
    const m = hub.meetings.find(function (x) { return x.id === meetingId; });
    if (!m) return;
    if (S.isOnline() && (m.locked || m.can_download === false)) {
      toast('暂无权限预览该文件，请先申请下载权限', 'error');
      return;
    }
    const base = m.file_url || ('/api/meetings/' + encodeURIComponent(m.id) + '/file');
    const inlineUrl = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'inline=1';
    showModal(
      '<div class="modal-head"><h3>' + icon('slides', 18) + ' ' + esc(m.title) + '</h3>' +
        '<div class="flex"><a class="btn btn-sm" href="' + esc(base) + '" download="' + esc(m.file_name || 'slides.pdf') + '">' + icon('download', 14) + '下载 PDF</a>' +
        iconBtn('close', '关闭', 'data-action="close-modal"') + '</div></div>' +
      '<div class="modal-body pdf-preview-body"><iframe class="pdf-preview-frame" src="' + esc(inlineUrl) + '" title="' + esc(m.title) + '"></iframe></div>',
      { cls: 'modal-xl', focusSelector: '[data-action="close-modal"]' }
    );
  }

  function meetingsClick(a, el) {
    if (a === 'mt-type') { state.meetingType = el.dataset.value; render(); return true; }
    if (a === 'mt-upload-open') { openMeetingUploadModal(); return true; }
    if (a === 'mt-edit') { openMeetingEditModal(el.dataset.id); return true; }
    if (a === 'mt-preview-pdf') { openMeetingPdfModal(el.dataset.id); return true; }
    if (a === 'mt-request-open') { openMeetingRequestModal(el.dataset.id); return true; }
    if (a === 'mt-req-approve') { decideMeetingRequest(el.dataset.reqId, 'approve', el); return true; }
    if (a === 'mt-req-reject') { decideMeetingRequest(el.dataset.reqId, 'reject', el); return true; }
    if (a === 'mt-remind') {
      const reqId = el.dataset.reqId, mId = el.dataset.id;
      el.disabled = true;
      const url = reqId ? ('/api/meeting-requests/' + encodeURIComponent(reqId) + '/remind') : ('/api/meetings/' + encodeURIComponent(mId) + '/remind');
      S.request(url, { method: 'POST', body: {} }).then(function () {
        return Promise.allSettled([loadMeetings(true), S.refresh ? S.refresh() : Promise.resolve()]);
      }).then(function () {
        render(); toast('已向审批人发送催办提醒与一键审批邮件', 'success');
      }).catch(function (err) {
        el.disabled = false; toast('催办失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
      });
      return true;
    }
    if (a === 'mt-revoke') {
      const mId = el.dataset.id, uid = el.dataset.userId;
      confirmDialog({ title: '撤销该成员的组会 PPT 下载权限？', body: '撤销后对方若需下载须重新提交申请。', okText: '撤销权限', danger: true }).then(function (ok) {
        if (!ok) return;
        S.request('/api/meetings/' + encodeURIComponent(mId) + '/revoke', { method: 'POST', body: { userId: uid } }).then(function () {
          return loadMeetings(true);
        }).then(function () { render(); toast('已撤销下载授权', 'success'); }).catch(function (err) { toast('撤销失败：' + err.message, 'error'); });
      });
      return true;
    }
    if (a === 'mt-download-track') {
      const m = hub.meetings.find(function (x) { return x.id === el.dataset.id; });
      if (m) { m.download_count = (Number(m.download_count) || 0) + 1; setTimeout(function () { if (state.view === 'meetings') render(); }, 600); }
      return true;
    }
    if (a === 'mt-del') {
      const m = hub.meetings.find(function (x) { return x.id === el.dataset.id; });
      if (!m) return true;
      confirmDialog({ title: '删除组会归档「' + m.title.slice(0, 26) + '」？', body: '服务器上的幻灯片文件将一并删除，此操作不可撤销。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline()
          ? S.request('/api/meetings/' + encodeURIComponent(m.id), { method: 'DELETE' }).then(function () { return loadMeetings(true); })
          : Promise.resolve(hub.meetings = hub.meetings.filter(function (x) { return x.id !== m.id; }));
        p.then(function () { render(); toast('组会归档已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 模块 D：灵感墙 (#/ideas — Research Idea Wall & Open Discussion) ---------- */
  const IDEA_DOMAINS = ['空间多组学', '微流控与硬件', 'AI 与算法', '临床转化', '实验方法', '跨界脑洞'];
  const IDEA_STATUS_MAP = {
    seed: { label: '萌芽中', cls: 'b-green' },
    discussing: { label: '热议中', cls: 'b-amber' },
    testing: { label: '待验证', cls: 'b-cyan' },
    launched: { label: '已立项', cls: 'b-pku' }
  };

  function ideaStatusBadge(st) {
    const info = IDEA_STATUS_MAP[st] || IDEA_STATUS_MAP.seed;
    return '<span class="badge ' + info.cls + '">' + info.label + '</span>';
  }

  function viewIdeas() {
    const all = hub.ideas.slice();
    const q = state.ideaQuery.trim().toLowerCase();
    const list = all.filter(function (i) {
      const okDom = state.ideaDomain === '全部' || i.domain === state.ideaDomain;
      const okSt = state.ideaStatus === '全部' || i.status === state.ideaStatus;
      const okQ = !q || [i.title, i.content, i.domain, i.author_name, arr(i.tags).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
      return okDom && okSt && okQ;
    });
    if (state.ideaSort === 'hot') list.sort(function (a, b) { return (Number(b.upvote_count) || 0) - (Number(a.upvote_count) || 0); });
    else if (state.ideaSort === 'discussed') list.sort(function (a, b) { return (Number(b.comment_count || arr(b.comments).length) || 0) - (Number(a.comment_count || arr(a.comments).length) || 0); });
    else list.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });

    let html = sectionHead(
      '科研灵感墙',
      '实名开放的学术头脑风暴看板：抛出大胆假设、跨学科脑洞或技术痛点，邀请全组成员点亮与公开研讨（不同于匿名吐槽墙）。',
      '<button type="button" class="btn btn-primary btn-sm" data-action="idea-toggle-composer">' + icon('bulb', 14) + (hub.ideaComposerOpen ? '收起发布框' : '发布新灵感') + '</button>'
    );

    if (hub.ideaComposerOpen) {
      html += '<form id="idea-compose-form" class="card idea-composer block">' +
        '<div class="idea-comp-head"><div><h3>' + icon('bulb', 17) + ' 提出一个新灵感 / 研究构想</h3><p class="small muted">好问题比完美答案更珍贵，全组成员均可实名点亮并参与开放讨论。</p></div></div>' +
        '<div class="idea-domain-pills" role="group" aria-label="研究方向">' + IDEA_DOMAINS.map(function (d) {
          const active = hub.ideaComposeDomain === d;
          return '<button type="button" class="wall-mood-pill' + (active ? ' active' : '') + '" data-action="idea-pick-domain" data-value="' + esc(d) + '">' + esc(d) + '</button>';
        }).join('') + '</div>' +
        '<div class="form-grid">' +
          '<label class="field full"><input type="text" name="title" id="idea-title-inp" maxlength="200" required placeholder="用一句话概括你的核心构想或科学问题（必填）"></label>' +
          '<label class="field full"><textarea name="content" rows="3" maxlength="5000" required placeholder="展开描述灵感背景、初步验证思路、需要的合作支持或潜在难点…"></textarea></label>' +
        '</div>' +
        '<div class="idea-comp-foot">' +
          '<input type="text" name="tags" class="idea-tags-inp" placeholder="可选标签（逗号分隔，如：单细胞, 微流控芯片, 大模型）">' +
          '<button type="submit" class="btn btn-primary">' + icon('spark', 14) + '发布灵感</button>' +
        '</div>' +
      '</form>';
    }

    html += '<div class="toolbar">' +
      chips('idea-domain-filter', ['全部'].concat(IDEA_DOMAINS).map(function (d) {
        return { label: d, count: d === '全部' ? all.length : all.filter(function (i) { return i.domain === d; }).length };
      }), state.ideaDomain) +
    '</div>' +
    '<div class="toolbar">' +
      chips('idea-status-filter', [
        { label: '全部', value: '全部' },
        { label: '萌芽中', value: 'seed' },
        { label: '热议中', value: 'discussing' },
        { label: '待验证', value: 'testing' },
        { label: '已立项', value: 'launched' }
      ], state.ideaStatus) +
      '<select data-state="ideaSort" aria-label="灵感排序">' +
        [['latest', '最新发布'], ['hot', '最热（点亮最多）'], ['discussed', '讨论最多']].map(function (o) {
          return '<option value="' + o[0] + '" ' + (state.ideaSort === o[0] ? 'selected' : '') + '>' + o[1] + '</option>';
        }).join('') +
      '</select>' +
      '<div class="search-box push">' + icon('search', 15) + '<input type="search" id="idea-search" data-state="ideaQuery" placeholder="搜索灵感标题、正文或提出人" value="' + esc(state.ideaQuery) + '"></div>' +
    '</div>';

    if (!hub.ideasLoaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载灵感墙…</div></div>';
    if (!list.length) {
      return html + '<div class="card">' + empty(all.length ? '当前筛选条件下没有匹配的灵感' : '灵感墙还很安静，写下第一个跨界脑洞或实验新构想吧', 'bulb') + '</div>';
    }

    html += '<div class="grid g2 idea-grid">' + list.map(function (idea) {
      const comments = arr(idea.comments);
      const commentCount = Number(idea.comment_count != null ? idea.comment_count : comments.length) || 0;
      const drawerOpen = Boolean(hub.openIdeaComments[idea.id]);
      const authorMember = S.member(idea.author_id) || { name: idea.author_name || '研', color: '#2A7B5F' };
      return '<article class="card idea-card" data-row-id="' + esc(idea.id) + '">' +
        '<div class="card-top">' +
          '<div class="ct-main">' +
            '<div class="badge-row">' +
              ideaStatusBadge(idea.status) +
              '<span class="badge b-gray">' + esc(idea.domain || '空间多组学') + '</span>' +
              arr(idea.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') +
            '</div>' +
            '<h3 class="idea-title">' + esc(idea.title) + '</h3>' +
          '</div>' +
          (idea.can_manage ? '<div class="idea-manage-bar">' +
            '<select class="mini idea-status-select" data-action="idea-status-change" data-id="' + esc(idea.id) + '" aria-label="更新灵感阶段">' +
              Object.keys(IDEA_STATUS_MAP).map(function (k) {
                return '<option value="' + k + '" ' + ((idea.status || 'seed') === k ? 'selected' : '') + '>' + IDEA_STATUS_MAP[k].label + '</option>';
              }).join('') +
            '</select>' +
            iconBtn('edit', '编辑灵感', 'data-action="idea-edit" data-id="' + esc(idea.id) + '"') +
            iconBtn('trash', '删除灵感', 'data-action="idea-del" data-id="' + esc(idea.id) + '"', 'danger') +
          '</div>' : '') +
        '</div>' +
        '<div class="idea-body">' + esc(idea.content || '') + '</div>' +
        '<div class="idea-foot">' +
          '<div class="kn-author">' + avatar(authorMember, 24) + '<strong>' + esc(idea.author_name || authorMember.name) + '</strong><span class="muted">· ' + fmtTime(idea.created_at) + '</span></div>' +
          '<div class="idea-actions">' +
            '<button type="button" class="idea-light-btn' + (idea.upvoted_by_me ? ' active' : '') + '" data-action="idea-upvote" data-id="' + esc(idea.id) + '">💡 点亮 <span>(' + (Number(idea.upvote_count) || 0) + ')</span></button>' +
            '<button type="button" class="wc-comment-toggle' + (drawerOpen ? ' open' : '') + '" data-action="idea-toggle-comments" data-id="' + esc(idea.id) + '">💬 讨论 (' + commentCount + ')</button>' +
          '</div>' +
        '</div>' +
        (drawerOpen ? '<div class="wc-comments idea-comments">' +
          (comments.length ? '<div class="wc-comment-list">' + comments.map(function (c) {
            return '<div class="wc-comment-item">' +
              '<div class="wc-comment-top"><strong>' + esc(c.author_name || '成员') + '</strong><span>· ' + fmtTime(c.created_at) + '</span>' +
                (c.can_delete ? iconBtn('trash', '删除评论', 'data-action="idea-del-comment" data-id="' + esc(idea.id) + '" data-cid="' + esc(c.id) + '"', 'danger') : '') +
              '</div>' +
              '<div class="wc-comment-text">' + esc(c.content) + '</div>' +
            '</div>';
          }).join('') + '</div>' : '<div class="small muted">还没有人发言，来写下第一条建设性想法或合作建议吧。</div>') +
          '<form class="wc-reply-row idea-comment-form" data-id="' + esc(idea.id) + '">' +
            '<input type="text" name="content" class="wc-reply-input" maxlength="1000" required placeholder="实名参与研讨：补充文献线索、实验方案或合作意向…">' +
            '<button type="submit" class="btn btn-primary btn-sm wc-reply-send">发送</button>' +
          '</form>' +
        '</div>' : '') +
      '</article>';
    }).join('') + '</div>';
    return html;
  }

  function openIdeaEditModal(ideaId) {
    const idea = hub.ideas.find(function (x) { return x.id === ideaId; });
    if (!idea) return;
    showModal(
      '<form id="idea-edit-form" class="modal-form">' +
        '<div class="modal-head"><h3>编辑科研灵感</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body"><div class="form-grid">' +
          '<label class="field full"><span>灵感标题<i class="req">*</i></span><input type="text" name="title" maxlength="200" required value="' + esc(idea.title) + '"></label>' +
          '<label class="field"><span>研究方向</span><select name="domain">' + IDEA_DOMAINS.map(function (d) { return '<option value="' + esc(d) + '" ' + (idea.domain === d ? 'selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>当前阶段</span><select name="status">' + Object.keys(IDEA_STATUS_MAP).map(function (k) { return '<option value="' + k + '" ' + ((idea.status || 'seed') === k ? 'selected' : '') + '>' + IDEA_STATUS_MAP[k].label + '</option>'; }).join('') + '</select></label>' +
          '<label class="field full"><span>标签（逗号分隔）</span><input type="text" name="tags" value="' + esc(arr(idea.tags).join('，')) + '"></label>' +
          '<label class="field full"><span>详细构想<i class="req">*</i></span><textarea name="content" rows="6" required>' + esc(idea.content) + '</textarea></label>' +
        '</div></div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">保存修改</button></div>' +
      '</form>'
    );
    const form = document.getElementById('idea-edit-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const payload = {
        title: form.elements.title.value.trim(),
        domain: form.elements.domain.value,
        status: form.elements.status.value,
        tags: form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 10),
        content: form.elements.content.value.trim()
      };
      if (!payload.title || !payload.content) { toast('请填写标题和详细构想', 'error'); return; }
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
      try {
        if (S.isOnline()) { await S.request('/api/ideas/' + encodeURIComponent(idea.id), { method: 'PATCH', body: payload }); await loadIdeas(true); }
        else Object.assign(idea, payload);
        closeModal(); render(); toast('灵感已更新', 'success');
      } catch (err) { btn.disabled = false; toast('保存失败：' + err.message, 'error'); }
    });
  }

  function ideasClick(a, el) {
    if (a === 'idea-toggle-composer') {
      hub.ideaComposerOpen = !hub.ideaComposerOpen; render();
      if (hub.ideaComposerOpen) { const inp = document.getElementById('idea-title-inp'); if (inp) inp.focus(); }
      return true;
    }
    if (a === 'idea-pick-domain') { hub.ideaComposeDomain = el.dataset.value; render(); return true; }
    if (a === 'idea-domain-filter') { state.ideaDomain = el.dataset.value; render(); return true; }
    if (a === 'idea-status-filter') { state.ideaStatus = el.dataset.value; render(); return true; }
    if (a === 'idea-edit') { openIdeaEditModal(el.dataset.id); return true; }
    if (a === 'idea-toggle-comments') { hub.openIdeaComments[el.dataset.id] = !hub.openIdeaComments[el.dataset.id]; render(); return true; }
    if (a === 'idea-upvote') {
      const id = el.dataset.id;
      if (!S.isOnline()) {
        const x = hub.ideas.find(function (i) { return i.id === id; });
        if (x) { x.upvoted_by_me = !x.upvoted_by_me; x.upvote_count = Math.max(0, (Number(x.upvote_count) || 0) + (x.upvoted_by_me ? 1 : -1)); }
        render(); return true;
      }
      S.request('/api/ideas/' + encodeURIComponent(id) + '/upvote', { method: 'POST', body: {} }).then(function (out) {
        const idx = hub.ideas.findIndex(function (i) { return i.id === id; });
        if (idx >= 0 && out.idea) hub.ideas[idx] = out.idea;
        render();
      }).catch(function (err) { toast('点亮失败：' + err.message, 'error'); });
      return true;
    }
    if (a === 'idea-del-comment') {
      const ideaId = el.dataset.id, cid = el.dataset.cid;
      confirmDialog({ title: '删除这条讨论评论？', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline()
          ? S.request('/api/ideas/' + encodeURIComponent(ideaId) + '/comments/' + encodeURIComponent(cid), { method: 'DELETE' }).then(function () { return loadIdeas(true); })
          : Promise.resolve((function () { const x = hub.ideas.find(function (i) { return i.id === ideaId; }); if (x) x.comments = arr(x.comments).filter(function (c) { return c.id !== cid; }); })());
        p.then(function () { render(); toast('评论已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    if (a === 'idea-del') {
      const idea = hub.ideas.find(function (i) { return i.id === el.dataset.id; });
      if (!idea) return true;
      confirmDialog({ title: '删除灵感「' + idea.title.slice(0, 26) + '」？', body: '该灵感下的所有点亮与讨论记录也将一并删除。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline()
          ? S.request('/api/ideas/' + encodeURIComponent(idea.id), { method: 'DELETE' }).then(function () { return loadIdeas(true); })
          : Promise.resolve(hub.ideas = hub.ideas.filter(function (i) { return i.id !== idea.id; }));
        p.then(function () { render(); toast('灵感已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 模块 E：吐槽墙 (#/wall · 支持编辑自有动态 PATCH /api/wall/:id) ---------- */
  const WALL_MOODS = [
    { id: 'rant', label: '实验破防', emoji: '🧪' },
    { id: 'daily', label: '科研日常', emoji: '☕' },
    { id: 'wish', label: '许愿发刊', emoji: '✨' },
    { id: 'idea', label: '灵感碎片', emoji: '💡' },
    { id: 'joy', label: '快乐分享', emoji: '🎉' }
  ];
  const WALL_REACTIONS = [
    ['fire', '🔥', '共鸣'],
    ['hug', '🫂', '抱抱'],
    ['cry', '😭', '破防'],
    ['coffee', '☕', '续命'],
    ['clap', '👏', '瑞思拜']
  ];

  function wallMoodInfo(moodId) {
    return WALL_MOODS.find(function (m) { return m.id === moodId; }) || WALL_MOODS[1];
  }

  function viewWall() {
    const me = AuthAdapter.current() || {};
    const all = S.isOnline() ? hub.wall.slice() : S.list('wall_posts').map(function (p) {
      return {
        id: p.id, content: p.content, mood: p.mood || 'daily', anonymous: Boolean(p.anonymous),
        display_name: p.display_name || p.display_author || (p.anonymous ? '匿名研究员' : (me.name || '成员')),
        can_edit: true, can_delete: true, edited_at: p.edited_at || null,
        reactions: p.reactions && !Array.isArray(p.reactions) ? p.reactions : {},
        my_reactions: p.my_reactions || [], comments: arr(p.comments), created_at: p.created_at
      };
    });
    const list = all.filter(function (p) { return state.wallFilter === '全部' || (p.mood || 'daily') === state.wallFilter; });

    let html = sectionHead(
      '课题组吐槽墙',
      '实验翻车互助、深夜科研碎碎念与发刊许愿池；仅课题组内部成员可见，匿名动态严格保护隐私。'
    );

    html += '<form id="wall-api-form" class="card wall-composer">' +
      '<div class="wall-comp-head"><div class="wall-comp-title">' + icon('chat', 17) + '写下此刻的科研心情</div>' +
      '<span class="wall-privacy-note">' + icon('lock', 13) + '仅组内可见 · 匿名绝不泄露真实身份</span></div>' +
      '<div class="wall-mood-row" role="group" aria-label="心情标签">' + WALL_MOODS.map(function (m) {
        const active = hub.wallComposeMood === m.id;
        return '<button type="button" class="wall-mood-pill' + (active ? ' active' : '') + '" data-action="wall-pick-mood" data-value="' + m.id + '">' + m.emoji + ' ' + m.label + '</button>';
      }).join('') + '</div>' +
      '<textarea name="content" class="wall-textarea" rows="3" maxlength="2000" required placeholder="比如：WB 跑了三次终于出条带了！或者吐槽一下今天又堵了的微流控通道…"></textarea>' +
      '<div class="wall-comp-foot">' +
        '<div class="wall-identity-bar">' +
          '<div class="wall-mode-switch" role="group" aria-label="署名方式">' +
            '<button type="button" class="wall-mode-btn' + (hub.wallComposeAnon ? ' active' : '') + '" data-action="wall-set-anon" data-value="1">匿名发布</button>' +
            '<button type="button" class="wall-mode-btn' + (!hub.wallComposeAnon ? ' active' : '') + '" data-action="wall-set-anon" data-value="0">实名（' + esc(me.name || '我') + '）</button>' +
          '</div>' +
          (hub.wallComposeAnon
            ? '<input type="text" name="alias" class="wall-alias-input" maxlength="30" placeholder="可选匿名代号（如：凌晨电泳侠）" value="' + esc(hub.wallComposeAlias) + '">'
            : '<span class="wall-realname-hint">将以「' + esc(me.name || '实名') + '」署名展示</span>') +
        '</div>' +
        '<button type="submit" class="btn btn-primary">贴上吐槽墙</button>' +
      '</div>' +
    '</form>';

    html += '<div class="wall-filter-bar">' +
      chips('wall-filter', [{ label: '全部', value: '全部', count: all.length }].concat(WALL_MOODS.map(function (m) {
        return { label: m.emoji + ' ' + m.label, value: m.id, count: all.filter(function (p) { return (p.mood || 'daily') === m.id; }).length };
      })), state.wallFilter) +
      '<span class="small muted">' + list.length + ' 条动态</span>' +
    '</div>';

    if (!hub.wallLoaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载吐槽墙…</div></div>';
    if (!list.length) return html + '<div class="card">' + empty('当前分类下还没有动态，来贴第一张科研心情吧', 'chat') + '</div>';

    html += '<div class="wall-grid">' + list.map(function (post) {
      const mInfo = wallMoodInfo(post.mood);
      const dispName = post.display_name || '匿名研究员';
      const comments = arr(post.comments);
      const commentsOpen = Boolean(hub.openWallComments[post.id]);
      const myReacts = arr(post.my_reactions);
      return '<article class="wall-card" data-mood="' + esc(post.mood || 'daily') + '" data-row-id="' + esc(post.id) + '">' +
        '<div class="wc-head">' +
          '<div class="wc-avatar' + (post.anonymous ? ' is-anon' : '') + '">' + esc(dispName.slice(0, 1)) + '</div>' +
          '<div class="wc-meta">' +
            '<div class="wc-author-row"><span class="wc-author">' + esc(dispName) + '</span>' + (post.anonymous ? '<span class="wc-anon-tag">匿名</span>' : '') + '</div>' +
            '<div class="wc-time">' + esc(fmtTime(post.created_at)) + (post.edited_at ? ' <span class="wc-edited-tag" title="编辑于 ' + esc(fmtTime(post.edited_at)) + '">已编辑</span>' : '') + '</div>' +
          '</div>' +
          '<span class="wc-mood-tag">' + mInfo.emoji + ' ' + esc(mInfo.label) + '</span>' +
          ((post.can_edit || post.can_delete) ? '<span class="row-actions">' +
            (post.can_edit ? '<button type="button" class="btn btn-sm btn-ghost wc-edit-btn" data-action="wall-open-edit" data-id="' + esc(post.id) + '">' + icon('edit', 13) + '编辑</button>' : '') +
            (post.can_delete ? iconBtn('trash', '删除动态', 'data-action="wall-api-del" data-id="' + esc(post.id) + '"', 'danger') : '') +
          '</span>' : '') +
        '</div>' +
        '<div class="wc-body">' + esc(post.content || '') + '</div>' +
        '<div class="wc-foot">' +
          '<div class="wc-reacts">' + WALL_REACTIONS.map(function (r) {
            const cnt = Number(post.reactions && post.reactions[r[0]]) || 0;
            const on = myReacts.indexOf(r[0]) >= 0;
            return '<button type="button" class="wc-react' + (on ? ' active' : '') + '" data-action="wall-api-react" data-id="' + esc(post.id) + '" data-emoji="' + r[0] + '" title="' + r[2] + '">' +
              '<span>' + r[1] + '</span>' + (cnt ? '<span class="rc-num">' + cnt + '</span>' : '') + '</button>';
          }).join('') + '</div>' +
          '<button type="button" class="wc-comment-toggle' + (commentsOpen ? ' open' : '') + '" data-action="wall-toggle-comments" data-id="' + esc(post.id) + '">💬 评论 (' + comments.length + ')</button>' +
        '</div>' +
        (commentsOpen ? '<div class="wc-comments">' +
          (comments.length ? '<div class="wc-comment-list">' + comments.map(function (c) {
            return '<div class="wc-comment-item">' +
              '<div class="wc-comment-top"><strong>' + esc(c.display_name || '匿名成员') + '</strong>' + (c.anonymous ? '<span class="wc-anon-tag">匿名</span>' : '') + '<span>· ' + esc(fmtTime(c.created_at)) + '</span>' +
              (c.can_delete ? iconBtn('trash', '删除评论', 'data-action="wall-del-comment" data-id="' + esc(post.id) + '" data-cid="' + esc(c.id) + '"', 'danger') : '') + '</div>' +
              '<div class="wc-comment-text">' + esc(c.content) + '</div>' +
            '</div>';
          }).join('') + '</div>' : '<div class="small muted">还没有评论，来暖心回应一下吧。</div>') +
          '<form class="wc-reply-row wall-reply-form" data-id="' + esc(post.id) + '">' +
            '<label class="inline-check small"><input type="checkbox" class="check" name="anonymous" checked><span>匿名</span></label>' +
            '<input type="text" name="content" class="wc-reply-input" maxlength="1000" required placeholder="写下你的评论…">' +
            '<button type="submit" class="btn btn-primary btn-sm wc-reply-send">回复</button>' +
          '</form>' +
        '</div>' : '') +
      '</article>';
    }).join('') + '</div>';
    return html;
  }

  function openWallEditModal(postId) {
    const post = hub.wall.find(function (p) { return p.id === postId; }) || S.find('wall_posts', postId);
    if (!post || !post.can_edit && S.isOnline()) return;
    showModal(
      '<form id="wall-patch-form" class="modal-form" data-id="' + esc(post.id) + '">' +
        '<div class="modal-head"><h3>' + icon('edit', 17) + ' 编辑吐槽墙动态</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body"><div class="form-grid">' +
          '<label class="field ' + (post.anonymous ? '' : 'full') + '"><span>心情标签</span><select name="mood">' + WALL_MOODS.map(function (m) {
            return '<option value="' + m.id + '" ' + ((post.mood || 'daily') === m.id ? 'selected' : '') + '>' + m.emoji + ' ' + m.label + '</option>';
          }).join('') + '</select></label>' +
          (post.anonymous ? '<label class="field"><span>匿名代号</span><input type="text" name="alias" maxlength="30" value="' + esc(post.display_name || '') + '" placeholder="例如：匿名移液枪"></label>' : '') +
          '<label class="field full"><span>动态内容<i class="req">*</i></span><textarea name="content" rows="5" maxlength="2000" required>' + esc(post.content || '') + '</textarea>' +
          '<small class="field-hint">修改后将保留原有互动与评论，并在时间旁标记「已编辑」。</small></label>' +
        '</div></div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">保存修改</button></div>' +
      '</form>'
    );
    const form = document.getElementById('wall-patch-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const content = form.elements.content.value.trim();
      if (!content) { toast('动态内容不能为空', 'error'); return; }
      const payload = { content: content, mood: form.elements.mood.value };
      if (post.anonymous && form.elements.alias) payload.alias = form.elements.alias.value.trim();
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
      try {
        if (S.isOnline()) {
          const out = await S.request('/api/wall/' + encodeURIComponent(post.id), { method: 'PATCH', body: payload });
          const idx = hub.wall.findIndex(function (p) { return p.id === post.id; });
          if (idx >= 0 && out.post) hub.wall[idx] = out.post;
          else await loadWall(true);
        } else {
          Object.assign(post, payload, { display_name: payload.alias || post.display_name, edited_at: new Date().toISOString() });
        }
        closeModal(); render(); toast('动态已更新', 'success');
      } catch (err) {
        btn.disabled = false; toast('保存失败：' + err.message, 'error');
      }
    });
  }

  function wallClick(a, el) {
    if (a === 'wall-pick-mood') {
      const ta = document.querySelector('#wall-api-form textarea[name="content"]');
      const aliasInp = document.querySelector('#wall-api-form input[name="alias"]');
      const savedText = ta ? ta.value : '';
      if (aliasInp) hub.wallComposeAlias = aliasInp.value;
      hub.wallComposeMood = el.dataset.value;
      render();
      const nextTa = document.querySelector('#wall-api-form textarea[name="content"]');
      if (nextTa && savedText) nextTa.value = savedText;
      return true;
    }
    if (a === 'wall-set-anon') {
      const ta = document.querySelector('#wall-api-form textarea[name="content"]');
      const aliasInp = document.querySelector('#wall-api-form input[name="alias"]');
      const savedText = ta ? ta.value : '';
      if (aliasInp) hub.wallComposeAlias = aliasInp.value;
      hub.wallComposeAnon = el.dataset.value === '1';
      render();
      const nextTa = document.querySelector('#wall-api-form textarea[name="content"]');
      if (nextTa && savedText) nextTa.value = savedText;
      return true;
    }
    if (a === 'wall-open-edit') { openWallEditModal(el.dataset.id); return true; }
    if (a === 'wall-toggle-comments') { hub.openWallComments[el.dataset.id] = !hub.openWallComments[el.dataset.id]; render(); return true; }
    if (a === 'wall-api-react') {
      const id = el.dataset.id, emoji = el.dataset.emoji;
      if (!S.isOnline()) return true;
      S.request('/api/wall/' + encodeURIComponent(id) + '/react', { method: 'POST', body: { emoji: emoji } }).then(function (out) {
        const idx = hub.wall.findIndex(function (p) { return p.id === id; });
        if (idx >= 0 && out.post) hub.wall[idx] = out.post;
        render();
      }).catch(function (err) { toast('回应失败：' + err.message, 'error'); });
      return true;
    }
    if (a === 'wall-api-del') {
      const id = el.dataset.id;
      confirmDialog({ title: '删除这条吐槽墙动态？', body: '删除后全组成员将无法再看到该动态。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        const p = S.isOnline()
          ? S.request('/api/wall/' + encodeURIComponent(id), { method: 'DELETE' }).then(function () { hub.wall = hub.wall.filter(function (x) { return x.id !== id; }); })
          : Promise.resolve(S.remove('wall_posts', id));
        p.then(function () { render(); toast('动态已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    if (a === 'wall-del-comment') {
      const postId = el.dataset.id, cid = el.dataset.cid;
      confirmDialog({ title: '删除这条评论？', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        S.request('/api/wall/' + encodeURIComponent(postId) + '/comments/' + encodeURIComponent(cid), { method: 'DELETE' }).then(function () {
          return loadWall(true);
        }).then(function () { render(); toast('评论已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 视图：设置（含个性化工作台：5 款学术浅色配色 + 侧栏模块开关） ---------- */
  function viewSettings() {
    const cfg = S.aiConfig(), workspace = S.workspace() || {}, manage = S.can('manage'), personalPrefs = S.preferences();
    const currentAccent = ACCENT_PALETTES.some(function (p) { return p.id === personalPrefs.accent; }) ? personalPrefs.accent : 'terracotta';
    const hiddenSet = hiddenViewSet();
    const optionalViews = NAV.flatMap(function (g) {
      return g.items.filter(function (it) { return !CORE_VIEWS.has(it.id); }).map(function (it) {
        return { id: it.id, label: it.label, icon: it.icon, group: g.group };
      });
    });
    const N = window.LabNotifications, nStatus = N ? N.status() : 'unsupported', prefs = N ? N.prefs() : {};
    const nText = { unsupported: '当前浏览器不支持通知', denied: '浏览器已拒绝通知权限，请在地址栏的网站设置中重新允许', enabled: '已开启', off: '未开启' }[nStatus];
    const toggle = function (key, label, hint) {
      return '<label class="switch"><input type="checkbox" data-action="notif-pref" data-key="' + key + '" ' + (prefs[key] !== false ? 'checked' : '') + ' ' + (nStatus === 'enabled' ? '' : 'disabled') + '><span class="sw-track"></span>' +
        '<span class="sw-text"><strong>' + label + '</strong><small>' + hint + '</small></span></label>';
    };
    const providers = ['国模', 'DeepSeek', '通义千问', '智谱', '自定义'];
    return '<div class="grid g2">' +
      '<div class="stack">' +
      '<div class="card">' + sectionHead('课题组', '名称与校徽对课题组全体成员生效') +
        '<div class="form-grid"><label class="field full"><span>课题组名称</span><input type="text" id="ws-name" maxlength="80" value="' + esc(workspace.name || (S.isOnline() ? '' : '智能感知与分子设计实验室')) + '" ' + (manage ? '' : 'disabled') + '></label></div>' +
        '<div class="workspace-school">' + Branding.pickerHTML('ws', workspace, !manage) + '</div>' +
        '<div class="form-actions">' + (manage ? '<span class="grow"></span><button type="button" class="btn btn-primary" data-action="save-workspace">保存课题组信息</button>' : '<span class="small muted">仅 PI 可以修改课题组信息</span>') + '</div></div>' +
      '<div class="card">' + sectionHead('AI 服务', '配置用于整理日报和周报的模型接口', '<button type="button" class="btn btn-sm" data-action="test-ai">测试连接</button>') +
      '<div class="form-grid">' +
      '<label class="field"><span>服务商</span><select id="ai-provider" ' + (manage ? '' : 'disabled') + '>' + providers.concat(providers.indexOf(cfg.provider) < 0 && cfg.provider ? [cfg.provider] : []).map(function (p) {
        return '<option ' + (cfg.provider === p ? 'selected' : '') + '>' + esc(p) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>模型名</span><input type="text" id="ai-model" value="' + esc(cfg.model) + '" ' + (manage ? '' : 'disabled') + '></label>' +
      '<label class="field"><span>推理强度</span><select id="ai-reasoning" ' + (manage ? '' : 'disabled') + '>' + [['high', '高 (high)'], ['medium', '中 (medium)'], ['low', '低 (low)']].map(function (r) { return '<option value="' + r[0] + '" ' + ((cfg.reasoningEffort || 'high') === r[0] ? 'selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field full"><span>API 地址</span><input type="text" id="ai-base" placeholder="https://api.example.com/v1" value="' + esc(cfg.baseUrl) + '" ' + (manage ? '' : 'disabled') + '></label>' +
      '<label class="field full"><span>请求路径</span><input type="text" id="ai-chat-path" value="' + esc(cfg.chatPath || '/chat/completions') + '" ' + (manage ? '' : 'disabled') + '><small class="field-hint">OpenAI 兼容接口通常为 /chat/completions</small></label>' +
      '</div>' +
      '<div class="status-line">' + (S.isOnline() ? (cfg.configured ? '<span class="badge b-green">已配置</span>' : '<span class="badge b-amber">尚未配置完整</span>') + '<span class="small muted">API Key 由服务器管理员在 .env 中配置，不会通过网页传输；模型响应较慢时会在 45 秒后提示并降级。</span>' :
        '<span class="badge b-gray">演示模式</span><span class="small muted">当前使用本地演示生成器，不会调用任何模型。</span>') + '</div>' +
      '<div class="form-actions">' + (manage ? '<span class="grow"></span><button type="button" class="btn btn-primary" data-action="save-ai-config">保存 AI 配置</button>' : '<span class="small muted">仅 PI 可以修改 AI 配置</span>') + '</div></div>' +
      '<div class="card">' + sectionHead('AI 整理流程', '由成员确认后再更新项目数据') +
      '<ol class="steps"><li><strong>生成摘要</strong><span>根据工作内容整理日报或周报，并提出进度与任务建议。</span></li>' +
      '<li><strong>确认后保存</strong><span>成员检查 AI 建议后再保存，确认的进度和任务变化才会同步到工作台。</span></li>' +
      '<li><strong>复盘统计</strong><span>上报记录、标签与任务完成情况会进入「可视化复盘」。</span></li></ol></div>' +
      '</div>' +
      '<div class="stack">' +
      '<div class="card">' +
        sectionHead('个性化工作台', '仅影响你本人的工作台界面，自动跨设备云端同步。') +
        '<div class="perso-section">' +
          '<div class="perso-subhead"><h4>学术纸感主题配色</h4><span class="small muted">5 款低疲劳暖色浅底方案</span></div>' +
          '<div class="palette-cards">' + ACCENT_PALETTES.map(function (pal) {
            const active = currentAccent === pal.id;
            return '<button type="button" class="palette-card' + (active ? ' is-selected' : '') + '" data-action="set-accent-theme" data-value="' + pal.id + '" aria-pressed="' + active + '">' +
              '<span class="pal-swatch" style="background:' + pal.bg + ';border-color:rgba(27,25,23,.12)">' +
                '<i class="ps-side" style="background:' + pal.side + '"></i>' +
                '<i class="ps-bar" style="background:' + pal.color + '"></i>' +
                '<i class="ps-dot" style="background:' + pal.color + '"></i>' +
              '</span>' +
              '<span class="pal-meta"><strong>' + esc(pal.title) + '</strong><small>' + esc(pal.desc) + '</small></span>' +
              (active ? '<span class="badge b-pku pal-current">使用中</span>' : '') +
            '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="hr"></div>' +
        '<div class="perso-section">' +
          '<div class="perso-subhead">' +
            '<div><h4>侧栏功能模块管理</h4><p class="small muted">按需精简左侧导航栏（总览、每日上报、通知与邮箱、设置为常驻核心模块）</p></div>' +
            (hiddenSet.size ? '<button type="button" class="btn btn-sm" data-action="reset-hidden-views">恢复默认全部显示</button>' : '<span class="badge b-green">全部显示中</span>') +
          '</div>' +
          '<div class="nav-toggle-grid">' + optionalViews.map(function (v) {
            const visible = !hiddenSet.has(v.id);
            return '<button type="button" class="nav-mod-toggle' + (visible ? ' is-on' : ' is-off') + '" data-action="toggle-hidden-view" data-view="' + v.id + '" aria-pressed="' + visible + '">' +
              '<span class="nmt-icon">' + icon(v.icon, 15) + '</span>' +
              '<span class="nmt-label">' + esc(v.label) + '</span>' +
              '<span class="nmt-state">' + (visible ? '显示' : '已隐藏') + '</span>' +
            '</button>';
          }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card pet-settings">' + sectionHead('桌面陪伴水獭与伙伴', '点击右下角伙伴即可打招呼并打开喂食 / 摸摸 / 小卖部面板，按住可自由拖动位置。') +
      petChoices(personalPrefs.pet) +
      '<label class="switch pet-switch"><input type="checkbox" data-pref-key="petVisible" ' + (personalPrefs.petVisible ? 'checked' : '') + '><span class="sw-track"></span><span class="sw-text"><strong>在工作台显示桌宠</strong><small>只在你的工作台右下角陪伴，随时点击互动</small></span></label>' +
      '<label class="switch pet-switch"><input type="checkbox" data-pref-key="petWander" ' + (personalPrefs.petWander !== false ? 'checked' : '') + '><span class="sw-track"></span><span class="sw-text"><strong>让伙伴偶尔自己散步</strong><small>闲时也会挥手、跳跃。开启减少动画后暂停。</small></span></label>' +
      '<label class="switch pet-switch"><input type="checkbox" data-pref-key="reducedMotion" ' + (personalPrefs.reducedMotion ? 'checked' : '') + '><span class="sw-track"></span><span class="sw-text"><strong>减少动画</strong><small>照顾容易受动态效果影响的成员</small></span></label></div>' +
      '<div class="card">' + sectionHead('电脑通知', '工作台页面打开时，由浏览器发出提醒',
        nStatus === 'enabled' ? '<button type="button" class="btn btn-sm" data-action="disable-notifications">关闭通知</button>' :
        '<button type="button" class="btn btn-sm btn-primary" data-action="enable-notifications" ' + (nStatus === 'unsupported' ? 'disabled' : '') + '>' + icon('bell', 14) + '开启通知</button>') +
      '<div class="status-line"><span class="badge ' + (nStatus === 'enabled' ? 'b-green' : nStatus === 'denied' ? 'b-red' : 'b-gray') + '">' + (nStatus === 'enabled' ? '已开启' : nStatus === 'denied' ? '权限被拒绝' : '未开启') + '</span>' +
      (nStatus === 'enabled' || nStatus === 'off' ? '' : '<span class="small muted">' + nText + '</span>') + '</div>' +
      '<div class="switch-list">' + toggle('evening_report', '晚间日报提醒', '20:00 后仍未上报时提醒') + toggle('morning_tasks', '早间任务提醒', '8:00–10:00 汇总当天待办') + toggle('overdue_tasks', '延期任务提醒', '有逾期未完成的任务时提醒') + '</div></div>' +
      '<div class="card">' + sectionHead('数据', S.isOnline() ? '导出当前账号可见的全部业务数据，用于留档或迁移' : '演示数据只保存在本机浏览器，可导出备份或导入恢复') +
      '<div class="form-actions wrap"><button type="button" class="btn" data-action="export-data">' + icon('download', 15) + '导出 JSON 备份</button>' +
      (!S.isOnline() ? '<button type="button" class="btn" data-action="import-data">' + icon('upload', 15) + '导入备份</button><input type="file" id="import-file" class="visually-hidden" accept=".json,application/json">' +
        '<span class="grow"></span><button type="button" class="btn btn-ghost btn-danger" data-action="reset-data">重置演示数据</button>' : '') + '</div></div>' +
      '</div></div>';
  }

  /* ---------- 表单 schema ---------- */
  const FORMS = {
    projects: { title: '论文 / 课题项目', fields: [
      { k: 'title', l: '项目名称', t: 'text', req: true },
      { k: 'kind', l: '类型', t: 'select', o: ['论文', '课题'], w: 'half' },
      { k: 'lead_id', l: '负责人', t: 'member', w: 'half' },
      { k: 'goal', l: '目标', t: 'text', ph: '例如：投 NeurIPS 2027' },
      { k: 'start_date', l: '开始日期', t: 'date', w: 'half' },
      { k: 'deadline', l: '关键节点', t: 'date', w: 'half', def: function () { return shift(90); } },
      { k: 'progress', l: '当前进度 (%)', t: 'number', min: 0, max: 100, w: 'half' },
      { k: 'notes', l: '关键成果与待办事项', t: 'textarea' }
    ] },
    tasks: { title: '科研任务', fields: [
      { k: 'title', l: '任务名称', t: 'text', req: true },
      { k: 'project_id', l: '关联项目', t: 'project' },
      { k: 'assignee_id', l: '负责人', t: 'member', w: 'half' },
      { k: 'due_date', l: '截止日期', t: 'date', w: 'half', def: function () { return shift(7); } },
      { k: 'priority', l: '优先级', t: 'select', o: ['高', '中', '低'], w: 'half', def: function () { return '中'; } },
      { k: 'status', l: '状态', t: 'select', o: ['todo', 'doing', 'done', 'delayed'], labels: ['待开始', '进行中', '已完成', '已延期'], w: 'half' }
    ] },
    experiments: { title: '实验记录', fields: [
      { k: 'title', l: '记录名称', t: 'text', req: true },
      { k: 'date', l: '实验日期', t: 'date', w: 'half' },
      { k: 'category', l: '实验类型', t: 'select', o: ['实验操作', '样品制备', '仪器表征', '数据验证', '方法开发', '其他'], w: 'half' },
      { k: 'project_id', l: '关联项目', t: 'project', w: 'half' },
      { k: 'task_id', l: '关联任务', t: 'task', w: 'half' },
      { k: 'hypothesis', l: '实验目的 / 假设', t: 'textarea' },
      { k: 'materials', l: '材料与设备', t: 'textarea' },
      { k: 'procedure', l: '实验步骤', t: 'textarea' },
      { k: 'observations', l: '观察记录', t: 'textarea' },
      { k: 'results', l: '实验结果', t: 'textarea' },
      { k: 'conclusion', l: '结论', t: 'textarea' },
      { k: 'next_steps', l: '后续计划', t: 'textarea' }
    ] },
    papers: { title: '文献', fields: [
      { k: 'title', l: '标题', t: 'text', req: true },
      { k: 'category', l: '分类', t: 'select', o: ['待整理', '方法学', '综述', '课题相关', '必读文献', '其他'], w: 'half', def: function () { return '待整理'; } },
      { k: 'authors', l: '作者', t: 'text', w: 'half' },
      { k: 'year', l: '年份', t: 'number', min: 0, max: 2100, w: 'half', def: function () { return new Date().getFullYear(); } },
      { k: 'venue', l: '期刊 / 会议', t: 'text', w: 'half' },
      { k: 'read_state', l: '阅读状态', t: 'select', o: ['待读', '略读', '精读'], w: 'half' },
      { k: 'url', l: '链接或 DOI', t: 'text', ph: 'https://… 或 10.xxxx/…' },
      { k: 'tags', l: '标签（逗号分隔）', t: 'text' },
      { k: 'project_id', l: '关联项目', t: 'project', w: 'half' },
      { k: 'rating', l: '评分 0-5', t: 'number', min: 0, max: 5, w: 'half' },
      { k: 'note', l: '阅读笔记与摘要', t: 'textarea' }
    ] },
    events: { title: '日程', fields: [
      { k: 'title', l: '日程名称', t: 'text', req: true },
      { k: 'date', l: '日期', t: 'date', w: 'half' },
      { k: 'type', l: '类型', t: 'select', o: ['实验', '写作', '组会', '文献', '答辩'], w: 'half' },
      { k: 'project_id', l: '关联项目', t: 'project' }
    ] },
    analyses: { title: '分析记录', fields: [
      { k: 'title', l: '标题', t: 'text', req: true },
      { k: 'tool', l: '工具', t: 'select', o: ['Python', 'Stata', 'R'], w: 'half' },
      { k: 'project_id', l: '关联项目', t: 'project', w: 'half' },
      { k: 'dataset', l: '数据集', t: 'text', w: 'half' },
      { k: 'script', l: '脚本路径', t: 'text', w: 'half' },
      { k: 'result', l: '关键结论', t: 'textarea' }
    ] },
    reviews: { title: '复盘记录', fields: [
      { k: 'period', l: '周期', t: 'text', req: true, def: function () { return '第 ' + isoWeek(new Date()) + ' 周'; } },
      { k: 'content', l: '复盘内容', t: 'textarea' }
    ] },
    protocols: { title: '课题组 Protocol', fields: [
      { k: 'title', l: 'Protocol 标题', t: 'text', req: true },
      { k: 'category', l: '分类', t: 'select', o: ['分子与细胞实验', '空间组学与芯片', '测序与建库', '生信分析流程', '样本与数据规范', '仪器与安全'], w: 'half' },
      { k: 'version', l: '版本号', t: 'number', min: 1, max: 999, w: 'half', def: function () { return 1; } },
      { k: 'purpose', l: '适用范围 / 目的', t: 'text', ph: '例如：适用于组织切片制备与质控' },
      { k: 'summary', l: '目录简介（未授权成员可见）', t: 'text', ph: '简述该 Protocol 的用途，正文步骤仅对授权成员与 PI 可见' },
      { k: 'status', l: '状态', t: 'select', o: ['active', 'archived'], labels: ['生效中', '已归档'], w: 'half', def: function () { return 'active'; } },
      { k: 'content', l: '详细步骤与正文（受权限保护）', t: 'textarea', req: true }
    ] },
    nudges: { title: '催办', fields: [
      { k: 'recipient_id', l: '催办对象', t: 'member', req: true },
      { k: 'project_id', l: '关联项目', t: 'project', w: 'half' },
      { k: 'task_id', l: '关联任务', t: 'task', w: 'half' },
      { k: 'due_date', l: '希望完成日期', t: 'date', w: 'half', def: function () { return shift(3); } },
      { k: 'priority', l: '优先级', t: 'select', o: ['高', '中', '低'], w: 'half', def: function () { return '中'; } },
      { k: 'channels', l: '通知方式', t: 'select', o: ['email', 'in_app'], labels: ['工作台通知 + 实验室域名邮箱直达（推荐）', '仅工作台页面通知'], def: function () { return 'email'; } },
      { k: 'message', l: '催办内容', t: 'textarea', req: true }
    ] },
    members: { title: '课题组成员', fields: [
      { k: 'name', l: '姓名', t: 'text', req: true },
      { k: 'role', l: '角色', t: 'text', w: 'half', ph: '例如：硕士生 · 一年级' },
      { k: 'email', l: '邮箱', t: 'text', w: 'half' }
    ] }
  };
  function openForm(collection, id, defaults) {
    const schema = FORMS[collection];
    if (!schema) return;
    const item = id ? S.find(collection, id) : (defaults || {});
    if (!item) return;
    const me = AuthAdapter.current() || {};
    const fields = schema.fields.map(function (f) {
      let v = item[f.k];
      if (v == null) v = f.def ? f.def() : (f.t === 'date' ? today() : (f.t === 'number' ? 0 : ''));
      if (Array.isArray(v)) v = v.join('，');
      let control = '';
      if (f.t === 'select') {
        control = '<select id="fld-' + f.k + '">' + f.o.map(function (o, i) {
          return '<option value="' + esc(o) + '" ' + (String(v) === String(o) ? 'selected' : '') + '>' + esc((f.labels && f.labels[i]) || o) + '</option>';
        }).join('') + '</select>';
      } else if (f.t === 'member') {
        const chosen = v || me.id;
        control = '<select id="fld-' + f.k + '">' + S.list('members').filter(function (m) { return m.status !== 'disabled' || m.id === chosen; }).map(function (m) {
          return '<option value="' + esc(m.id) + '" ' + (chosen === m.id ? 'selected' : '') + '>' + esc(m.name) + '</option>';
        }).join('') + '</select>';
      } else if (f.t === 'project') {
        control = '<select id="fld-' + f.k + '"><option value="">未关联</option>' + S.list('projects').map(function (p) {
          return '<option value="' + esc(p.id) + '" ' + (v === p.id ? 'selected' : '') + '>' + esc(p.title) + '</option>';
        }).join('') + '</select>';
      } else if (f.t === 'task') {
        control = '<select id="fld-' + f.k + '"><option value="">未关联</option>' + S.list('tasks').map(function (t) {
          return '<option value="' + esc(t.id) + '" ' + (v === t.id ? 'selected' : '') + '>' + esc(t.title) + '</option>';
        }).join('') + '</select>';
      } else if (f.t === 'textarea') {
        control = '<textarea id="fld-' + f.k + '" rows="3">' + esc(v) + '</textarea>';
      } else {
        control = '<input type="' + f.t + '" id="fld-' + f.k + '" value="' + esc(v) + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') +
          (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.req ? ' required' : '') + (f.options ? ' list="dl-' + f.k + '" autocomplete="off"' : '') + '>' +
          (f.options ? '<datalist id="dl-' + f.k + '">' + f.options().map(function (o) { return '<option value="' + esc(o) + '"></option>'; }).join('') + '</datalist>' : '');
      }
      return '<label class="field ' + (f.w === 'half' ? '' : 'full') + '"><span>' + esc(f.l) + (f.req ? '<i class="req">*</i>' : '') + '</span>' + control + '</label>';
    }).join('');
    showModal('<form class="modal-form" id="modal-form" data-collection="' + collection + '" data-id="' + esc(id || '') + '" novalidate>' +
      '<div class="modal-head"><h3>' + (id ? '编辑' : '新建') + schema.title + '</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
      '<div class="modal-body"><div class="form-grid">' + fields + '</div></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button>' +
      '<button type="submit" class="btn btn-primary">保存</button></div></form>');
  }
  async function submitForm(form) {
    const collection = form.dataset.collection, id = form.dataset.id || null;
    const schema = FORMS[collection], obj = {};
    for (const f of schema.fields) {
      const el = form.querySelector('#fld-' + f.k);
      if (!el) continue;
      let v = el.value;
      if (f.t === 'text' || f.t === 'textarea') v = String(v).trim();
      if (f.req && !v) { toast('请填写「' + f.l + '」', 'error'); el.focus(); return; }
      if (f.t === 'number') { v = Number(v) || 0; if (f.min != null) v = Math.max(f.min, v); if (f.max != null) v = Math.min(f.max, v); }
      if (f.k === 'tags') v = String(v).split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (f.k === 'channels') v = [String(v || 'in_app')];
      obj[f.k] = v;
    }
    if (collection === 'projects' && !id) obj.milestones = [];
    if (collection === 'tasks' && !id) obj.completed_at = obj.status === 'done' ? new Date().toISOString() : null;
    if (collection === 'events' && !id) { obj.reminder = true; obj.done = false; }
    if (collection === 'analyses' && !id) obj.created_at = new Date().toISOString();
    if (collection === 'reviews' && !id) obj.created_at = new Date().toISOString();
    if (collection === 'protocols' && !id) { obj.status = obj.status || 'active'; obj.version = Number(obj.version) || 1; }
    if (collection === 'members' && !id) { obj.color = paletteColor(); }
    const button = form.querySelector('[type="submit"]');
    if (button) { button.disabled = true; button.textContent = '保存中…'; }
    let saved;
    try {
      saved = id ? await S.updateAsync(collection, id, obj) : await S.createAsync(collection, obj);
    } catch (err) {
      if (button) { button.disabled = false; button.textContent = '保存'; }
      toast('保存失败：' + (err && err.message ? err.message : '请重试'), 'error');
      return;
    }
    state.flashId = saved && saved.id;
    closeModal(); toast(id ? '已更新' : '已创建', 'success'); render();
  }
  function paletteColor() {
    const c = ['#3B82F6', '#8B5CF6', '#22C55E', '#F59E0B', '#EC4899', '#0EA5E9'];
    return c[S.list('members').length % c.length];
  }
  let modalReturnFocus = null;
  function showModal(inner, opts) {
    const o = opts || {};
    modalReturnFocus = document.activeElement;
    document.getElementById('modal-root').innerHTML = '<div class="modal-mask" data-action="mask"><div class="modal' + (o.cls ? ' ' + o.cls : '') + '" role="dialog" aria-modal="true">' + inner + '</div></div>';
    if (o.focusSelector) {
      const target = document.querySelector('#modal-root ' + o.focusSelector);
      if (target) target.focus();
      return;
    }
    const first = document.querySelector('#modal-root input:not([type=hidden]), #modal-root textarea, #modal-root select');
    if (first) { first.focus(); if (first.select && first.type === 'text') first.select(); }
  }
  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
    if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
    modalReturnFocus = null;
  }
  function modalOpen() { return Boolean(document.getElementById('modal-root').firstChild); }

  /* ---------- 阶段任务 ---------- */
  function openMilestoneForm(projectId) {
    const p = project(projectId);
    if (!p) return;
    showModal('<form class="modal-form" id="milestone-form" data-id="' + esc(projectId) + '" novalidate>' +
      '<div class="modal-head"><h3>添加阶段任务</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
      '<div class="modal-body"><div class="small muted form-lead">' + esc(p.title) + '</div><div class="form-grid">' +
      '<label class="field full"><span>阶段名称<i class="req">*</i></span><input type="text" id="ms-title" maxlength="120" placeholder="例如：完成基线复现"></label>' +
      '<label class="field full"><span>计划完成日期</span><input type="date" id="ms-due" value="' + shift(14) + '"></label></div></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">添加</button></div></form>');
  }
  function saveMilestones(projectId, change) {
    const p = project(projectId);
    if (!p) return;
    const list = arr(p.milestones).map(function (m) { return Object.assign({}, m); });
    change(list);
    list.sort(function (a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); });
    S.update('projects', projectId, { milestones: list });
    render();
  }

  /* ---------- 搜索与跳转 ---------- */
  const palette = { open: false, items: [], index: 0 };
  function jumpTo(view, id) {
    if (view === 'tasks') { state.taskQuery = ''; state.taskProject = ''; state.taskAssignee = ''; }
    if (view === 'papers') { state.paperQuery = ''; state.paperFilter = '全部'; }
    if (view === 'experiments') state.experimentQuery = '';
    if (view === 'projects') state.projectFilter = '全部';
    if (view === 'rules') { state.ruleCategory = '全部'; state.ruleQuery = ''; }
    if (view === 'knowledge') { state.knowledgeTab = '全部已发布'; state.knowledgeQuery = ''; }
    if (view === 'meetings') { state.meetingType = '全部'; state.meetingPresenter = ''; state.meetingQuery = ''; }
    if (view === 'ideas') { state.ideaDomain = '全部'; state.ideaStatus = '全部'; state.ideaQuery = ''; }
    if (view === 'calendar') {
      const e = S.find('events', id);
      if (e && e.date) {
        const target = new Date(e.date + 'T00:00:00'); target.setDate(target.getDate() - (target.getDay() + 6) % 7);
        state.calMode = 'week'; state.calOffset = Math.round((target - startOfWeek(0)) / (7 * 86400000));
      }
    }
    state.flashId = id;
    setView(view);
  }
  function paletteItems(query) {
    const q = query.trim().toLowerCase(), out = [];
    const hit = function (text) { return String(text || '').toLowerCase().indexOf(q) >= 0; };
    const push = function (item) { out.push(item); };
    NAV.forEach(function (g) {
      g.items.forEach(function (it) {
        if (!q || hit(it.label) || hit(g.group) || hit(it.id)) push({ icon: it.icon, label: it.label, hint: '前往 · ' + g.group, run: function () { setView(it.id); } });
      });
    });
    const quickActions = [
      { label: '今日上报', icon: 'edit', run: goReport },
      { label: '新建任务', icon: 'plus', run: function () { setView('tasks'); openForm('tasks'); } },
      { label: '新建项目', icon: 'plus', run: function () { setView('projects'); openForm('projects'); } },
      { label: '添加文献', icon: 'plus', run: function () { setView('papers'); openForm('papers'); } },
      { label: 'EndNote 批量导入文献', icon: 'upload', run: function () { setView('papers'); openEndnoteBatchModal(); } },
      { label: '导入 Zotero 文献', icon: 'upload', run: function () { setView('papers'); openZoteroImport(); } },
      { label: '投稿知识文章', icon: 'library', run: function () { setView('knowledge'); openKnowledgeFormModal(null); } },
      { label: '上传组会 PPT', icon: 'slides', run: function () { setView('meetings'); openMeetingUploadModal(); } },
      { label: '发布新灵感', icon: 'bulb', run: function () { hub.ideaComposerOpen = true; setView('ideas'); setTimeout(function () { const inp = document.getElementById('idea-title-inp'); if (inp) inp.focus(); }, 40); } },
      { label: '新建日程', icon: 'plus', run: function () { setView('calendar'); openForm('events'); } },
      { label: '新建实验记录', icon: 'plus', run: function () { setView('experiments'); openForm('experiments'); } },
      { label: '打开实验计时器', icon: 'timer', run: function () { if (window.LabTimers) window.LabTimers.toggle(true); } },
      { label: '键盘快捷键', icon: 'keyboard', run: function () { openShortcuts(); } }
    ];
    if (canManageLab()) quickActions.splice(6, 0, { label: '发布规章制度', icon: 'policy', run: function () { setView('rules'); openRuleModal(null); } });
    quickActions.forEach(function (a) { if (!q || hit(a.label)) push({ icon: a.icon, label: a.label, hint: '操作', run: a.run }); });
    if (!q) return out;
    const sources = [
      ['projects', 'projects', 'folder', '项目', function (p) { return [p.title, p.goal, p.notes]; }, function (p) { return p.kind + ' · 进度 ' + (Number(p.progress) || 0) + '%'; }],
      ['tasks', 'tasks', 'check', '任务', function (t) { return [t.title]; }, function (t) { return statusText(t.status) + ' · ' + member(t.assignee_id).name; }],
      ['papers', 'papers', 'book', '文献', function (p) { return [p.title, p.authors, arr(p.tags).join(' '), p.venue, p.doi, p.url]; }, function (p) { return [p.authors, p.year].filter(Boolean).join(' · '); }],
      ['experiments', 'experiments', 'flask', '实验', function (r) { return [r.title, r.conclusion, r.results]; }, function (r) { return fmt(r.date || r.created_at); }],
      ['events', 'calendar', 'calendar', '日程', function (e) { return [e.title]; }, function (e) { return fmt(e.date) + ' · ' + e.type; }],
      ['analyses', 'analyses', 'chart', '分析', function (a) { return [a.title, a.dataset, a.script, a.result]; }, function (a) { return a.tool; }]
    ];
    sources.forEach(function (src) {
      S.list(src[0]).filter(function (row) { return src[4](row).some(hit); }).slice(0, 5).forEach(function (row) {
        push({ icon: src[2], label: row.title, sub: src[5](row), hint: src[3], run: function () { jumpTo(src[1], row.id); } });
      });
    });
    hub.rules.filter(function (r) { return [r.title, r.category, r.content].some(hit); }).slice(0, 4).forEach(function (r) {
      push({ icon: 'policy', label: r.title, sub: r.category + ' · v' + (r.version || '1.0'), hint: '规章制度', run: function () { jumpTo('rules', r.id); } });
    });
    hub.knowledge.filter(function (p) { return p.status === 'approved' && [p.title, p.category, p.summary, arr(p.tags).join(' ')].some(hit); }).slice(0, 4).forEach(function (p) {
      push({ icon: 'library', label: p.title, sub: p.category + ' · ' + (p.author_name || '成员'), hint: '公共知识库', run: function () { jumpTo('knowledge', p.id); openKnowledgeReaderModal(p.id); } });
    });
    hub.meetings.filter(function (m) { return [m.title, m.presenter_name, m.session_type, m.summary].some(hit); }).slice(0, 4).forEach(function (m) {
      push({ icon: 'slides', label: m.title, sub: [m.meeting_date, m.presenter_name].filter(Boolean).join(' · '), hint: '组会 PPT', run: function () { jumpTo('meetings', m.id); } });
    });
    hub.ideas.filter(function (i) { return [i.title, i.domain, i.content, i.author_name].some(hit); }).slice(0, 4).forEach(function (i) {
      push({ icon: 'bulb', label: i.title, sub: i.domain + ' · ' + (i.author_name || '成员'), hint: '灵感墙', run: function () { jumpTo('ideas', i.id); } });
    });
    return out;
  }
  function renderPaletteList() {
    const list = document.getElementById('pal-list');
    if (!list) return;
    palette.items = paletteItems(val('pal-q'));
    palette.index = Math.min(palette.index, Math.max(0, palette.items.length - 1));
    list.innerHTML = palette.items.length ? palette.items.map(function (it, i) {
      return '<button type="button" class="pal-item ' + (i === palette.index ? 'active' : '') + '" role="option" aria-selected="' + (i === palette.index) + '" data-action="pal-run" data-index="' + i + '">' +
        '<span class="pal-icon">' + icon(it.icon, 16) + '</span><span class="pal-text"><span class="pal-label">' + esc(it.label) + '</span>' + (it.sub ? '<span class="pal-sub">' + esc(it.sub) + '</span>' : '') + '</span>' +
        '<span class="pal-hint">' + it.hint + '</span></button>';
    }).join('') : '<div class="empty">没有找到匹配的内容</div>';
    const active = list.querySelector('.pal-item.active');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }
  function openPalette() {
    closeSidebar();
    palette.open = true; palette.index = 0;
    document.getElementById('palette-root').innerHTML = '<div class="palette-mask" data-action="close-palette"><div class="palette" role="dialog" aria-modal="true" aria-label="搜索与跳转">' +
      '<div class="pal-input">' + icon('search', 18) + '<input type="text" id="pal-q" autocomplete="off" spellcheck="false" placeholder="搜索项目、任务、文献、实验记录，或输入页面名称" aria-label="搜索"><kbd>Esc</kbd></div>' +
      '<div class="pal-list" id="pal-list" role="listbox"></div>' +
      '<div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span></div></div></div>';
    renderPaletteList();
    document.getElementById('pal-q').focus();
  }
  function closePalette() { palette.open = false; document.getElementById('palette-root').innerHTML = ''; }
  function runPalette(index) {
    const item = palette.items[index];
    if (!item) return;
    closePalette();
    item.run();
  }

  /* ---------- AI 流程 ---------- */
  function readReport() {
    state.reportForm = { date: val('rf-date'), projectId: val('rf-project'), hours: val('rf-hours'), content: val('rf-content') };
    return state.reportForm;
  }
  function resetReport(projectId) {
    state.reportForm = { date: today(), projectId: projectId, hours: 6, content: '' };
  }
  function goReport() {
    setView('daily');
    const box = document.getElementById('rf-content');
    if (box) box.focus();
  }
  function validReport(f) {
    if (!f.content || f.content.trim().length < 8) { toast('请先填写今天做了什么（至少 8 个字）', 'error'); return false; }
    return true;
  }
  function generateAI() {
    const f = readReport();
    if (!validReport(f)) return;
    state.aiLoading = true; state.aiDraft = null; render();
    const payload = {
      date: f.date, member: AuthAdapter.current(), content: f.content.trim(), hours: Number(f.hours) || 0, projectId: f.projectId,
      context: { projects: S.list('projects'), tasks: S.list('tasks') }
    };
    const job = window.LabAI.summarize(payload);
    setTimeout(function () {
      Promise.resolve(job).then(function (res) {
        state.aiDraft = { payload: payload, res: res };
        state.aiLoading = false;
        render();
      }).catch(function (err) {
        state.aiLoading = false;
        render();
        toast('AI 汇总失败：' + (err && err.message ? err.message : '请检查服务端配置'), 'error');
      });
    }, 420);
  }
  function saveLogDirect() {
    const f = readReport(), me = AuthAdapter.current();
    if (!validReport(f) || !me) return;
    state.savingLog = true; render();
    Promise.resolve(S.createAsync('logs', {
      date: f.date || today(), author_id: me.id, project_id: f.projectId === 'auto' ? '' : f.projectId, project_ids: f.projectId && f.projectId !== 'auto' ? [f.projectId] : [], content: f.content.trim(), hours: Number(f.hours) || 0,
      summary: null, applied: false, created_at: new Date().toISOString()
    })).then(function () {
      state.savingLog = false; state.aiDraft = null; resetReport(f.projectId);
      toast('已保存上报', 'success'); render();
    }).catch(function (err) {
      state.savingLog = false; render(); toast('保存上报失败：' + (err && err.message ? err.message : '请重试'), 'error');
    });
  }
  function localWeekly() {
    const logs = recentLogs().filter(function (l) { return diffDays(l.date) > -7 && diffDays(l.date) <= 0; });
    const hours = logs.reduce(function (n, l) { return n + (Number(l.hours) || 0); }, 0);
    return {
      summary: '本周共记录 ' + logs.length + ' 条日报，累计投入 ' + hours + ' 小时。', highlights: logs.slice(0, 5).map(function (l) { return l.content; }),
      blockers: [], nextSteps: ['继续按项目补充可量化结果，并在周报中确认下周目标。'], source: 'demo'
    };
  }
  function generateWeekly() {
    if (state.weeklyLoading) return;
    if (!S.isOnline()) { state.weeklyDraft = localWeekly(); render(); return; }
    state.weeklyLoading = true; state.weeklyDraft = null; render();
    S.weeklySummary({ period: today() }).then(function (result) {
      state.weeklyDraft = result; state.weeklyLoading = false; render();
    }).catch(function (err) {
      state.weeklyLoading = false; render(); toast('周报生成失败：' + (err && err.message ? err.message : '请重试'), 'error');
    });
  }
  function weeklyText(w) {
    const part = function (title, items) { return arr(items).length ? '\n\n' + title + '\n' + arr(items).map(function (x) { return '- ' + x; }).join('\n') : ''; };
    return weekPeriodLabel() + '\n\n' + (w.summary || '') + part('本周亮点', w.highlights) + part('阻塞点', w.blockers) + part('下周建议', w.nextSteps);
  }
  function saveWeekly() {
    const w = state.weeklyDraft;
    if (!w) return;
    const me = AuthAdapter.current() || {};
    Promise.resolve(S.createAsync('weekly_reports', { period: weekPeriodLabel(), content: w.summary || '', summary: w, created_by: me.id, created_at: new Date().toISOString() })).then(function () {
      state.weeklyDraft = null; toast('周报已存档', 'success'); render();
    }).catch(function (err) { toast('存档失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
  }
  function applyAI() {
    const d = state.aiDraft;
    if (!d) return;
    if (S.isOnline()) {
      state.aiLoading = true; render();
      S.applyDailySummary(d.payload, d.res).then(function () {
        state.aiDraft = null; state.aiLoading = false;
        resetReport(d.payload.projectId);
        toast('已保存上报，并由服务器回写项目进度与任务状态', 'success'); render();
      }).catch(function (err) {
        state.aiLoading = false; render(); toast('保存上报失败：' + (err && err.message ? err.message : '请重试'), 'error');
      });
      return;
    }
    arr(d.res.taskUpdates).forEach(function (u) {
      S.update('tasks', u.taskId, { status: u.to, completed_at: u.to === 'done' ? new Date().toISOString() : null });
    });
    arr(d.res.progress).forEach(function (p) {
      const pr = S.find('projects', p.projectId);
      if (pr) S.update('projects', pr.id, { progress: Math.min(100, Math.max(0, Number(pr.progress) + Number(p.delta))) });
    });
    const pids = arr(d.res.progress).map(function (x) { return x.projectId; }).filter(Boolean);
    const pid = pids[0] || (d.payload.projectId === 'auto' ? '' : d.payload.projectId);
    S.create('logs', {
      date: d.payload.date, author_id: d.payload.member.id, project_id: pid, project_ids: pids.length ? pids : (pid ? [pid] : []),
      content: d.payload.content, hours: d.payload.hours, summary: d.res, applied: true, created_at: new Date().toISOString()
    });
    state.aiDraft = null;
    resetReport(d.payload.projectId);
    toast('已保存上报，并回写项目进度与任务状态', 'success');
    render();
  }

  /* ---------- 渲染 ---------- */
  const helpers = { S, esc, toast, render, confirmDialog, showModal, closeModal, icon, iconBtn, fmt, chips, sectionHead };
  const resources = window.LabResources.create(helpers);
  const discussion = window.LabWall.create(helpers);
  const VIEWS = {
    overview: viewOverview, daily: viewDaily, projects: viewProjects, tasks: viewTasks,
    experiments: viewExperiments, papers: viewPapers, calendar: viewCalendar, analyses: viewAnalyses, reviews: viewReviews,
    nudges: viewNudges, mailbox: viewMailbox, ideas: viewIdeas, wall: viewWall,
    protocols: viewProtocols, knowledge: viewKnowledge, meetings: viewMeetings, rules: viewRules,
    resources: resources.view, members: viewMembers, settings: viewSettings
  };
  function refreshViewData(v) {
    if (!S.isOnline() || !S.isAuthenticated()) return;
    if (v === 'rules') loadRules(false);
    else if (v === 'knowledge') loadKnowledge(false);
    else if (v === 'meetings') loadMeetings(false);
    else if (v === 'ideas') loadIdeas(false);
    else if (v === 'wall') loadWall(false);
    else if (v === 'mailbox') { loadMail(false); loadMeetingRequests(true); }
    else if (v === 'nudges') loadMeetingRequests(true);
  }
  function render() {
    const root = document.getElementById('view');
    // 重绘会替换输入框：记住焦点与光标位置，搜索时才能连续输入
    const active = document.activeElement;
    const keep = active && active.id && root.contains(active) ? { id: active.id, start: active.selectionStart, end: active.selectionEnd } : null;
    Charts.reset();
    renderBrand(); renderNav(); renderMemberSwitch(); renderTopbar();
    root.innerHTML = (VIEWS[state.view] || viewOverview)();
    renderPetWidget();
    if (state.view === 'settings') Branding.mount(root, S.workspace());
    root.dataset.view = state.view;
    if (state.renderedView !== state.view) {
      root.classList.remove('view-enter'); void root.offsetWidth; root.classList.add('view-enter');
      state.renderedView = state.view;
      if (window.LabFX) window.LabFX.countUp(root);
    }
    Charts.mount(root);
    if (keep) {
      const el = document.getElementById(keep.id);
      if (el) { el.focus(); try { el.setSelectionRange(keep.start, keep.end); } catch (_) { /* date、number 等输入框不支持选区 */ } }
    }
    if (state.flashId) {
      const target = Array.prototype.find.call(root.querySelectorAll('[data-row-id]'), function (el) { return el.dataset.rowId === state.flashId; });
      state.flashId = null;
      if (target) { target.classList.add('flash'); if (target.scrollIntoView) target.scrollIntoView({ block: 'center' }); }
    }
  }
  function openSidebar() { document.getElementById('app').classList.add('nav-open'); }
  function closeSidebar() { document.getElementById('app').classList.remove('nav-open'); }
  function setView(v) {
    if (!TITLES[v]) return;
    closeSidebar();
    const changed = state.view !== v;
    state.view = v;
    if (location.hash !== '#/' + v) location.hash = '#/' + v;
    render();
    refreshViewData(v);
    if (changed && !state.flashId) window.scrollTo(0, 0);
  }
  async function uploadExperimentFiles(input) {
    const experimentId = input.dataset.experimentId;
    const files = Array.prototype.slice.call(input.files || []);
    input.value = '';
    if (!files.length) return;
    let uploaded = 0, failed = [];
    toast('正在上传 ' + files.length + ' 个附件…');
    for (const file of files) {
      try { await S.uploadAttachment(experimentId, file); uploaded++; }
      catch (err) { failed.push(file.name + '：' + err.message); }
    }
    try { await S.refresh(); } catch (_) {}
    render();
    if (failed.length) toast(uploaded ? '已上传 ' + uploaded + ' 个，失败 ' + failed.length + ' 个' : failed[0], 'error');
    else toast('已上传 ' + uploaded + ' 个附件', 'success');
  }
  async function downloadExperimentFile(button) {
    try {
      const blob = await S.downloadAttachment(button.dataset.experimentId, button.dataset.attachmentId);
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = button.dataset.filename || '实验附件';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (err) { toast('下载失败：' + err.message, 'error'); }
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = filename || '下载文件';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }
  const PETS = LabPet.characters;
  const petArt = {};
  Object.keys(PETS).forEach(function (id) {
    petArt[id] = (window.LabPetAnimals && window.LabPetAnimals(id)) ||
      (window.LabPetPeople && window.LabPetPeople(id)) || PETS[id].emoji;
  });
  function petChoices(selected) {
    return ['动物伙伴', '原创角色'].map(function (group) {
      const ids = Object.keys(PETS).filter(id => PETS[id].group === group);
      const title = group === '原创角色' ? '原创二次元' : group;
      return '<h4 class="pet-group">' + title + '<small>' + ids.length + '</small></h4>' +
        '<div class="pet-choices" role="group" aria-label="' + title + '">' + ids.map(function (id) {
          return '<button type="button" class="pet-choice" data-action="pref-pet" data-id="' + id +
            '" aria-pressed="' + (selected === id) + '"><span aria-hidden="true">' + petArt[id] + '</span>' +
            esc(PETS[id].name) + '</button>';
        }).join('') + '</div>';
    }).join('');
  }
  let petPanelOpen = false, petShopOpen = false, petActionBusy = false;
  let petDrag = null, petSuppressClickUntil = 0, petLine = '';
  let petWanderTimer = 0, petMotionTimer = 0, petBubbleTimer = 0;
  const PET_ACTION_LINES = {
    feed: ['咔嚓咔嚓，好吃！', '谢谢你给我准备点心。', '吃饱啦，继续陪你工作。'],
    play: ['玩得好开心，再来一次！', '这圈跑完，灵感也动起来了。', '你笑了，我也开心。'],
    clean: ['洗完澡清清爽爽。', '泡泡香香，心情亮亮。'],
    sleep: ['我眯一会儿，醒来继续陪你。', '补充好能量啦。'],
    pet: ['被摸摸的感觉真好。', '我也给你一个小小拥抱。'],
    daily: ['今日陪伴奖励到账啦！'],
    buy: ['零食补充成功，记得按时开饭。']
  };
  function savePersonalPreferences(patch) {
    const previous = S.preferences();
    if (patch.accent !== undefined || patch.skin !== undefined || patch.accentColor !== undefined) {
      applyAccentTheme(Object.assign({}, previous, patch));
    }
    if (patch.reducedMotion !== undefined) document.documentElement.toggleAttribute('data-reduced-motion', Boolean(patch.reducedMotion));
    return S.setPreferences(patch).then(function (updated) {
      applyAccentTheme(updated);
      render();
      toast('个性化设置已保存', 'success');
    }).catch(function (err) {
      applyAccentTheme(previous);
      document.documentElement.toggleAttribute('data-reduced-motion', Boolean(previous.reducedMotion));
      render();
      toast('设置保存失败：' + err.message, 'error');
    });
  }
  function petStatRow(label, value, key) {
    const score = Math.max(0, Math.min(100, Number(value) || 0));
    return '<div class="pet-stat pet-stat-' + key + '"><span>' + label + '</span><div class="pet-stat-track"><i style="--pet-value:' + score + '%"></i></div><b>' + score + '</b></div>';
  }
  function renderPetPanel(pet, petState) {
    const mood = LabPet.mood(petState), todayKey = new Date().toISOString().slice(0, 10);
    const claimed = petState.lastDailyReward === todayKey;
    const foodCards = Object.keys(LabPet.foods).map(function (id) {
      const food = LabPet.foods[id], count = petState.inventory[id] || 0;
      return '<button type="button" class="pet-food" data-action="pet-act" data-pet-kind="feed" data-pet-food="' + id + '" ' + (petActionBusy || !count ? 'disabled' : '') + '>' +
        '<span class="pet-food-emoji">' + food.emoji + '</span><span class="pet-food-name">' + food.name + '</span><small>×' + count + '</small></button>';
    }).join('');
    const shop = petShopOpen ? '<div class="pet-shop-list"><div class="pet-shop-title">小卖部 · 金币 ' + petState.coins + '</div>' +
      Object.keys(LabPet.foods).map(function (id) {
        const food = LabPet.foods[id];
        return '<div class="pet-shop-item"><span>' + food.emoji + ' ' + food.name + '<small>' + food.price + ' 金币</small></span><button type="button" class="btn btn-sm" data-action="pet-buy" data-pet-food="' + id + '" ' + (petActionBusy || petState.coins < food.price || petState.inventory[id] >= 99 ? 'disabled' : '') + '>买一个</button></div>';
      }).join('') + '</div>' : '';
    return '<section class="pet-panel" id="pet-panel" role="dialog" aria-label="' + esc(pet.name) + '的互动面板">' +
      '<div class="pet-panel-head"><div><strong>' + esc(pet.name) + '的小窝</strong><small>' + mood.emoji + ' ' + mood.label + ' · 金币 ' + petState.coins + '</small></div>' +
      '<button type="button" class="pet-panel-close" data-action="pet-close" aria-label="关闭互动面板">×</button></div>' +
      '<div class="pet-stats">' + petStatRow('饱腹', petState.hunger, 'hunger') + petStatRow('开心', petState.happiness, 'happy') +
        petStatRow('活力', petState.energy, 'energy') + petStatRow('清爽', petState.cleanliness, 'clean') + '</div>' +
      '<p class="pet-dialogue" aria-live="polite">' + esc(petLine || pet.lines[Math.floor(Math.random() * pet.lines.length)]) + '</p>' +
      '<div class="pet-section-label">喂点好吃的</div><div class="pet-food-row">' + foodCards + '</div>' +
      '<div class="pet-care-actions">' +
        '<button type="button" data-action="pet-act" data-pet-kind="play" ' + (petActionBusy || petState.energy < 12 ? 'disabled' : '') + '>🎾 玩耍</button>' +
        '<button type="button" data-action="pet-act" data-pet-kind="clean" ' + (petActionBusy ? 'disabled' : '') + '>🫧 洗澡</button>' +
        '<button type="button" data-action="pet-act" data-pet-kind="sleep" ' + (petActionBusy || petState.energy >= 100 ? 'disabled' : '') + '>🌙 休息</button>' +
        '<button type="button" data-action="pet-act" data-pet-kind="pet" ' + (petActionBusy ? 'disabled' : '') + '>💛 摸摸</button>' +
      '</div>' +
      '<div class="pet-stage-actions"><button type="button" data-action="pet-motion" data-motion="greet">👋 打招呼</button><button type="button" data-action="pet-motion" data-motion="jump">✨ 跳一跳</button><button type="button" data-action="pet-motion" data-motion="walk">🚶 散步</button></div>' +
      shop +
      '<div class="pet-panel-foot"><button type="button" class="pet-link" data-action="pet-shop">' + (petShopOpen ? '收起小卖部' : '🧺 零食小卖部') + '</button>' +
        '<button type="button" class="pet-link" data-action="pet-act" data-pet-kind="daily" ' + (petActionBusy || claimed ? 'disabled' : '') + '>' + (claimed ? '✓ 今日已签到' : '🎁 签到 +金币和小鱼干') + '</button></div>' +
      '<div class="pet-panel-hint">按住伙伴可拖动 · <button type="button" class="pet-link" data-action="pet-reset-position">放回角落</button> · <button type="button" class="pet-link" data-action="pet-choose">换伙伴</button></div>' +
    '</section>';
  }
  const petMotionMedia = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let petSpot = null, petWalk = null, petOwner = '', petCharacter = '';
  function petMotionReduced() { return petMotionMedia.matches || document.documentElement.hasAttribute('data-reduced-motion'); }
  function petLimits(dock) { return { x: Math.max(0, innerWidth - dock.offsetWidth - 16), y: Math.max(0, innerHeight - dock.offsetHeight - 16) }; }
  function petPercent(dock, left, top) {
    const limits = petLimits(dock);
    const ratio = (value, range) => Math.round(Math.min(100, Math.max(0, (value - 8) * 100 / Math.max(1, range))));
    return { x: ratio(left, limits.x), y: ratio(top, limits.y) };
  }
  function stopPetMotion(dock) {
    if (petWalk) {
      const rect = dock.getBoundingClientRect(); petSpot = petPercent(dock, rect.left, rect.top);
      cancelAnimationFrame(petWalk.frame); petWalk = null;
      // Freeze at the visible point, not at the CSS transition's destination.
      dock.style.transition = 'none';
      dock.style.left = rect.left + 'px'; dock.style.top = rect.top + 'px';
    }
    clearTimeout(petMotionTimer); clearTimeout(petBubbleTimer);
    petMotionTimer = petBubbleTimer = 0; petLine = '';
    delete dock.dataset.motion;
    dock.classList.remove('pet-facing-left', 'pet-is-walking');
    const bubble = dock.querySelector('.pet-speech-bubble'); if (bubble) bubble.remove();
    const effect = dock.querySelector('.pet-effect'); if (effect) effect.remove();
    dock.style.transition = '';
  }
  function positionPetWidget() {
    const dock = document.getElementById('pet-companion');
    if (!dock || dock.hidden || petDrag || petWalk) return;
    const position = petSpot || S.preferences().petPosition;
    if (!position || !Number.isFinite(Number(position.x)) || !Number.isFinite(Number(position.y))) {
      dock.classList.remove('is-positioned'); dock.style.left = ''; dock.style.top = '';
      dock.style.right = ''; dock.style.bottom = '';
    } else {
      const maxLeft = Math.max(8, window.innerWidth - dock.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - dock.offsetHeight - 8);
      dock.classList.add('is-positioned');
      dock.style.left = Math.round(8 + Math.max(0, maxLeft - 8) * Math.max(0, Math.min(100, Number(position.x))) / 100) + 'px';
      dock.style.top = Math.round(8 + Math.max(0, maxTop - 8) * Math.max(0, Math.min(100, Number(position.y))) / 100) + 'px';
      dock.style.right = 'auto'; dock.style.bottom = 'auto';
    }
    if (petPanelOpen) positionPetPanel();
    const bubble = dock.querySelector('.pet-speech-bubble');
    if (bubble) {
      const rect = dock.getBoundingClientRect(), half = bubble.offsetWidth / 2 + 8;
      bubble.style.left = (Math.min(innerWidth - half, Math.max(half, rect.left + rect.width / 2)) - rect.left) + 'px';
      bubble.classList.toggle('below', rect.top < bubble.offsetHeight + 50);
    }
  }
  function positionPetPanel() {
    const dock = document.getElementById('pet-companion'), panel = document.getElementById('pet-panel');
    if (!dock || !panel) return;
    const pet = dock.querySelector('[data-pet-drag-handle]') || dock;
    const anchor = pet.getBoundingClientRect(), width = panel.offsetWidth;
    const leftSpace = anchor.left - 20, rightSpace = innerWidth - anchor.right - 20;
    const header = document.querySelector('.topbar'), safeTop = Math.max(12, (header ? header.getBoundingClientRect().bottom : 0) + 8);
    const above = anchor.top - safeTop - 12, below = innerHeight - anchor.bottom - 20, side = Math.max(leftSpace, rightSpace) >= width;
    const outer = panel.offsetHeight - panel.clientHeight;
    const available = Math.min(560, side ? innerHeight - safeTop - 8 : Math.max(above, below));
    let maxHeight = Math.max(40, available - outer);
    panel.style.maxHeight = maxHeight + 'px';
    if (panel.offsetHeight > available) {
      maxHeight = Math.max(40, maxHeight - (panel.offsetHeight - available));
      panel.style.maxHeight = maxHeight + 'px';
    }
    const height = panel.offsetHeight;
    const left = side ? (leftSpace >= width ? anchor.left - width - 12 : anchor.right + 12) : anchor.left + (anchor.width - width) / 2;
    const top = side ? anchor.top + (anchor.height - height) / 2 : (above > below ? anchor.top - height - 12 : anchor.bottom + 12);
    panel.style.left = Math.max(8, Math.min(innerWidth - width - 8, left)) + 'px';
    panel.style.top = Math.max(safeTop, Math.min(innerHeight - height - 8, top)) + 'px';
  }
  function animatePet(kind, line, duration, effect) {
    const dock = document.getElementById('pet-companion');
    if (!dock || dock.hidden || petDrag) return;
    stopPetMotion(dock);
    petLine = line || (PETS[S.preferences().pet] || PETS.otter).lines[0];
    const dialogue = dock.querySelector('.pet-dialogue');
    if (dialogue) dialogue.textContent = petLine;
    else {
      const bubble = document.createElement('span'); bubble.className = 'pet-speech-bubble'; bubble.setAttribute('role', 'status'); bubble.textContent = petLine;
      dock.querySelector('.pet-speech-area').appendChild(bubble); positionPetWidget();
    }
    if (!petMotionReduced()) {
      void dock.offsetWidth; dock.dataset.motion = kind;
      if (effect) {
        const prop = document.createElement('span'); prop.className = 'pet-effect'; prop.setAttribute('aria-hidden', 'true'); prop.textContent = effect;
        dock.querySelector('.pet-avatar').appendChild(prop);
      }
    }
    petMotionTimer = setTimeout(function () {
      delete dock.dataset.motion; const prop = dock.querySelector('.pet-effect'); if (prop) prop.remove();
      petMotionTimer = 0;
    }, petMotionReduced() ? 0 : duration || 1900);
    petBubbleTimer = setTimeout(function () {
      petLine = '';
      const bubble = dock.querySelector('.pet-speech-bubble'); if (bubble) bubble.remove();
      petBubbleTimer = 0;
    }, 3200);
  }
  function walkPet(manual) {
    const dock = document.getElementById('pet-companion');
    if (!dock || dock.hidden || petDrag || document.hidden || petActionBusy || petWalk) return;
    if (petMotionReduced()) {
      if (manual) animatePet('walk', '已开启减少动画，我就在这里陪你。');
      return;
    }
    if (manual && petPanelOpen) {
      petPanelOpen = false; petShopOpen = false;
      renderPetWidget();
    }
    const rect = dock.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8), maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    const direction = rect.left < maxLeft * .2 ? 1 : rect.left > maxLeft * .8 ? -1 : (Math.random() < .5 ? -1 : 1);
    const dx = Math.round(direction * (48 + Math.random() * Math.min(120, Math.max(48, maxLeft * .22))));
    const dy = Math.round((Math.random() - .5) * Math.min(70, Math.max(24, maxTop * .12)));
    const left = Math.max(8, Math.min(maxLeft, rect.left + dx)), top = Math.max(8, Math.min(maxTop, rect.top + dy));
    if (Math.abs(left - rect.left) < 12 && Math.abs(top - rect.top) < 10) return;
    stopPetMotion(dock);
    dock.style.transition = 'none'; dock.style.left = rect.left + 'px'; dock.style.top = rect.top + 'px'; dock.style.right = dock.style.bottom = 'auto';
    void dock.offsetWidth;
    dock.classList.toggle('pet-facing-left', left < rect.left);
    dock.classList.add('is-positioned', 'pet-is-walking');
    petWalk = { frame: requestAnimationFrame(function () {
      dock.style.transition = 'left 3s ease-in-out, top 3s ease-in-out';
      dock.style.left = left + 'px'; dock.style.top = top + 'px';
      petMotionTimer = setTimeout(finishWalk, 3050);
    }) };
    function finishWalk() {
      petWalk = null;
      dock.classList.remove('pet-is-walking', 'pet-facing-left');
      dock.style.transition = '';
      petSpot = petPercent(dock, left, top);
      petMotionTimer = 0;
      if (manual || Math.random() < .5) animatePet(Math.random() < .45 ? 'wave' : 'jump', manual ? '散步回来啦！要不要一起走走？' : '路过来和你打个招呼！', 1800);
    }
  }
  function schedulePetWander(delay) {
    if (petWanderTimer) clearTimeout(petWanderTimer);
    petWanderTimer = setTimeout(function () {
      const prefs = S.preferences(), dock = document.getElementById('pet-companion');
      if (dock && !dock.hidden && prefs.petWander !== false && !petPanelOpen && !petMotionTimer) walkPet(false);
      schedulePetWander(26000 + Math.random() * 24000);
    }, delay || 12000 + Math.random() * 10000);
  }
  function renderPetWidget() {
    const dock = document.getElementById('pet-companion');
    if (!dock) return;
    const prefs = S.preferences(), petKey = PETS[prefs.pet] ? prefs.pet : 'otter';
    const pet = PETS[petKey] || PETS.otter, petState = prefs.petState || LabPet.advance(null);
    const user = S.currentUser(), userId = user && user.id || '';
    const changed = userId !== petOwner || petKey !== petCharacter;
    const hidden = prefs.petVisible === false || (S.isOnline() && !S.isAuthenticated());
    if (changed || hidden) {
      stopPetMotion(dock); petPanelOpen = petShopOpen = false;
      if (changed) { petOwner = userId; petCharacter = petKey; petSpot = null; }
      if (hidden) { dock.innerHTML = ''; dock.hidden = true; return; }
    }
    dock.hidden = false;
    const mood = LabPet.mood(petState);
    dock.innerHTML = '<div class="pet-speech-area">' + (petLine && !petPanelOpen ? '<span class="pet-speech-bubble" role="status">' + esc(petLine) + '</span>' : '') + '</div>' +
      '<button type="button" class="pet-avatar pet-' + esc(petKey) + '" data-action="pet-open" data-pet-drag-handle aria-label="点击与' + esc(pet.name) + '互动，按住可拖动" aria-expanded="' + Boolean(petPanelOpen) + '"><span class="pet-spark">✦</span><span class="pet-art" aria-hidden="true">' + (petArt[petKey] || petArt.otter) + '</span><span class="pet-name">' + esc(pet.name) + '</span><span class="pet-mood-dot" aria-label="' + esc(mood.label) + '">' + mood.emoji + '</span></button>' +
      (petPanelOpen ? renderPetPanel(pet, petState) : '');
    positionPetWidget();
  }
  async function interactWithPet(action, food) {
    if (petActionBusy) return;
    petActionBusy = true; renderPetWidget();
    try {
      await S.petAction(action, food);
    } catch (err) {
      petLine = err.message || '小伙伴暂时没听清。';
      toast(petLine, 'error');
      return;
    } finally {
      petActionBusy = false; renderPetWidget();
    }
    const lines = PET_ACTION_LINES[action] || PET_ACTION_LINES.pet;
    const motions = { feed: 'eat', play: 'play', clean: 'clean', sleep: 'sleep', pet: 'wave', daily: 'jump', buy: 'jump' };
    const effects = { feed: LabPet.foods[food] && LabPet.foods[food].emoji, play: '🎾', clean: '🫧', sleep: '💤', pet: '💛', daily: '✨', buy: '🎁' };
    animatePet(motions[action], lines[Math.floor(Math.random() * lines.length)], action === 'sleep' ? 2400 : 1950, effects[action]);
  }
  async function downloadPaperFile(button) {
    try { downloadBlob(await S.downloadPaperAttachment(button.dataset.id, button.dataset.fileId), button.dataset.filename || '文献附件'); }
    catch (err) { toast('文献附件下载失败：' + err.message, 'error'); }
  }
  async function uploadPaperFiles(input) {
    const paperId = input.dataset.id, kindSelect = document.getElementById(input.dataset.kindSelectId);
    const kind = kindSelect ? kindSelect.value : 'other', files = Array.prototype.slice.call(input.files || []);
    input.value = '';
    if (!files.length) return;
    let uploaded = 0, failed = [];
    for (const file of files) {
      try { await S.uploadPaperAttachment(paperId, file, kind); uploaded++; }
      catch (err) { failed.push(file.name + '：' + err.message); }
    }
    try { await S.refresh(); } catch (_) {}
    render();
    if (failed.length) toast(uploaded ? '已上传 ' + uploaded + ' 个，失败 ' + failed.length + ' 个' : failed[0], 'error');
    else toast('已上传 ' + uploaded + ' 个附件', 'success');
  }
  async function uploadProtocolFiles(input) {
    const protocolId = input.dataset.id, files = Array.prototype.slice.call(input.files || []);
    input.value = '';
    if (!files.length) return;
    let uploaded = 0, failed = [];
    for (const file of files) {
      try { await S.uploadProtocolAttachment(protocolId, file, 'other'); uploaded++; }
      catch (err) { failed.push(file.name + '：' + err.message); }
    }
    try { await S.refresh(); } catch (_) {}
    render();
    if (failed.length) toast(uploaded ? '已上传 ' + uploaded + ' 个，失败 ' + failed.length + ' 个' : failed[0], 'error');
    else toast('已上传 ' + uploaded + ' 个附件', 'success');
  }
  async function downloadProtocolFile(button) {
    try { downloadBlob(await S.downloadProtocolAttachment(button.dataset.id, button.dataset.fileId), button.dataset.filename || 'Protocol附件'); }
    catch (err) { toast('Protocol 附件下载失败：' + err.message, 'error'); }
  }
  function openPaperShare(paperId) {
    const paper = S.find('papers', paperId), me = S.currentUser();
    if (!paper || !me) return;
    const recipients = S.list('members').filter(function (m) { return m.id !== me.id && m.status !== 'disabled'; });
    if (!recipients.length) { toast('目前没有可分享的成员', 'error'); return; }
    showModal('<form id="paper-share-form" data-paper-id="' + esc(paper.id) + '"><div class="modal-head"><h3>分享文献</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div><div class="modal-body"><p class="small muted">将文献「' + esc(paper.title) + '」及其 PDF、阅读笔记和报告分享给成员。</p><label class="field full"><span>分享给</span><select name="recipient_id" required>' + recipients.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + ' · ' + esc(m.academic_role || m.role) + '</option>'; }).join('') + '</select></label></div><div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">发送</button></div></form>');
  }
  async function protocolAction(button, decision) {
    button.disabled = true;
    try { await S.decideProtocolAccess(button.dataset.id, decision); toast(decision === 'approve' ? '已记录审批' : '已拒绝申请', 'success'); render(); }
    catch (err) { button.disabled = false; toast('审批失败：' + err.message, 'error'); }
  }
  function moveTask(id, status) {
    const t = S.find('tasks', id);
    if (!t || t.status === status) return;
    if (!canEdit('tasks', t)) { toast('只能调整自己负责或创建的任务', 'error'); return; }
    S.update('tasks', t.id, { status: status, completed_at: status === 'done' ? new Date().toISOString() : null });
    state.flashId = t.id;
    toast('已移到「' + statusText(status) + '」', 'success'); render();
  }
  const RECORD_NAMES = { projects: '项目', tasks: '任务', papers: '文献', events: '日程', analyses: '分析记录', experiments: '实验记录', reviews: '复盘记录', logs: '上报记录', weekly_reports: '周报存档', protocols: 'Protocol', nudges: '催办', members: '成员' };
  function removeRecord(c, id) {
    const row = S.find(c, id);
    if (!row) return;
    if (c === 'members' && id === (AuthAdapter.current() || {}).id) { toast('不能移除当前登录成员', 'error'); return; }
    const name = String(row.title || row.period || row.name || '').slice(0, 30);
    let body = '此操作不可撤销。';
    if (c === 'projects') {
      const linked = S.list('tasks').filter(function (t) { return t.project_id === id; }).length;
      if (linked) body = '该项目下还有 ' + linked + ' 项任务，删除后它们会显示为「未关联项目」。此操作不可撤销。';
    }
    if (c === 'logs') body = '删除上报记录不会撤回已经回写的项目进度与任务状态。此操作不可撤销。';
    if (c === 'experiments' && arr(row.attachments).length) body = '这条记录的 ' + row.attachments.length + ' 个附件会一并删除。此操作不可撤销。';
    confirmDialog({ title: '删除' + RECORD_NAMES[c] + (name ? '「' + name + '」' : '') + '？', body: body, okText: '删除', danger: true }).then(function (ok) {
      if (!ok) return;
      if (c === 'experiments') {
        S.removeAsync(c, id).then(function () { return S.refresh(); }).then(function () { toast('已删除', 'success'); render(); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      } else { S.remove(c, id); toast('已删除', 'success'); render(); }
    });
  }

  /* ---------- 事件 ---------- */
  function addCalendarEvent(e) {
    const cell = e.target.closest('[data-calendar-date]');
    if (!cell || modalOpen() || e.target.closest('.cal-ev, .cal-more, button')) return;
    if (e.type === 'keydown') {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
    }
    openForm('events', null, { date: cell.dataset.calendarDate });
  }
  ['dblclick', 'keydown'].forEach(function (type) { document.addEventListener(type, addCalendarEvent); });
  document.addEventListener('click', function (e) {
    if (petPanelOpen && !e.target.closest('#pet-companion') && !e.target.closest('[data-action="pref-pet"]')) {
      petPanelOpen = false; petShopOpen = false; renderPetWidget();
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (Date.now() < petSuppressClickUntil && el.closest('#pet-companion')) { e.preventDefault(); return; }
    if (a === 'mask') { if (e.target === el) closeModal(); return; }
    if (a === 'close-modal') { closeModal(); return; }
    if (a === 'close-palette') { if (e.target === el) closePalette(); return; }
    if (a === 'open-palette') { openPalette(); return; }
    if (a === 'pal-run') { runPalette(Number(el.dataset.index)); return; }
    if (a === 'open-sidebar') { openSidebar(); return; }
    if (a === 'close-sidebar') { closeSidebar(); return; }
    if (a === 'pet-open') {
      petPanelOpen = !petPanelOpen;
      if (!petPanelOpen) petShopOpen = false;
      renderPetWidget();
      if (petPanelOpen) {
        const pet = PETS[S.preferences().pet] || PETS.otter;
        animatePet('wave', pet.lines[Math.floor(Math.random() * pet.lines.length)], 1650, '💛');
      }
      return;
    }
    if (a === 'pet-close') { petPanelOpen = false; petShopOpen = false; renderPetWidget(); return; }
    if (a === 'pet-choose') {
      petPanelOpen = false; petShopOpen = false;
      setView('settings');
      const sec = document.querySelector('.pet-settings');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (a === 'pref-pet') {
      const nextId = el.dataset.id;
      petPanelOpen = false; petShopOpen = false; petSpot = null;
      savePersonalPreferences({ pet: nextId }).then(function () {
        const chosen = PETS[nextId] || PETS.otter;
        animatePet('wave', chosen.lines[0], 1700, '✨');
      });
      return;
    }
    if (a === 'pet-motion') {
      if (el.dataset.motion === 'walk') walkPet(true);
      else if (el.dataset.motion === 'jump') animatePet('jump', '耶！跳起来啦！', 1500, '✨');
      else animatePet('wave', '嗨！今天也一起加油吧。', 1700, '💛');
      return;
    }
    if (a === 'pet-shop') { petShopOpen = !petShopOpen; renderPetWidget(); return; }
    if (a === 'pet-act') { interactWithPet(el.dataset.petKind, el.dataset.petFood); return; }
    if (a === 'pet-buy') { interactWithPet('buy', el.dataset.petFood); return; }
    if (a === 'pet-reset-position') {
      petSpot = null;
      savePersonalPreferences({ petPosition: null });
      return;
    }
    if (a === 'set-accent-theme') {
      savePersonalPreferences({ accent: el.dataset.value, accentColor: null });
      return;
    }
    if (a === 'toggle-hidden-view') {
      const vId = el.dataset.view;
      if (!vId || CORE_VIEWS.has(vId)) return;
      const set = hiddenViewSet();
      if (set.has(vId)) set.delete(vId); else set.add(vId);
      savePersonalPreferences({ hiddenViews: Array.from(set) });
      return;
    }
    if (a === 'reset-hidden-views') {
      savePersonalPreferences({ hiddenViews: [] });
      return;
    }
    if (a === 'zotero-import') { openZoteroImport(); return; }
    if (a === 'endnote-batch-open') { openEndnoteBatchModal(); return; }
    if (a === 'endnote-import') { openEndnoteBatchModal(); return; }
    if (a.startsWith('res-')) { resources.click(el, e); return; }
    if (mailClick(a, el)) return;
    if (rulesClick(a, el)) return;
    if (knowledgeClick(a, el)) return;
    if (meetingsClick(a, el)) return;
    if (ideasClick(a, el)) return;
    if (wallClick(a, el)) return;
    if (a === 'nav') { setView(el.dataset.view); return; }
    if (a === 'go-report') { goReport(); return; }
    if (a === 'new') {
      const defaults = {};
      if (el.dataset.date) defaults.date = el.dataset.date;
      if (el.dataset.status) defaults.status = el.dataset.status;
      if (el.dataset.collection === 'tasks' && state.taskProject) defaults.project_id = state.taskProject;
      openForm(el.dataset.collection, null, defaults); return;
    }
    if (a === 'edit') { openForm(el.dataset.collection, el.dataset.id); return; }
    if (a === 'pick-experiment-files') { const input = document.getElementById(el.dataset.inputId); if (input) input.click(); return; }
    if (a === 'pick-paper-file' || a === 'pick-protocol-file') { const input = document.getElementById(el.dataset.inputId); if (input) input.click(); return; }
    if (a === 'download-paper-file') { downloadPaperFile(el); return; }
    if (a === 'delete-paper-file') {
      confirmDialog({ title: '移除这个文献附件？', body: '已分享给其他成员的文献附件也会一并移除。', okText: '移除', danger: true }).then(function (ok) {
        if (!ok) return;
        S.removePaperAttachment(el.dataset.id, el.dataset.fileId).then(function () { return S.refresh(); }).then(function () { render(); toast('附件已移除', 'success'); }).catch(function (err) { toast('移除失败：' + err.message, 'error'); });
      }); return;
    }
    if (a === 'share-paper') { openPaperShare(el.dataset.id); return; }
    if (a === 'download-protocol-file') { downloadProtocolFile(el); return; }
    if (a === 'delete-protocol-file') {
      confirmDialog({ title: '移除这个 Protocol 附件？', okText: '移除', danger: true }).then(function (ok) {
        if (!ok) return;
        S.removeProtocolAttachment(el.dataset.id, el.dataset.fileId).then(function () { return S.refresh(); }).then(function () { render(); toast('附件已移除', 'success'); }).catch(function (err) { toast('移除失败：' + err.message, 'error'); });
      }); return;
    }
    if (a === 'export-protocol-md') {
      const p = S.find('protocols', el.dataset.id);
      if (!p || p.locked) { toast('暂无权限下载该 Protocol', 'error'); return; }
      downloadText(safeMdFilename(p.title), formatProtocolMarkdown(p), 'text/markdown;charset=utf-8');
      toast('已导出 Protocol Markdown 文件', 'success');
      return;
    }
    if (a === 'export-protocol-md-remote') {
      const cat = S.list('protocol_catalog').find(function (x) { return x.id === el.dataset.id; }) || { id: el.dataset.id, title: 'Protocol' };
      S.downloadProtocol(el.dataset.id).then(function (blob) { return blob.text(); }).then(function (rawText) {
        downloadText(safeMdFilename(cat.title), formatProtocolMarkdown(cat, rawText), 'text/markdown;charset=utf-8');
        toast('已导出 Protocol Markdown 文件', 'success');
      }).catch(function (err) { toast('下载失败：' + err.message, 'error'); });
      return;
    }
    if (a === 'download-protocol') {
      S.downloadProtocol(el.dataset.id).then(function (blob) { downloadBlob(blob, (el.dataset.filename || 'Protocol') + '.txt'); }).catch(function (err) { toast('下载失败：' + err.message, 'error'); }); return;
    }
    if (a === 'request-protocol') {
      S.requestProtocolAccess(el.dataset.id).then(function () { toast('申请已发送，并已邮件通知创建者与 PI（支持网页或邮件批准）', 'success'); render(); }).catch(function (err) { toast('申请失败：' + err.message, 'error'); }); return;
    }
    if (a === 'protocol-approve') { protocolAction(el, 'approve'); return; }
    if (a === 'protocol-deny') { protocolAction(el, 'deny'); return; }
    if (['wall-edit', 'wall-discuss', 'wall-reply', 'wall-remove-reply'].includes(a)) {
      discussion.click(el).catch(err => toast(err.message, 'error')); return;
    }
    if (a === 'wall-filter') { state.wallFilter = el.dataset.value; render(); return; }
    if (a === 'wall-react') {
      S.reactWallPost(el.dataset.id, el.dataset.emoji).then(function () { render(); }).catch(function (err) { toast('回应失败：' + err.message, 'error'); }); return;
    }
    if (a === 'wall-pick') {
      const notes = Array.prototype.slice.call(document.querySelectorAll('.wall-note'));
      if (notes.length) { const pick = notes[Math.floor(Math.random() * notes.length)]; pick.classList.add('wall-picked'); pick.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { pick.classList.remove('wall-picked'); }, 1600); }
      return;
    }
    if (a === 'wall-delete') {
      confirmDialog({ title: '删除这张纸条？', body: '删除后课题组成员都无法再看到。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        S.removeAsync('wall_posts', el.dataset.id).then(function () { render(); toast('纸条已删除', 'success'); }).catch(function (err) { toast('删除失败：' + err.message, 'error'); });
      }); return;
    }
    if (a === 'download-experiment-file') { downloadExperimentFile(el); return; }
    if (a === 'delete-experiment-file') {
      confirmDialog({ title: '移除这个附件？', body: '附件文件会从服务器删除，此操作不可撤销。', okText: '移除', danger: true }).then(function (ok) {
        if (!ok) return;
        S.removeAttachment(el.dataset.experimentId, el.dataset.attachmentId).then(function () {
          return S.refresh();
        }).then(function () { render(); toast('附件已移除', 'success'); }).catch(function (err) { toast('移除失败：' + err.message, 'error'); });
      });
      return;
    }
    if (a === 'del') { removeRecord(el.dataset.collection, el.dataset.id); return; }
    if (a === 'advance-task') {
      const t = S.find('tasks', el.dataset.id);
      if (!t) return;
      const next = { todo: 'doing', doing: 'done', delayed: 'doing', done: 'done' }[t.status];
      if (next === t.status) { toast('任务已完成'); return; }
      S.update('tasks', t.id, { status: next, completed_at: next === 'done' ? new Date().toISOString() : null });
      toast('已推进为「' + statusText(next) + '」', 'success'); render(); return;
    }
    if (a === 'nudge-status') {
      const id = el.dataset.id, status = el.dataset.status;
      S.updateAsync('nudges', id, { status: status }).then(function () { toast('催办状态已更新', 'success'); render(); }).catch(function (err) { toast('更新失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      return;
    }
    if (a === 'task-clear') { state.taskQuery = ''; state.taskProject = ''; state.taskAssignee = ''; render(); return; }
    if (a === 'project-filter') { state.projectFilter = el.dataset.value; render(); return; }
    if (a === 'project-member-clear') { state.projectMember = ''; render(); return; }
    if (a === 'project-tasks') { state.taskQuery = ''; state.taskAssignee = ''; state.taskProject = el.dataset.id; setView('tasks'); return; }
    if (a === 'add-milestone') { openMilestoneForm(el.dataset.id); return; }
    if (a === 'del-milestone') {
      const index = Number(el.dataset.index), p = project(el.dataset.id);
      const m = p && arr(p.milestones)[index];
      if (!m) return;
      confirmDialog({ title: '移除阶段「' + String(m.title || '').slice(0, 30) + '」？', okText: '移除', danger: true }).then(function (ok) {
        if (ok) saveMilestones(el.dataset.id, function (list) { list.splice(index, 1); });
      });
      return;
    }
    if (a === 'paper-filter') { state.paperFilter = el.dataset.value; render(); return; }
    if (a === 'rate-paper') {
      const p = S.find('papers', el.dataset.id), value = Number(el.dataset.value);
      if (p) { S.update('papers', p.id, { rating: Number(p.rating) === value ? 0 : value }); render(); }
      return;
    }
    if (a === 'export-papers') { exportPapersCsv(); toast('已导出文献库', 'success'); return; }
    if (a === 'cal-prev') { state.calOffset--; render(); return; }
    if (a === 'cal-next') { state.calOffset++; render(); return; }
    if (a === 'cal-today') { state.calOffset = 0; render(); return; }
    if (a === 'cal-mode') { if (state.calMode !== el.dataset.value) { state.calMode = el.dataset.value; state.calOffset = 0; render(); } return; }
    if (a === 'log-scope') { state.logScope = el.dataset.value; state.logLimit = 8; readReport(); render(); return; }
    if (a === 'more-logs') { state.logLimit += 10; readReport(); render(); return; }
    if (a === 'insert-template') {
      const box = document.getElementById('rf-content');
      if (!box) return;
      const template = '完成内容：\n关键结果：\n遇到的问题：\n明日计划：';
      box.value = box.value.trim() ? box.value.replace(/\s+$/, '') + '\n\n' + template : template;
      readReport(); box.focus(); return;
    }
    if (a === 'generate-ai') { generateAI(); return; }
    if (a === 'save-log') { saveLogDirect(); return; }
    if (a === 'weekly-summary') { readReport(); generateWeekly(); return; }
    if (a === 'weekly-copy') {
      if (state.weeklyDraft) copyText(weeklyText(state.weeklyDraft)).then(function () { toast('周报已复制到剪贴板', 'success'); }).catch(function (err) { toast(err.message, 'error'); });
      return;
    }
    if (a === 'weekly-save') { readReport(); saveWeekly(); return; }
    if (a === 'weekly-close') { readReport(); state.weeklyDraft = null; render(); return; }
    if (a === 'apply-ai') { applyAI(); return; }
    if (a === 'discard-ai') { state.aiDraft = null; render(); return; }
    if (a === 'ai-remove-project') {
      if (state.aiDraft && state.aiDraft.res && Array.isArray(state.aiDraft.res.progress)) {
        state.aiDraft.res.progress = state.aiDraft.res.progress.filter(function (p) { return p.projectId !== el.dataset.id; });
        render();
      }
      return;
    }
    if (a === 'ai-add-project') {
      const sel = document.getElementById('ai-add-project-sel');
      const pid = sel && sel.value;
      const pr = pid && S.find('projects', pid);
      if (pr && state.aiDraft && state.aiDraft.res) {
        if (!Array.isArray(state.aiDraft.res.progress)) state.aiDraft.res.progress = [];
        if (!state.aiDraft.res.progress.some(function (x) { return x.projectId === pr.id; })) {
          state.aiDraft.res.progress.push({ projectId: pr.id, title: pr.title, delta: 3, keywords: ['手动补充'], reason: '手动补充关联项目', excerpt: '', hours: null });
        }
        render();
      }
      return;
    }
    if (a === 'save-ai-config') {
      Promise.resolve(S.setAiConfig({ provider: val('ai-provider'), baseUrl: val('ai-base').trim(), chatPath: val('ai-chat-path').trim(), model: val('ai-model').trim(), reasoningEffort: val('ai-reasoning') || (S.aiConfig().reasoningEffort || 'high') })).then(function () {
        toast('AI 配置已保存', 'success'); render();
      }).catch(function (err) { toast('设置保存失败：' + err.message, 'error'); });
      return;
    }
    if (a === 'test-ai') {
      el.disabled = true; el.textContent = '测试中…';
      S.request('/api/ai/test', { method: 'POST', body: {} }).then(function (out) {
        toast('AI 连接正常，响应约 ' + Math.round(Number(out.elapsed_ms || 0) / 1000) + ' 秒', 'success');
      }).catch(function (err) { toast('AI 连接失败：' + (err && err.message ? err.message : '请检查服务器配置'), 'error'); }).finally(function () { el.disabled = false; el.textContent = '测试连接'; });
      return;
    }
    if (a === 'save-workspace') {
      const name = val('ws-name').trim();
      if (name.length < 2) { toast('课题组名称至少需要 2 个字符', 'error'); return; }
      let school;
      try { school = Branding.readPicker(document.getElementById('view')); }
      catch (err) { toast(err.message, 'error'); return; }
      const previousPage = workspacePage(S.workspace());
      el.disabled = true;
      S.setWorkspace(Object.assign({ name: name }, school)).then(function (workspace) {
        if (S.isOnline() && workspacePage(workspace) !== previousPage && goToWorkspacePage(workspace)) return;
        toast('课题组信息已更新', 'success'); render();
      }).catch(function (err) { el.disabled = false; toast('保存失败：' + err.message, 'error'); });
      return;
    }
    if (a === 'copy-join-code') {
      copyText(String((S.workspace() || {}).join_code || '')).then(function () { toast('邀请码已复制', 'success'); }).catch(function (err) { toast(err.message, 'error'); });
      return;
    }
    if (a === 'rotate-join-code') {
      if (!S.can('manage')) return;
      confirmDialog({ title: '更新邀请码？', body: '更新后旧邀请码立即失效，尚未注册的成员需要使用新邀请码。', okText: '更新' }).then(function (ok) {
        if (!ok) return;
        S.request('/api/workspace/join-code/rotate', { method: 'POST' }).then(function (out) {
          const current = S.getState();
          current.workspace = out.workspace;
          toast('邀请码已更新', 'success'); render();
        }).catch(function (err) { toast('更新失败：' + err.message, 'error'); });
      });
      return;
    }
    if (a === 'member-status') {
      const m = S.member(el.dataset.id), next = el.dataset.status;
      if (!m || !S.can('manage')) return;
      const apply = function () {
        S.updateAsync('members', m.id, { status: next }).then(function () { toast(next === 'disabled' ? '已停用 ' + m.name : '已恢复 ' + m.name, 'success'); render(); })
          .catch(function (err) { toast('操作失败：' + err.message, 'error'); });
      };
      if (next !== 'disabled') { apply(); return; }
      confirmDialog({ title: '停用成员「' + m.name + '」？', body: '停用后该成员无法登录，已有的项目、任务和上报记录会保留，之后可以随时恢复。', okText: '停用', danger: true }).then(function (ok) { if (ok) apply(); });
      return;
    }
    if (a === 'enable-notifications') {
      if (!window.LabNotifications) return;
      window.LabNotifications.enable().then(function () { toast('电脑通知已开启', 'success'); render(); }).catch(function (err) { toast(err.message || '通知开启失败', 'error'); render(); });
      return;
    }
    if (a === 'disable-notifications') {
      if (window.LabNotifications) { window.LabNotifications.disable(); toast('已关闭电脑通知'); render(); }
      return;
    }
    if (a === 'export-data') {
      downloadText('课题组工作台备份-' + today() + '.json', JSON.stringify(S.exportData(), null, 2), 'application/json');
      toast('备份文件已导出', 'success'); return;
    }
    if (a === 'import-data') { const input = document.getElementById('import-file'); if (input) input.click(); return; }
    if (a === 'logout') {
      confirmDialog({ title: '退出登录？', okText: '退出' }).then(function (ok) {
        if (ok) AuthAdapter.signOut().then(function () { window.location.reload(); }).catch(function () { toast('退出登录失败', 'error'); });
      });
      return;
    }
    if (a === 'reset-data') {
      confirmDialog({ title: '重置演示数据？', body: '会清空本机所有新增与修改的数据，恢复初始演示数据。', okText: '重置', danger: true }).then(function (ok) {
        if (!ok) return;
        S.reset(); state.aiDraft = null; state.reportForm = null; state.weeklyDraft = null; toast('已重置演示数据', 'success'); render();
      });
      return;
    }
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    const handle = e.target.closest && e.target.closest('#pet-companion [data-pet-drag-handle]');
    const dock = handle && document.getElementById('pet-companion');
    if (!dock || dock.hidden) return;
    const rect = dock.getBoundingClientRect();
    // Do NOT call setPointerCapture on pointerdown before movement: in Safari/WebKit,
    // capturing pointer on an ancestor when pointerdown hit a child SVG suppresses the click event.
    petDrag = { pointerId: e.pointerId, handle: handle, startX: e.clientX, startY: e.clientY, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top, left: rect.left, top: rect.top, moved: false };
  });
  document.addEventListener('pointermove', function (e) {
    if (!petDrag || (petDrag.pointerId !== undefined && e.pointerId !== petDrag.pointerId)) return;
    const dx = e.clientX - petDrag.startX, dy = e.clientY - petDrag.startY;
    const dock = document.getElementById('pet-companion');
    if (!dock) return;
    if (!petDrag.moved) {
      if (Math.hypot(dx, dy) < 7) return;
      petDrag.moved = true;
      stopPetMotion(dock);
      const rect = dock.getBoundingClientRect();
      petDrag.offsetX = petDrag.startX - rect.left;
      petDrag.offsetY = petDrag.startY - rect.top;
      dock.style.transition = 'none';
      try { petDrag.handle.setPointerCapture(e.pointerId); } catch (_) {}
    }
    const maxLeft = Math.max(8, window.innerWidth - dock.offsetWidth - 8), maxTop = Math.max(8, window.innerHeight - dock.offsetHeight - 8);
    const left = Math.max(8, Math.min(maxLeft, e.clientX - petDrag.offsetX));
    const top = Math.max(8, Math.min(maxTop, e.clientY - petDrag.offsetY));
    dock.classList.add('is-positioned', 'pet-is-dragging');
    dock.style.left = left + 'px'; dock.style.top = top + 'px'; dock.style.right = 'auto'; dock.style.bottom = 'auto';
    if (e.cancelable) e.preventDefault();
    if (petPanelOpen) positionPetPanel();
  }, { passive: false });
  function endPetDrag(e) {
    if (!petDrag || (e && petDrag.pointerId !== undefined && e.pointerId !== petDrag.pointerId)) return;
    const drag = petDrag; petDrag = null;
    const dock = document.getElementById('pet-companion');
    if (!dock) return;
    dock.classList.remove('pet-is-dragging', 'pet-is-walking');
    dock.style.transition = '';
    if (!drag.moved) return;
    try { drag.handle.releasePointerCapture(e.pointerId); } catch (_) {}
    petSuppressClickUntil = Date.now() + 350;
    const rect = dock.getBoundingClientRect();
    const position = petPercent(dock, rect.left, rect.top);
    petSpot = position;
    S.setPreferences({ petPosition: position }).catch(function (err) { toast('桌宠位置保存失败：' + err.message, 'error'); });
  }
  document.addEventListener('pointerup', endPetDrag);
  document.addEventListener('pointercancel', endPetDrag);
  function repositionPet() {
    const dock = document.getElementById('pet-companion');
    if (!dock || dock.hidden) return;
    if (petWalk || petMotionReduced()) stopPetMotion(dock);
    positionPetWidget();
  }
  window.addEventListener('resize', repositionPet);
  if (petMotionMedia.addEventListener) petMotionMedia.addEventListener('change', repositionPet);
  else if (petMotionMedia.addListener) petMotionMedia.addListener(repositionPet);
  document.addEventListener('submit', function (e) {
    const form = e.target;
    if (form.id.startsWith('res-')) { e.preventDefault(); resources.submit(form, e); return; }
    if (form.id === 'modal-form') { e.preventDefault(); submitForm(form); return; }
    if (form.id === 'paper-share-form') {
      e.preventDefault();
      const paperId = form.dataset.paperId, recipientId = form.elements.recipient_id.value;
      const button = form.querySelector('[type="submit"]'); if (button) { button.disabled = true; button.textContent = '发送中…'; }
      S.sharePaper(paperId, recipientId).then(function () { closeModal(); render(); toast('文献及附件已分享', 'success'); }).catch(function (err) { if (button) { button.disabled = false; button.textContent = '发送'; } toast('分享失败：' + err.message, 'error'); });
      return;
    }
    if (form.id === 'idea-compose-form') {
      e.preventDefault();
      const title = form.elements.title.value.trim(), content = form.elements.content.value.trim();
      if (!title || !content) { toast('请填写灵感标题与详细构想', 'error'); return; }
      const tags = form.elements.tags.value.split(/[,，]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 10);
      const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      const payload = { title: title, content: content, domain: hub.ideaComposeDomain, tags: tags, status: 'seed' };
      const p = S.isOnline()
        ? S.request('/api/ideas', { method: 'POST', body: payload }).then(function () { return loadIdeas(true); })
        : Promise.resolve(hub.ideas.unshift(Object.assign({ id: 'ida_' + Date.now(), author_id: (AuthAdapter.current() || {}).id, author_name: (AuthAdapter.current() || {}).name || '成员', upvote_count: 0, upvoted_by_me: false, comment_count: 0, comments: [], can_manage: true, created_at: new Date().toISOString() }, payload)));
      p.then(function () { render(); toast('新灵感已发布，欢迎邀请组员研讨', 'success'); })
        .catch(function (err) { if (btn) btn.disabled = false; toast('发布失败：' + err.message, 'error'); });
      return;
    }
    if (form.classList && form.classList.contains('idea-comment-form')) {
      e.preventDefault();
      const ideaId = form.dataset.id, content = form.elements.content.value.trim();
      if (!content) return;
      const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      const p = S.isOnline()
        ? S.request('/api/ideas/' + encodeURIComponent(ideaId) + '/comment', { method: 'POST', body: { content: content } }).then(function (out) {
            const idx = hub.ideas.findIndex(function (i) { return i.id === ideaId; });
            if (idx >= 0 && out.idea) hub.ideas[idx] = out.idea;
          })
        : Promise.resolve((function () {
            const idea = hub.ideas.find(function (i) { return i.id === ideaId; });
            if (idea) { idea.comments = arr(idea.comments).concat({ id: 'ic_' + Date.now(), author_name: (AuthAdapter.current() || {}).name || '成员', content: content, can_delete: true, created_at: new Date().toISOString() }); idea.comment_count = idea.comments.length; }
          })());
      p.then(function () { hub.openIdeaComments[ideaId] = true; render(); toast('讨论已发送', 'success'); })
        .catch(function (err) { if (btn) btn.disabled = false; toast('发送失败：' + err.message, 'error'); });
      return;
    }
    if (form.id === 'wall-api-form') {
      e.preventDefault();
      const content = form.elements.content.value.trim();
      if (!content) { form.elements.content.focus(); return; }
      const alias = form.elements.alias ? form.elements.alias.value.trim() : '';
      hub.wallComposeAlias = alias;
      const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      const payload = { content: content, mood: hub.wallComposeMood, anonymous: hub.wallComposeAnon, alias: alias };
      const p = S.isOnline()
        ? S.request('/api/wall', { method: 'POST', body: payload }).then(function (out) {
            if (out.post) hub.wall.unshift(out.post); else return loadWall(true);
          })
        : Promise.resolve(S.create('wall_posts', Object.assign({ created_at: new Date().toISOString(), display_name: hub.wallComposeAnon ? (alias || '匿名研究员') : ((AuthAdapter.current() || {}).name || '成员'), can_edit: true, can_delete: true }, payload)));
      p.then(function () {
        if (state.wallFilter !== '全部' && state.wallFilter !== hub.wallComposeMood) state.wallFilter = '全部';
        render(); toast('已贴上吐槽墙', 'success');
      }).catch(function (err) { if (btn) btn.disabled = false; toast('发布失败：' + err.message, 'error'); });
      return;
    }
    if (form.classList && form.classList.contains('wall-reply-form')) {
      e.preventDefault();
      const postId = form.dataset.id, content = form.elements.content.value.trim();
      if (!content) return;
      const anonymous = Boolean(form.elements.anonymous && form.elements.anonymous.checked);
      const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      const p = S.isOnline()
        ? S.request('/api/wall/' + encodeURIComponent(postId) + '/comment', { method: 'POST', body: { content: content, anonymous: anonymous } }).then(function (out) {
            const idx = hub.wall.findIndex(function (x) { return x.id === postId; });
            if (idx >= 0 && out.post) hub.wall[idx] = out.post;
          })
        : Promise.resolve();
      p.then(function () { hub.openWallComments[postId] = true; render(); toast('评论已发送', 'success'); })
        .catch(function (err) { if (btn) btn.disabled = false; toast('评论失败：' + err.message, 'error'); });
      return;
    }
    if (form.id === 'wall-edit-form' || form.id === 'wall-comment-form') { e.preventDefault(); discussion.submit(form); return; }
    if (form.id === 'milestone-form') {
      e.preventDefault();
      const title = val('ms-title').trim(), due = val('ms-due');
      if (!title) { toast('请填写阶段名称', 'error'); document.getElementById('ms-title').focus(); return; }
      closeModal();
      saveMilestones(form.dataset.id, function (list) { list.push({ title: title, due: due, done: false }); });
      toast('已添加阶段任务', 'success');
    }
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if ((t.dataset.action || '').startsWith('res-') || t.id.startsWith('res-') || t.closest('[id^="res-"]')) { resources.change(t, e); return; }
    if (t.classList.contains('experiment-file-input')) { uploadExperimentFiles(t); return; }
    if (t.classList.contains('paper-file-input')) { uploadPaperFiles(t); return; }
    if (t.classList.contains('protocol-file-input')) { uploadProtocolFiles(t); return; }
    if (t.id === 'user-select') { AuthAdapter.switchTo(t.value); const prefs = S.preferences(); applyAccentTheme(prefs); document.documentElement.toggleAttribute('data-reduced-motion', Boolean(prefs.reducedMotion)); toast('已切换为 ' + AuthAdapter.current().name); render(); return; }
    if (t.id === 'import-file') {
      const file = t.files && t.files[0];
      if (!file) return;
      file.text().then(function (text) {
        S.importData(JSON.parse(text));
        state.aiDraft = null; state.reportForm = null; state.weeklyDraft = null;
        toast('已导入备份数据', 'success'); render();
      }).catch(function (err) { toast('导入失败：' + (err instanceof SyntaxError ? '不是有效的 JSON 文件' : err.message), 'error'); });
      return;
    }
    if (t.dataset.action === 'idea-status-change') {
      const ideaId = t.dataset.id, nextStatus = t.value;
      if (!S.isOnline()) {
        const idea = hub.ideas.find(function (i) { return i.id === ideaId; });
        if (idea) idea.status = nextStatus;
        render(); toast('灵感阶段已更新', 'success'); return;
      }
      S.request('/api/ideas/' + encodeURIComponent(ideaId), { method: 'PATCH', body: { status: nextStatus } }).then(function (out) {
        const idx = hub.ideas.findIndex(function (i) { return i.id === ideaId; });
        if (idx >= 0 && out.idea) hub.ideas[idx] = out.idea;
        render(); toast('灵感阶段已更新', 'success');
      }).catch(function (err) { toast('状态更新失败：' + err.message, 'error'); render(); });
      return;
    }
    if (t.classList.contains('paper-state')) { S.update('papers', t.dataset.id, { read_state: t.value }); toast('阅读状态已更新', 'success'); render(); return; }
    if (t.dataset.action === 'toggle-event') { S.update('events', t.dataset.id, { done: t.checked }); render(); return; }
    if (t.dataset.action === 'toggle-milestone') {
      const index = Number(t.dataset.index), checked = t.checked;
      saveMilestones(t.dataset.id, function (list) { if (list[index]) list[index].done = checked; });
      return;
    }
    if (t.dataset.action === 'notif-pref') { if (window.LabNotifications) window.LabNotifications.setPref(t.dataset.key, t.checked); return; }
    if (t.dataset.prefKey) { const patch = {}; patch[t.dataset.prefKey] = t.checked; savePersonalPreferences(patch); return; }
    if (t.dataset.state && t.tagName === 'SELECT') { state[t.dataset.state] = t.value; render(); return; }
  });
  /* 搜索框：输入法组词期间不重绘，否则拼音会被打断 */
  function onSearchInput(e) {
    const t = e.target;
    if (t.id === 'pal-q') { if (!e.isComposing) { palette.index = 0; renderPaletteList(); } return true; }
    if (t.dataset && t.dataset.state && t.tagName === 'INPUT') {
      if (!e.isComposing) { state[t.dataset.state] = t.value; render(); }
      return true;
    }
    return false;
  }
  document.addEventListener('input', function (e) {
    if (onSearchInput(e)) return;
    if (e.target.id === 'rf-content' || e.target.id === 'rf-date' || e.target.id === 'rf-hours' || e.target.id === 'rf-project') readReport();
  });
  document.addEventListener('compositionend', function (e) { onSearchInput({ target: e.target, isComposing: false }); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || '').toLowerCase() === 'k') { e.preventDefault(); if (palette.open) closePalette(); else openPalette(); return; }
    if (palette.open) {
      if (e.isComposing) return;
      if (e.key === 'Escape') { closePalette(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = palette.items.length;
        if (n) { palette.index = (palette.index + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; renderPaletteList(); }
        return;
      }
      if (e.key === 'Enter') { e.preventDefault(); runPalette(palette.index); }
      return;
    }
    if (e.key === 'Escape') {
      if (modalOpen()) closeModal();
      else if (petPanelOpen) { petPanelOpen = false; petShopOpen = false; renderPetWidget(); }
      else closeSidebar();
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.key === '/' && !typing && !modalOpen() && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openPalette(); return; }
    if (typing || modalOpen() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.key === '?') { e.preventDefault(); openShortcuts(); return; }
    const k = String(e.key || '').toLowerCase();
    if (gPending && Date.now() - gPending < 1200) { gPending = 0; if (GOTO[k]) { e.preventDefault(); setView(GOTO[k]); } return; }
    gPending = 0;
    if (k === 'g') { gPending = Date.now(); return; }
    if (k === 't' && window.LabTimers) { e.preventDefault(); window.LabTimers.toggle(); return; }
    if (k === 'n' && NEW_FOR[state.view]) { e.preventDefault(); openForm(NEW_FOR[state.view], null, state.view === 'tasks' && state.taskProject ? { project_id: state.taskProject } : {}); }
  });

  /* 键盘快捷键：g + 字母跳转，n 新建，t 计时器，? 帮助 */
  let gPending = 0;
  const GOTO = { o: 'overview', d: 'daily', p: 'projects', t: 'tasks', e: 'experiments', l: 'papers', c: 'calendar', a: 'analyses', r: 'reviews', u: 'nudges', i: 'ideas', w: 'wall', k: 'protocols', b: 'knowledge', v: 'meetings', h: 'rules', m: 'members', s: 'settings' };
  const NEW_FOR = { projects: 'projects', tasks: 'tasks', experiments: 'experiments', papers: 'papers', calendar: 'events', analyses: 'analyses', reviews: 'reviews', nudges: 'nudges' };
  function openShortcuts() {
    const mod = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl';
    const row = function (keys, text) { return '<div class="kb-row"><span class="kb-keys">' + keys.map(function (x) { return '<kbd>' + x + '</kbd>'; }).join('<i>then</i>') + '</span><span>' + text + '</span></div>'; };
    const go = Object.keys(GOTO).map(function (key) { return row(['G', key.toUpperCase()], TITLES[GOTO[key]][1]); }).join('');
    showModal('<div class="modal-head"><h3>' + icon('keyboard', 18) + ' 键盘快捷键</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
      '<div class="modal-body"><div class="kb-section hud">General</div>' +
      row([mod + ' K'], '搜索与跳转') + row(['/'], '搜索与跳转') + row(['N'], '在当前页面新建') + row(['T'], '实验计时器') + row(['?'], '显示本面板') + row(['Esc'], '关闭弹窗 / 面板') +
      '<div class="kb-section hud">Go to</div><div class="kb-grid">' + go + '</div></div>');
  }

  /* 看板拖拽 */
  let dragId = null;
  function clearDrop() { document.querySelectorAll('.board-col.drop').forEach(function (c) { c.classList.remove('drop'); }); }
  document.addEventListener('dragstart', function (e) {
    const card = e.target.closest ? e.target.closest('.board-card[draggable]') : null;
    if (!card) return;
    dragId = card.dataset.rowId;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
    setTimeout(function () { card.classList.add('dragging'); }, 0);
  });
  document.addEventListener('dragover', function (e) {
    if (!dragId) return;
    const col = e.target.closest ? e.target.closest('.board-col') : null;
    if (!col) { clearDrop(); return; }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!col.classList.contains('drop')) { clearDrop(); col.classList.add('drop'); }
  });
  document.addEventListener('drop', function (e) {
    if (!dragId) return;
    const col = e.target.closest ? e.target.closest('.board-col') : null;
    if (!col) return;
    e.preventDefault();
    const id = dragId;
    dragId = null; clearDrop();
    moveTask(id, col.dataset.status);
  });
  document.addEventListener('dragend', function () {
    dragId = null; clearDrop();
    document.querySelectorAll('.board-card.dragging').forEach(function (c) { c.classList.remove('dragging'); });
  });

  window.addEventListener('hashchange', function () {
    const v = viewFromHash();
    if (v === state.view) return;
    state.view = v; closeSidebar(); closePalette(); render(); refreshViewData(v); window.scrollTo(0, 0);
  });
  document.getElementById('quick-report').addEventListener('click', goReport);
  S.onError(function (err) {
    toast('同步失败：' + (err && err.message ? err.message : '请检查网络后重试'), 'error');
    render();
  });

  renderChrome();
  mountToday();
  render();
  schedulePetWander();
  if (S.isOnline()) {
    loadMail();
    loadHubAll(false);
    setInterval(function () { if (!document.hidden) loadMail(true); }, 60000);
  }
  if (window.LabNotifications) window.LabNotifications.check();
  }
  S.init().then(boot).catch(function (err) {
    const root = document.getElementById('view');
    if (root) { root.textContent = '工作台加载失败：' + (err && err.message ? err.message : '请刷新重试'); root.className = 'view empty'; }
  });
})();
