/* 课题组工作台主界面 */
(function () {
  'use strict';
  const S = window.LabStore;
  const Charts = window.LabCharts;
  const Theme = window.LabTheme;
  const Branding = window.LabBranding;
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

  /* ---------- 认证适配器 ---------- */
  const AuthAdapter = {
    current: function () { return S.currentUser(); },
    members: function () { return S.members(); },
    switchTo: function (id) { S.switchUser(id); },
    signOut: function () { return S.signOut(); },
  };

  /* ---------- 图标 ---------- */
  const ICONS = {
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
    chat: '<path d="M20.5 11.8c0 4-3.8 7.2-8.5 7.2-1.4 0-2.7-.3-3.8-.8L3.5 19.5l1.3-3.5c-.9-1.2-1.3-2.6-1.3-4.2 0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2z"/><path d="M8.5 11.8h.01M12 11.8h.01M15.5 11.8h.01"/>'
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

  /* ---------- 导航 ---------- */
  const NAV = [
    { group: '工作区', items: [
      { id: 'overview', label: '总览', icon: 'home' },
      { id: 'daily', label: '每日上报', icon: 'edit' }
    ] },
    { group: '研究管理', items: [
      { id: 'projects', label: '论文项目管理', icon: 'folder' },
      { id: 'tasks', label: '科研任务看板', icon: 'check' },
      { id: 'experiments', label: '实验记录', icon: 'flask' },
      { id: 'papers', label: '文献管理', icon: 'book' },
      { id: 'calendar', label: '科研日历', icon: 'calendar' }
    ] },
    { group: '数据与复盘', items: [
      { id: 'analyses', label: '数据分析', icon: 'chart' },
      { id: 'reviews', label: '可视化复盘', icon: 'pie' }
    ] },
    { group: '协作', items: [
      { id: 'mailbox', label: '通知与邮箱', icon: 'inbox' },
      { id: 'nudges', label: '互相催办', icon: 'bell' },
      { id: 'protocols', label: '课题组 Protocol', icon: 'file' },
      { id: 'wall', label: '吐槽墙', icon: 'chat' }
    ] },
    { group: '课题组', items: [
      { id: 'members', label: '成员与权限', icon: 'users' },
      { id: 'settings', label: '设置', icon: 'settings' }
    ] }
  ];
  const TITLES = {
    overview: ['工作区', '总览'], daily: ['工作区', '每日上报'],
    projects: ['研究管理', '论文项目管理'], tasks: ['研究管理', '科研任务看板'],
    experiments: ['研究管理', '实验记录'],
    papers: ['研究管理', '文献管理'], calendar: ['研究管理', '科研日历'],
    analyses: ['数据与复盘', '数据分析'], reviews: ['数据与复盘', '可视化复盘'],
    mailbox: ['协作', '通知与邮箱'], nudges: ['协作', '互相催办'], protocols: ['协作', '课题组 Protocol'], wall: ['协作', '吐槽墙'],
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
    paperQuery: '',
    paperSort: 'recent',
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

  function navCount(id) {
    if (id === 'tasks') return S.list('tasks').filter(function (t) { return t.status !== 'done'; }).length;
    if (id === 'projects') return S.list('projects').length;
    if (id === 'papers') return S.list('papers').length;
    if (id === 'experiments') return S.list('experiments').length;
    if (id === 'calendar') return S.list('events').filter(function (e) { return diffDays(e.date) >= 0 && diffDays(e.date) <= 7; }).length;
    if (id === 'daily') return S.list('logs').filter(function (l) { return l.date === today(); }).length;
    if (id === 'mailbox') return mail.unread;
    if (id === 'nudges') { const me = AuthAdapter.current(); return S.list('nudges').filter(function (n) { return me && n.recipient_id === me.id && n.status === 'open'; }).length; }
    if (id === 'protocols') { const pa = pendingProtoApprovals().length; return pa || S.list('protocols').length || null; }
    if (id === 'wall') return wall.posts.length || null;
    return null;
  }
  function navUrgent(id) {
    if (id === 'mailbox') return mail.unread > 0;
    if (id === 'nudges') { const me = AuthAdapter.current(); return S.list('nudges').some(function (n) { return me && n.recipient_id === me.id && n.status === 'open'; }); }
    if (id === 'protocols') return pendingProtoApprovals().length > 0;
    return false;
  }
  function renderNav() {
    document.getElementById('nav').innerHTML = NAV.map(function (g) {
      return '<div class="nav-group"><div class="nav-group-title">' + g.group + '</div>' +
        g.items.map(function (it) {
          const c = navCount(it.id), active = state.view === it.id, urgent = navUrgent(it.id);
          return '<button type="button" class="nav-item ' + (active ? 'active' : '') + '" ' + (active ? 'aria-current="page" ' : '') + 'data-action="nav" data-view="' + it.id + '">' + icon(it.icon) + '<span>' + it.label + '</span>' +
            (c ? '<span class="ni-count' + (urgent ? ' is-urgent' : '') + '">' + c + '</span>' : '') + '</button>';
        }).join('') + '</div>';
    }).join('');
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
      const okFilter = state.paperFilter === '全部' || p.read_state === state.paperFilter;
      const okQuery = !q || (String(p.title || '') + (p.authors || '') + arr(p.tags).join('') + (p.venue || '') + (p.note || '')).toLowerCase().indexOf(q) >= 0;
      return okFilter && okQuery;
    });
    if (state.paperSort === 'year') list.sort(function (a, b) { return (Number(b.year) || 0) - (Number(a.year) || 0); });
    if (state.paperSort === 'rating') list.sort(function (a, b) { return (Number(b.rating) || 0) - (Number(a.rating) || 0); });
    let html = sectionHead('文献管理', '分类管理文献、记录阅读笔记、关联项目与任务形成知识积累',
      '<button type="button" class="btn btn-sm" data-action="export-papers" ' + (all.length ? '' : 'disabled') + '>' + icon('download', 14) + '导出 CSV</button>' + addBtn('papers', '添加文献')) +
      '<div class="toolbar">' + chips('paper-filter', ['全部', '待读', '略读', '精读'].map(function (f) {
        return { label: f, count: f === '全部' ? all.length : all.filter(function (p) { return p.read_state === f; }).length };
      }), state.paperFilter) +
      '<select class="push" data-state="paperSort" aria-label="排序方式">' + [['recent', '按添加顺序'], ['year', '按年份'], ['rating', '按评分']].map(function (o) {
        return '<option value="' + o[0] + '" ' + (state.paperSort === o[0] ? 'selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="search-box">' + icon('search', 15) + '<input type="search" id="paper-search" data-state="paperQuery" placeholder="搜索标题 / 作者 / 标签 / 笔记" value="' + esc(state.paperQuery) + '"></div></div>';
    if (!list.length) return html + '<div class="card">' + empty(all.length ? '没有匹配的文献' : '文献库还是空的，添加第一篇文献', 'book', all.length ? '' : addBtn('papers', '添加文献')) + '</div>';
    html += '<div class="card table-card"><div class="table-scroll"><table class="table"><thead><tr><th style="width:34%">文献</th><th>标签</th><th>关联项目</th><th>阅读状态</th><th>评分</th><th>笔记</th><th aria-label="操作"></th></tr></thead><tbody>' +
      list.map(function (p) {
        const url = safeUrl(p.url), editable = canEdit('papers', p), rating = Number(p.rating) || 0;
        return '<tr data-row-id="' + esc(p.id) + '"><td><div class="td-title">' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.title) + icon('link', 13) + '</a>' : esc(p.title)) + '</div>' +
          '<div class="td-sub">' + esc([p.authors, p.year || '', p.venue].filter(Boolean).join(' · ')) + '</div></td>' +
          '<td><div class="tag-row">' + arr(p.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></td>' +
          '<td class="small">' + esc(projectTitle(p.project_id)) + '</td>' +
          '<td><select class="paper-state mini" data-id="' + esc(p.id) + '" aria-label="阅读状态" ' + (editable ? '' : 'disabled') + '>' + ['待读', '略读', '精读'].map(function (s) {
            return '<option ' + (p.read_state === s ? 'selected' : '') + '>' + s + '</option>';
          }).join('') + '</select></td>' +
          '<td><div class="stars" role="group" aria-label="评分 ' + rating + ' / 5">' + [1, 2, 3, 4, 5].map(function (n) {
            return '<button type="button" class="star ' + (n <= rating ? 'on' : '') + '" ' + (editable ? 'data-action="rate-paper" data-id="' + esc(p.id) + '" data-value="' + n + '"' : 'disabled') + ' aria-label="' + n + ' 星">★</button>';
          }).join('') + '</div></td>' +
          '<td><div class="td-note" title="' + esc(p.note || '') + '">' + esc(p.note || '—') + '</div></td>' +
          '<td>' + rowActions('papers', p) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    return html;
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
    let html = sectionHead('科研日历', '安排文献阅读、实验、写作等日程，按周 / 月查看计划与实际完成情况', addBtn('events', '新建日程')) +
      '<div class="card"><div class="cal-bar"><div class="flex">' + iconBtn('left', '上一' + unit, 'data-action="cal-prev"') +
      '<button type="button" class="btn btn-sm" data-action="cal-today">' + (month ? '本月' : '本周') + '</button>' + iconBtn('right', '下一' + unit, 'data-action="cal-next"') +
      '<span class="cal-title">' + title + '</span></div>' +
      '<div class="flex"><span class="small muted">计划 ' + planned + ' 项 · 完成 ' + done + ' 项</span>' +
      chips('cal-mode', [{ label: '周', value: 'week' }, { label: '月', value: 'month' }], state.calMode) + '</div></div>' +
      '<div class="cal-grid ' + (month ? 'month' : 'week') + '">' + weekdays.map(function (w) { return '<div class="cal-head">周' + w + '</div>'; }).join('') +
      days.map(function (d, i) {
        const list = evs.filter(function (e) { return e.date === d; });
        const isToday = d === today(), outside = month && d.slice(0, 7) !== focusMonth;
        return '<div class="cal-cell ' + (isToday ? 'today ' : '') + (outside ? 'outside' : '') + '"><div class="cc-head"><span class="cc-num"><span class="cc-wd">周' + weekdays[i % 7] + ' </span>' + (+d.slice(8, 10)) + (isToday ? '<em>今天</em>' : '') + '</span>' +
          iconBtn('plus', fmt(d) + ' 新建日程', 'data-action="new" data-collection="events" data-date="' + d + '"', 'cc-add') + '</div>' +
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
  function protoRequests() {
    return arr(S.data().protocol_requests);
  }
  function findProtoReq(reqId) {
    if (!reqId) return null;
    return protoRequests().filter(function (r) { return r.id === reqId; })[0] || null;
  }
  function pendingProtoApprovals() {
    const me = AuthAdapter.current();
    if (!me) return [];
    return protoRequests().filter(function (r) {
      return r.status === 'pending' && (isPIUser() || r.owner_id === me.id);
    });
  }
  function syncProtoState() {
    if (!S.isOnline()) { render(); return Promise.resolve(); }
    return Promise.all([
      S.refresh().catch(function () {}),
      S.request('/api/protocol-requests').then(function (out) {
        if (out && Array.isArray(out.requests)) S.data().protocol_requests = out.requests;
      }).catch(function () {}),
      loadMail(true)
    ]).then(function () { render(); });
  }
  function openProtoRequestModal(protoId) {
    const p = S.find('protocols', protoId);
    if (!p) return;
    const ownerName = p.author_name || member(p.owner_id || p.created_by).name || '课题组成员';
    showModal(
      '<form class="modal-form" id="proto-request-form" data-id="' + esc(p.id) + '" novalidate>' +
        '<div class="modal-head"><h3>' + icon('unlock', 18) + ' 申请查看 Protocol 权限</h3>' + iconBtn('close', '关闭', 'data-action="close-modal"') + '</div>' +
        '<div class="modal-body">' +
          '<div class="small muted form-lead">「<strong class="strong">' + esc(p.title) + '</strong>」由 ' + esc(ownerName) + ' 维护，提交后系统将立即通过工作台与域名邮箱通知创建者及 PI 审批。</div>' +
          '<label class="field full"><span>申请用途 / 备注（可选）</span>' +
            '<textarea id="proto-req-reason" rows="3" maxlength="400" placeholder="例如：近期开展相关细胞/测序实验，需参考课题组标准操作步骤"></textarea>' +
          '</label>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">提交查看申请</button></div>' +
      '</form>',
      { cls: 'modal-sm' }
    );
  }
  function protoApprovalInlineBtns(reqId) {
    if (!reqId) return '';
    const me = AuthAdapter.current() || {};
    const req = findProtoReq(reqId);
    if (req && req.status !== 'pending') {
      return '<span class="badge ' + (req.status === 'approved' ? 'b-green' : 'b-gray') + '">' + (req.status === 'approved' ? '✓ 已批准授权' : '已拒绝申请') + '</span>';
    }
    if (req && !isPIUser() && req.owner_id !== me.id) return '';
    return '<button type="button" class="btn btn-sm btn-sage" data-action="proto-approve" data-req-id="' + esc(reqId) + '">' + icon('ok', 13) + '批准授权</button>' +
      '<button type="button" class="btn btn-sm" data-action="proto-reject" data-req-id="' + esc(reqId) + '">拒绝</button>';
  }
  function protoClick(a, el) {
    if (a === 'proto-request-open') {
      openProtoRequestModal(el.dataset.id);
      return true;
    }
    if (a === 'proto-remind') {
      const reqId = el.dataset.reqId, protoId = el.dataset.id;
      const path = reqId ? '/api/protocol-requests/' + encodeURIComponent(reqId) + '/remind' : '/api/protocols/' + encodeURIComponent(protoId) + '/remind';
      el.disabled = true;
      S.request(path, { method: 'POST', body: {} }).then(function () {
        toast('已向创建者与 PI 发送催办审批提醒及邮件', 'success');
        return syncProtoState();
      }).catch(function (err) {
        el.disabled = false;
        toast('催办失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
      });
      return true;
    }
    if (a === 'proto-approve') {
      const reqId = el.dataset.reqId;
      if (!reqId) return true;
      el.disabled = true;
      S.request('/api/protocol-requests/' + encodeURIComponent(reqId) + '/approve', { method: 'POST', body: {} }).then(function () {
        toast('已批准查看权限，并邮件通知申请人', 'success');
        return syncProtoState();
      }).catch(function (err) {
        el.disabled = false;
        toast('审批失败：' + (err && err.message ? err.message : '请重试'), 'error');
      });
      return true;
    }
    if (a === 'proto-reject') {
      const reqId = el.dataset.reqId;
      if (!reqId) return true;
      confirmDialog({ title: '拒绝该 Protocol 查看申请？', body: '拒绝后申请人仍可补充说明重新发起申请。', okText: '确认拒绝', danger: true }).then(function (ok) {
        if (!ok) return;
        el.disabled = true;
        S.request('/api/protocol-requests/' + encodeURIComponent(reqId) + '/reject', { method: 'POST', body: {} }).then(function () {
          toast('已拒绝该查看申请', 'success');
          return syncProtoState();
        }).catch(function (err) {
          el.disabled = false;
          toast('操作失败：' + (err && err.message ? err.message : '请重试'), 'error');
        });
      });
      return true;
    }
    if (a === 'proto-revoke') {
      const protoId = el.dataset.id, userId = el.dataset.userId, userName = el.dataset.userName || '该成员';
      confirmDialog({ title: '撤回「' + userName + '」的查看权限？', body: '撤回后该成员将无法继续查看此 Protocol 正文。', okText: '撤回权限', danger: true }).then(function (ok) {
        if (!ok) return;
        S.request('/api/protocols/' + encodeURIComponent(protoId) + '/revoke', { method: 'POST', body: { userId: userId } }).then(function () {
          toast('已撤回 ' + userName + ' 的查看权限', 'success');
          return syncProtoState();
        }).catch(function (err) {
          toast('撤回失败：' + (err && err.message ? err.message : '请重试'), 'error');
        });
      });
      return true;
    }
    return false;
  }

  function mailFiltered() {
    return mail.items.filter(function (x) {
      if (mail.filter === 'unread') return !x.read_at;
      if (mail.filter === 'nudge') return x.type === 'nudge' || x.type === 'protocol_request';
      if (mail.filter === 'mail') return x.type === 'inbound' || x.type === 'welcome';
      return true;
    });
  }
  const MAIL_TYPE = {
    nudge: ['b-amber', '催办提醒'],
    protocol_request: ['b-pku', '权限申请'],
    welcome: ['b-blue', '系统通知'],
    inbound: ['b-green', '实验室邮件']
  };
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
      const protoBtns = sel.protocol_request_id ? protoApprovalInlineBtns(sel.protocol_request_id) : '';
      const hasNudgeJump = Boolean(sel.nudge_id || sel.type === 'nudge');
      const hasProtoJump = Boolean(sel.protocol_request_id || sel.protocol_id || sel.type === 'protocol_request');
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
        ((protoBtns || hasNudgeJump || hasProtoJump) ? '<div class="mr-foot">' +
          protoBtns +
          (hasProtoJump ? '<button type="button" class="btn btn-sm ' + (protoBtns ? 'btn-ghost' : 'btn-primary') + '" data-action="nav" data-view="protocols">前往课题组 Protocol' + icon('arrow', 13) + '</button>' : '') +
          (hasNudgeJump ? '<button type="button" class="btn btn-sm ' + (protoBtns || hasProtoJump ? 'btn-ghost' : 'btn-primary') + '" data-action="nav" data-view="nudges">前往互相催办' + icon('arrow', 13) + '</button>' : '') +
        '</div>' : '');
    })() : '<div class="mr-empty">' +
      '<div class="mr-empty-icon">' + mailCheckSvg(22) + '</div>' +
      '<div class="mr-empty-title">选择一封邮件或通知阅读</div>' +
      '<div class="mr-empty-sub">组内任务催办、Protocol 权限审批与外部发往 <code>' + esc(em || '@pfjilab.org') + '</code> 的邮件都会收入此处。</div>' +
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
      const protoBtns = received && n.protocol_request_id ? protoApprovalInlineBtns(n.protocol_request_id) : '';
      return '<article class="card nudge-card ' + (n.status === 'open' ? 'nudge-open' : '') + '" data-row-id="' + esc(n.id) + '">' +
        '<div class="card-top"><div class="ct-main"><div class="badge-row">' +
        (n.protocol_request_id ? '<span class="badge b-pku">Protocol 审批催办</span>' : '') +
        nudgeStatusBadge(n.status) + priorityBadge(n.priority) + (n.due_date ? '<span class="small muted">截止 ' + fmt(n.due_date) + '</span>' : '') + '</div>' +
        '<h3>' + esc(n.message || '未填写内容') + '</h3><div class="small muted">' + (received ? '来自 ' + esc(sender.name) : '发给 ' + esc(recipient.name)) + ' · ' + fmt(n.created_at) + '</div></div>' +
        (canCancel ? iconBtn('trash', '撤回催办', 'data-action="del" data-collection="nudges" data-id="' + esc(n.id) + '"', 'danger') : '') + '</div>' +
        '<div class="nudge-meta">' + nudgeMailBadge(n) +
        (n.protocol_title ? '<span>Protocol：' + esc(n.protocol_title) + '</span>' : '') +
        (n.project_id ? '<span>项目：' + esc(projectTitle(n.project_id)) + '</span>' : '') + (task ? '<span>任务：' + esc(task.title) + '</span>' : '') + (nudgeChannels(n.channels) ? '<span>' + esc(nudgeChannels(n.channels)) + '</span>' : '') +
        (contact.email || contact.phone ? '<span class="nudge-contact">' + (contact.email ? '<a href="' + esc('mailto:' + contact.email) + '">发邮件</a>' : '') + (contact.phone ? '<a href="' + esc('sms:' + contact.phone) + '">发短信</a><a href="' + esc('tel:' + contact.phone) + '">打电话</a>' : '') + '</span>' : '') + '</div>' +
        ((canReceive || protoBtns) ? '<div class="form-actions nudge-actions">' +
          protoBtns +
          (canReceive ? '<button type="button" class="btn btn-sm" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="acknowledged">标记已读</button><button type="button" class="btn btn-sm btn-primary" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="done">已处理</button><button type="button" class="btn btn-sm btn-ghost" data-action="nudge-status" data-id="' + esc(n.id) + '" data-status="dismissed">忽略</button>' : '') +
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

  /* ---------- 视图：课题组 Protocol（锁定保护 + 申请查看 + 催办审批 + 授权管理） ---------- */
  function viewProtocols() {
    const all = S.list('protocols').slice().sort(function (a, b) {
      return (a.status === 'archived') - (b.status === 'archived') || String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
    });
    const pendingList = pendingProtoApprovals();
    let html = sectionHead('课题组 Protocol', '实验步骤与操作规范默认仅创建者与 PI 可见；其他成员可在线申请查阅权限或一键催办审批。', addBtn('protocols', '新建 Protocol'));

    if (pendingList.length) {
      html += '<section class="card proto-approval-card" aria-label="待审批的 Protocol 权限申请">' +
        '<div class="proto-approval-head">' +
          '<div class="proto-approval-title"><span class="proto-approval-icon">' + icon('unlock', 16) + '</span><span>待审批的 Protocol 权限申请</span><span class="badge b-amber">' + pendingList.length + ' 项待处理</span></div>' +
          '<span class="small muted">批准后申请人可查阅完整步骤，系统将自动发送邮件通知</span>' +
        '</div>' +
        '<div class="proto-req-list">' + pendingList.map(function (r) {
          const reqUser = S.member(r.requester_id) || { name: r.requester_name || '成员', color: '#7F261A' };
          return '<div class="proto-req-row" data-row-id="' + esc(r.id) + '">' +
            '<div class="proto-req-main">' +
              avatar(reqUser, 34) +
              '<div class="proto-req-info">' +
                '<div class="proto-req-headline"><strong>' + esc(r.requester_name || reqUser.name) + '</strong> 申请查看 Protocol「<strong>' + esc(r.protocol_title || '未命名规范') + '</strong>」</div>' +
                (r.reason ? '<div class="proto-req-reason">申请说明：' + esc(r.reason) + '</div>' : '') +
                '<div class="proto-req-meta"><span>提交于 ' + esc(fmtTime(r.created_at)) + '</span>' +
                  (r.last_reminded_at ? '<span class="badge b-pku">已催办 · ' + esc(fmtTime(r.last_reminded_at)) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="proto-req-actions">' +
              '<button type="button" class="btn btn-sm btn-sage" data-action="proto-approve" data-req-id="' + esc(r.id) + '">' + icon('ok', 13) + '批准授权</button>' +
              '<button type="button" class="btn btn-sm" data-action="proto-reject" data-req-id="' + esc(r.id) + '">拒绝</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>' +
      '</section>';
    }

    if (!all.length) return html + '<div class="card">' + empty('还没有课题组 Protocol，创建第一份标准操作规范', 'file', addBtn('protocols', '新建 Protocol')) + '</div>';

    return html + '<div class="grid g2 protocol-grid">' + all.map(function (p) {
      const owner = member(p.owner_id || p.created_by);
      const authorName = p.author_name || owner.name || '课题组成员';
      const locked = Boolean(p.locked);
      const canManage = !locked && (Boolean(p.can_manage) || canEdit('protocols', p));

      if (locked) {
        const isPending = p.access_status === 'pending';
        const isRejected = p.access_status === 'rejected';
        return '<article class="card protocol-card is-locked ' + (p.status === 'archived' ? 'is-archived' : '') + '" data-row-id="' + esc(p.id) + '">' +
          '<div class="card-top"><div class="ct-main">' +
            '<div class="badge-row">' +
              '<span class="proto-lock-pill">' + icon('lock', 12) + '仅创建者与 PI 可见</span>' +
              (p.category ? '<span class="badge b-gray">' + esc(p.category) + '</span>' : '') +
              '<span class="small muted">v' + esc(p.version || 1) + '</span>' +
            '</div>' +
            '<h3>' + esc(p.title) + '</h3>' +
            '<div class="small muted">创建者 ' + esc(authorName) + ' · 更新于 ' + fmt(p.updated_at || p.created_at) + '</div>' +
          '</div></div>' +
          '<div class="proto-lock-box">' +
            '<div>' +
              (p.summary ? '<div class="proto-lock-summary">' + esc(p.summary) + '</div>' : '') +
              '<div class="proto-lock-note" style="' + (p.summary ? 'margin-top:8px' : '') + '">' + icon('lock', 14) + '<span>详细实验步骤与正文受权限保护，经创建者或 PI 授权后即可完整查阅。</span></div>' +
            '</div>' +
            '<div class="proto-lock-cta">' +
              (isPending
                ? '<span class="badge b-amber">审批中' + (p.last_reminded_at ? ' · 上次催办 ' + esc(fmtTime(p.last_reminded_at)) : '') + '</span>' +
                  '<button type="button" class="btn btn-sm btn-pku" data-action="proto-remind" data-id="' + esc(p.id) + '" data-req-id="' + esc(p.request_id || '') + '">' + icon('bell', 13) + '催办审批</button>'
                : '<span class="small muted">' + (isRejected ? '上次申请未获通过，可补充说明重新申请' : '申请后自动通知创建者与 PI') + '</span>' +
                  '<button type="button" class="btn btn-sm btn-primary" data-action="proto-request-open" data-id="' + esc(p.id) + '">' + icon('unlock', 13) + '申请查看权限</button>'
              ) +
            '</div>' +
          '</div>' +
        '</article>';
      }

      const approvedUsers = arr(p.approved_users);
      return '<article class="card protocol-card ' + (p.status === 'archived' ? 'is-archived' : '') + '" data-row-id="' + esc(p.id) + '">' +
        '<div class="card-top"><div class="ct-main">' +
          '<div class="badge-row">' +
            '<span class="badge ' + (p.status === 'archived' ? 'b-gray' : 'b-green') + '">' + (p.status === 'archived' ? '已归档' : '生效中') + '</span>' +
            (p.category ? '<span class="badge b-gray">' + esc(p.category) + '</span>' : '') +
            '<span class="badge b-blue">' + (canManage ? '可管理 · 受控共享' : '已获授权可查阅') + '</span>' +
            '<span class="small muted">v' + esc(p.version || 1) + '</span>' +
          '</div>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<div class="small muted">' + esc(p.purpose || p.summary || '课题组标准操作规范') + ' · 创建者 ' + esc(authorName) + '</div>' +
        '</div>' + (canManage ? rowActions('protocols', p) : '') + '</div>' +
        '<div class="protocol-content">' + esc(p.content || '暂无正文') + '</div>' +
        (canManage ? '<div class="proto-auth-strip">' +
          '<span class="proto-auth-label">已授权成员：</span>' +
          (approvedUsers.length ? approvedUsers.map(function (u) {
            return '<span class="proto-user-chip">' + esc(u.name) +
              '<button type="button" class="proto-revoke-btn" title="撤回查看权限" aria-label="撤回 ' + esc(u.name) + ' 的权限" data-action="proto-revoke" data-id="' + esc(p.id) + '" data-user-id="' + esc(u.id) + '" data-user-name="' + esc(u.name) + '">×</button></span>';
          }).join('') : '<span class="small muted">仅创建者与 PI 可见（尚未额外授权其他成员）</span>') +
        '</div>' : '') +
        '<div class="small muted protocol-foot"><span>最近更新：' + fmt(p.updated_at || p.created_at) + '</span></div>' +
      '</article>';
    }).join('') + '</div>';
  }

  /* ---------- 视图：吐槽墙 Lab Wall（课题组内部专属） ---------- */
  const WALL_MOODS = [
    { key: 'rant', label: '实验破防', emoji: '🧪' },
    { key: 'daily', label: '科研日常', emoji: '☕' },
    { key: 'wish', label: '仪器许愿', emoji: '✨' },
    { key: 'idea', label: '灵感碎片', emoji: '💡' },
    { key: 'joy', label: '快乐分享', emoji: '🎉' }
  ];
  const WALL_REACTS = [
    { key: 'coffee', emoji: '☕', label: '续命' },
    { key: 'fire', emoji: '🔥', label: '共鸣' },
    { key: 'hug', emoji: '🤝', label: '抱抱' },
    { key: 'cry', emoji: '😭', label: '破防' },
    { key: 'clap', emoji: '🎉', label: '沾喜气' }
  ];
  const wall = {
    posts: [], loaded: false, loading: false, posting: false,
    filter: 'all', mood: 'rant', anonymous: true, alias: '', content: '',
    openComments: {}, replyAnon: {}, replyText: {}
  };
  function normalizeWallMood(m) {
    const raw = String(m || '').trim();
    const hit = WALL_MOODS.filter(function (x) { return x.key === raw || x.label === raw; })[0];
    if (hit) return hit;
    if (/玄学|破防|算力|崩/.test(raw)) return { key: 'rant', label: raw || '实验破防', emoji: '🧪' };
    if (/许愿|发刊|锦鲤/.test(raw)) return { key: 'wish', label: raw || '仪器许愿', emoji: '✨' };
    if (/灵感|脑洞|约饭/.test(raw)) return { key: 'idea', label: raw || '灵感碎片', emoji: '💡' };
    if (/快乐|Bunny|喜/.test(raw)) return { key: 'joy', label: raw || '快乐分享', emoji: '🎉' };
    return { key: 'daily', label: raw || '科研日常', emoji: '☕' };
  }
  function loadWall(quiet) {
    if (!S.isOnline() || !S.isAuthenticated()) { wall.loaded = true; return Promise.resolve(); }
    if (wall.loading) return Promise.resolve();
    wall.loading = true;
    return S.request('/api/wall').then(function (out) {
      wall.posts = arr(out && out.posts);
      wall.loaded = true; wall.loading = false;
      if (state.view === 'wall' && !document.querySelector('#view textarea:focus, #view input:focus')) render();
      else if (!quiet) renderNav();
    }).catch(function () {
      wall.loaded = true; wall.loading = false;
    });
  }
  function replaceWallPost(updated) {
    if (!updated || !updated.id) return;
    const idx = wall.posts.findIndex(function (p) { return p.id === updated.id; });
    if (idx >= 0) wall.posts[idx] = updated; else wall.posts.unshift(updated);
  }
  function viewWall() {
    const me = AuthAdapter.current() || {};
    const filtered = wall.posts.filter(function (p) {
      if (wall.filter === 'all') return true;
      return normalizeWallMood(p.mood).key === wall.filter;
    });
    let html = '<section class="card wall-composer" aria-label="发布吐槽墙动态">' +
      '<div class="wall-comp-head">' +
        '<div class="wall-comp-title">' + icon('chat', 18) + '<span>课题组内部吐槽墙</span></div>' +
        '<span class="wall-privacy-note">' + icon('lock', 12) + '内部专属空间 · 匿名发布绝不向成员公开真实身份</span>' +
      '</div>' +
      '<div class="wall-mood-row" role="group" aria-label="选择心情分类">' +
        WALL_MOODS.map(function (m) {
          const active = wall.mood === m.key;
          return '<button type="button" class="wall-mood-pill ' + (active ? 'active' : '') + '" aria-pressed="' + active + '" data-action="wall-set-mood" data-value="' + m.key + '">' +
            '<span>' + m.emoji + '</span><span>' + m.label + '</span></button>';
        }).join('') +
      '</div>' +
      '<textarea id="wall-input" class="wall-textarea" rows="3" maxlength="1500" placeholder="记录今天的实验玄学、深夜破防瞬间、仪器许愿或科研小确幸…">' + esc(wall.content) + '</textarea>' +
      '<div class="wall-comp-foot">' +
        '<div class="wall-identity-bar">' +
          '<div class="wall-mode-switch" role="group" aria-label="发布身份">' +
            '<button type="button" class="wall-mode-btn ' + (wall.anonymous ? 'active' : '') + '" data-action="wall-set-anon" data-value="true">匿名发布</button>' +
            '<button type="button" class="wall-mode-btn ' + (!wall.anonymous ? 'active' : '') + '" data-action="wall-set-anon" data-value="false">实名发布</button>' +
          '</div>' +
          (wall.anonymous
            ? '<input type="text" id="wall-alias" class="wall-alias-input" maxlength="28" placeholder="自定义匿名马甲（留空随机分配）" value="' + esc(wall.alias) + '">'
            : '<span class="wall-realname-hint">将以 <strong>' + esc(me.name || '当前成员') + '</strong> 实名展示</span>') +
        '</div>' +
        '<button type="button" class="btn btn-primary" data-action="wall-submit" ' + (wall.posting ? 'disabled' : '') + '>' + (wall.posting ? '发布中…' : '发布上墙') + '</button>' +
      '</div>' +
    '</section>';

    html += '<div class="wall-filter-bar">' +
      '<div class="chips">' +
        '<button type="button" class="chip ' + (wall.filter === 'all' ? 'active' : '') + '" data-action="wall-filter" data-value="all">全部 <span class="chip-count">' + wall.posts.length + '</span></button>' +
        WALL_MOODS.map(function (m) {
          const cnt = wall.posts.filter(function (p) { return normalizeWallMood(p.mood).key === m.key; }).length;
          return '<button type="button" class="chip ' + (wall.filter === m.key ? 'active' : '') + '" data-action="wall-filter" data-value="' + m.key + '">' + m.emoji + ' ' + m.label + (cnt ? ' <span class="chip-count">' + cnt + '</span>' : '') + '</button>';
        }).join('') +
      '</div>' +
      '<span class="small muted">共 ' + filtered.length + ' 条动态</span>' +
    '</div>';

    if (!wall.loaded && S.isOnline()) return html + '<div class="card"><div class="boot-loading"><span class="spinner"></span>正在加载吐槽墙…</div></div>';
    if (!filtered.length) return html + '<div class="card">' + empty(wall.posts.length ? '该分类下还没有动态，换个心情看看吧' : '吐槽墙还空着，写下第一条科研日常或实验吐槽吧', 'chat') + '</div>';

    html += '<div class="wall-grid">' + filtered.map(function (p) {
      const mm = normalizeWallMood(p.mood);
      const disp = p.display_name || (p.anonymous ? '匿名研究员' : '课题组成员');
      const reacts = p.reactions || {};
      const mine = arr(p.my_reactions);
      const comments = arr(p.comments);
      const isOpen = Boolean(wall.openComments[p.id]);
      const replyIsAnon = wall.replyAnon[p.id] !== false;
      const replyVal = wall.replyText[p.id] || '';
      return '<article class="wall-card" data-mood="' + esc(mm.key) + '" data-row-id="' + esc(p.id) + '">' +
        '<div class="wc-head">' +
          '<span class="wc-avatar ' + (p.anonymous ? 'is-anon' : '') + '" aria-hidden="true">' + esc(p.anonymous ? mm.emoji : senderInitial(disp)) + '</span>' +
          '<div class="wc-meta">' +
            '<div class="wc-author-row"><span class="wc-author">' + esc(disp) + '</span>' + (p.anonymous ? '<span class="wc-anon-tag">匿名</span>' : '') + '</div>' +
            '<div class="wc-time">' + esc(fmtTime(p.created_at) || fmt(p.created_at)) + '</div>' +
          '</div>' +
          '<span class="wc-mood-tag"><span>' + mm.emoji + '</span><span>' + esc(mm.label) + '</span></span>' +
          (p.can_delete ? iconBtn('trash', '删除这条动态', 'data-action="wall-del" data-id="' + esc(p.id) + '"', 'danger') : '') +
        '</div>' +
        '<div class="wc-body">' + esc(p.content || '') + '</div>' +
        '<div class="wc-foot">' +
          '<div class="wc-reacts">' + WALL_REACTS.map(function (r) {
            const count = Number(reacts[r.key]) || 0;
            const on = mine.indexOf(r.key) >= 0;
            return '<button type="button" class="wc-react ' + (on ? 'active' : '') + '" title="' + r.label + '" aria-pressed="' + on + '" data-action="wall-react" data-id="' + esc(p.id) + '" data-emoji="' + r.key + '">' +
              '<span>' + r.emoji + '</span>' + (count ? '<span class="rc-num">' + count + '</span>' : '') + '</button>';
          }).join('') + '</div>' +
          '<button type="button" class="wc-comment-toggle ' + (isOpen ? 'open' : '') + '" data-action="wall-toggle-comments" data-id="' + esc(p.id) + '">' +
            icon('chat', 14) + '<span>' + (comments.length ? comments.length + ' 条回应' : '回应') + '</span>' +
          '</button>' +
        '</div>' +
        (isOpen ? '<div class="wc-comments">' +
          (comments.length ? '<div class="wc-comment-list">' + comments.map(function (c) {
            return '<div class="wc-comment-item">' +
              '<div class="wc-comment-top"><strong>' + esc(c.display_name || (c.anonymous ? '匿名同门' : '成员')) + '</strong>' +
                (c.anonymous ? '<span class="wc-anon-tag">匿名</span>' : '') +
                '<span>' + esc(fmtTime(c.created_at)) + '</span>' +
                (c.can_delete ? iconBtn('trash', '删除回应', 'data-action="wall-del-comment" data-id="' + esc(p.id) + '" data-cid="' + esc(c.id) + '"', 'danger') : '') +
              '</div>' +
              '<div class="wc-comment-text">' + esc(c.content || '') + '</div>' +
            '</div>';
          }).join('') + '</div>' : '') +
          '<div class="wc-reply-row">' +
            '<button type="button" class="wc-reply-anon ' + (replyIsAnon ? 'is-anon' : '') + '" data-action="wall-reply-anon" data-id="' + esc(p.id) + '" title="切换匿名或实名回应">' + (replyIsAnon ? '匿名' : '实名') + '</button>' +
            '<input type="text" class="wc-reply-input" id="wall-reply-' + esc(p.id) + '" data-wall-reply="' + esc(p.id) + '" maxlength="500" placeholder="写下你的回应…" value="' + esc(replyVal) + '">' +
            '<button type="button" class="btn btn-sm btn-primary wc-reply-send" data-action="wall-send-comment" data-id="' + esc(p.id) + '">发送</button>' +
          '</div>' +
        '</div>' : '') +
      '</article>';
    }).join('') + '</div>';

    return html;
  }
  function syncWallComposerDom() {
    const box = document.getElementById('wall-input');
    if (box) wall.content = box.value;
    const al = document.getElementById('wall-alias');
    if (al) wall.alias = al.value;
  }
  function wallClick(a, el) {
    if (a === 'wall-set-mood') { syncWallComposerDom(); wall.mood = el.dataset.value; render(); return true; }
    if (a === 'wall-set-anon') { syncWallComposerDom(); wall.anonymous = el.dataset.value === 'true'; render(); return true; }
    if (a === 'wall-filter') { syncWallComposerDom(); wall.filter = el.dataset.value; render(); return true; }
    if (a === 'wall-toggle-comments') {
      syncWallComposerDom();
      const id = el.dataset.id;
      wall.openComments[id] = !wall.openComments[id];
      render();
      return true;
    }
    if (a === 'wall-reply-anon') {
      syncWallComposerDom();
      const id = el.dataset.id;
      wall.replyAnon[id] = wall.replyAnon[id] === false;
      render();
      return true;
    }
    if (a === 'wall-submit') {
      syncWallComposerDom();
      const content = wall.content.trim();
      if (!content) { toast('请先写下想发布的内容', 'error'); const b = document.getElementById('wall-input'); if (b) b.focus(); return true; }
      if (!S.isOnline()) {
        const me = AuthAdapter.current() || {};
        wall.posts.unshift({
          id: 'wp-' + Date.now(), content: content, mood: wall.mood, anonymous: wall.anonymous,
          display_name: wall.anonymous ? (wall.alias.trim() || '深夜摇菌人') : (me.name || '演示成员'),
          can_delete: true, reactions: {}, my_reactions: [], comments: [], created_at: new Date().toISOString()
        });
        wall.content = ''; toast('已发布到吐槽墙', 'success'); render(); return true;
      }
      wall.posting = true; render();
      S.request('/api/wall', { method: 'POST', body: { content: content, mood: wall.mood, anonymous: wall.anonymous, alias: wall.anonymous ? wall.alias.trim() : '' } }).then(function (out) {
        wall.posting = false; wall.content = '';
        if (out && out.post) wall.posts.unshift(out.post);
        wall.filter = 'all';
        toast('已发布到吐槽墙', 'success'); render();
      }).catch(function (err) {
        wall.posting = false; render();
        toast('发布失败：' + (err && err.message ? err.message : '请重试'), 'error');
      });
      return true;
    }
    if (a === 'wall-react') {
      syncWallComposerDom();
      const id = el.dataset.id, emoji = el.dataset.emoji;
      if (!S.isOnline()) {
        const p = wall.posts.filter(function (x) { return x.id === id; })[0];
        if (p) {
          p.reactions = p.reactions || {}; p.my_reactions = arr(p.my_reactions);
          const idx = p.my_reactions.indexOf(emoji);
          if (idx >= 0) { p.my_reactions.splice(idx, 1); p.reactions[emoji] = Math.max(0, (p.reactions[emoji] || 1) - 1); }
          else { p.my_reactions.push(emoji); p.reactions[emoji] = (p.reactions[emoji] || 0) + 1; }
          render();
        }
        return true;
      }
      S.request('/api/wall/' + encodeURIComponent(id) + '/react', { method: 'POST', body: { emoji: emoji } }).then(function (out) {
        if (out && out.post) replaceWallPost(out.post);
        render();
      }).catch(function (err) { toast('互动失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      return true;
    }
    if (a === 'wall-send-comment') {
      syncWallComposerDom();
      const id = el.dataset.id;
      const input = document.getElementById('wall-reply-' + id);
      const text = (input ? input.value : (wall.replyText[id] || '')).trim();
      if (!text) { toast('请填写回应内容', 'error'); if (input) input.focus(); return true; }
      const anon = wall.replyAnon[id] !== false;
      if (!S.isOnline()) {
        const p = wall.posts.filter(function (x) { return x.id === id; })[0];
        const me = AuthAdapter.current() || {};
        if (p) {
          p.comments = arr(p.comments);
          p.comments.push({ id: 'wc-' + Date.now(), content: text, anonymous: anon, display_name: anon ? '匿名同门' : (me.name || '成员'), created_at: new Date().toISOString(), can_delete: true });
          wall.replyText[id] = ''; render();
        }
        return true;
      }
      el.disabled = true;
      S.request('/api/wall/' + encodeURIComponent(id) + '/comment', { method: 'POST', body: { content: text, anonymous: anon } }).then(function (out) {
        wall.replyText[id] = '';
        if (out && out.post) replaceWallPost(out.post);
        render();
      }).catch(function (err) {
        el.disabled = false;
        toast('发送失败：' + (err && err.message ? err.message : '请重试'), 'error');
      });
      return true;
    }
    if (a === 'wall-del') {
      const id = el.dataset.id;
      confirmDialog({ title: '删除这条吐槽墙动态？', body: '删除后不可恢复。', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        if (!S.isOnline()) { wall.posts = wall.posts.filter(function (x) { return x.id !== id; }); render(); return; }
        S.request('/api/wall/' + encodeURIComponent(id), { method: 'DELETE' }).then(function () {
          wall.posts = wall.posts.filter(function (x) { return x.id !== id; });
          toast('动态已删除', 'success'); render();
        }).catch(function (err) { toast('删除失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      });
      return true;
    }
    if (a === 'wall-del-comment') {
      const id = el.dataset.id, cid = el.dataset.cid;
      confirmDialog({ title: '删除这条回应？', okText: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        if (!S.isOnline()) {
          const p = wall.posts.filter(function (x) { return x.id === id; })[0];
          if (p) { p.comments = arr(p.comments).filter(function (c) { return c.id !== cid; }); render(); }
          return;
        }
        S.request('/api/wall/' + encodeURIComponent(id) + '/comments/' + encodeURIComponent(cid), { method: 'DELETE' }).then(function () {
          const p = wall.posts.filter(function (x) { return x.id === id; })[0];
          if (p) p.comments = arr(p.comments).filter(function (c) { return c.id !== cid; });
          toast('回应已删除', 'success'); render();
        }).catch(function (err) { toast('删除失败：' + (err && err.message ? err.message : '请重试'), 'error'); });
      });
      return true;
    }
    return false;
  }

  /* ---------- 视图：设置 ---------- */
  function viewSettings() {
    const cfg = S.aiConfig(), workspace = S.workspace() || {}, manage = S.can('manage');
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
        if (!q || hit(it.label) || hit(g.group)) push({ icon: it.icon, label: it.label, hint: '前往', run: function () { setView(it.id); } });
      });
    });
    [
      { label: '今日上报', icon: 'edit', run: goReport },
      { label: '新建任务', icon: 'plus', run: function () { setView('tasks'); openForm('tasks'); } },
      { label: '新建项目', icon: 'plus', run: function () { setView('projects'); openForm('projects'); } },
      { label: '添加文献', icon: 'plus', run: function () { setView('papers'); openForm('papers'); } },
      { label: '新建日程', icon: 'plus', run: function () { setView('calendar'); openForm('events'); } },
      { label: '新建实验记录', icon: 'plus', run: function () { setView('experiments'); openForm('experiments'); } },
      { label: '打开实验计时器', icon: 'timer', run: function () { if (window.LabTimers) window.LabTimers.toggle(true); } },
      { label: '键盘快捷键', icon: 'keyboard', run: function () { openShortcuts(); } }
    ].forEach(function (a) { if (!q || hit(a.label)) push({ icon: a.icon, label: a.label, hint: '操作', run: a.run }); });
    if (!q) return out;
    const sources = [
      ['projects', 'projects', 'folder', '项目', function (p) { return [p.title, p.goal, p.notes]; }, function (p) { return p.kind + ' · 进度 ' + (Number(p.progress) || 0) + '%'; }],
      ['tasks', 'tasks', 'check', '任务', function (t) { return [t.title]; }, function (t) { return statusText(t.status) + ' · ' + member(t.assignee_id).name; }],
      ['papers', 'papers', 'book', '文献', function (p) { return [p.title, p.authors, arr(p.tags).join(' '), p.venue]; }, function (p) { return [p.authors, p.year].filter(Boolean).join(' · '); }],
      ['experiments', 'experiments', 'flask', '实验', function (r) { return [r.title, r.conclusion, r.results]; }, function (r) { return fmt(r.date || r.created_at); }],
      ['events', 'calendar', 'calendar', '日程', function (e) { return [e.title]; }, function (e) { return fmt(e.date) + ' · ' + e.type; }],
      ['analyses', 'analyses', 'chart', '分析', function (a) { return [a.title, a.dataset, a.script, a.result]; }, function (a) { return a.tool; }]
    ];
    sources.forEach(function (src) {
      S.list(src[0]).filter(function (row) { return src[4](row).some(hit); }).slice(0, 5).forEach(function (row) {
        push({ icon: src[2], label: row.title, sub: src[5](row), hint: src[3], run: function () { jumpTo(src[1], row.id); } });
      });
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
  const VIEWS = {
    overview: viewOverview, daily: viewDaily, projects: viewProjects, tasks: viewTasks,
    experiments: viewExperiments, papers: viewPapers, calendar: viewCalendar, analyses: viewAnalyses, reviews: viewReviews,
    nudges: viewNudges, mailbox: viewMailbox, protocols: viewProtocols, wall: viewWall, members: viewMembers, settings: viewSettings
  };
  function render() {
    const root = document.getElementById('view');
    // 重绘会替换输入框：记住焦点与光标位置，搜索时才能连续输入
    const active = document.activeElement;
    const keep = active && active.id && root.contains(active) ? { id: active.id, start: active.selectionStart, end: active.selectionEnd } : null;
    Charts.reset();
    renderBrand(); renderNav(); renderMemberSwitch(); renderTopbar();
    root.innerHTML = (VIEWS[state.view] || viewOverview)();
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
    if (v === 'wall' && S.isOnline()) loadWall(true);
    render();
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
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'mask') { if (e.target === el) closeModal(); return; }
    if (a === 'close-modal') { closeModal(); return; }
    if (a === 'close-palette') { if (e.target === el) closePalette(); return; }
    if (a === 'open-palette') { openPalette(); return; }
    if (a === 'pal-run') { runPalette(Number(el.dataset.index)); return; }
    if (a === 'open-sidebar') { openSidebar(); return; }
    if (a === 'close-sidebar') { closeSidebar(); return; }
    if (mailClick(a, el)) return;
    if (protoClick(a, el)) return;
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
  document.addEventListener('submit', function (e) {
    const form = e.target;
    if (form.id === 'modal-form') { e.preventDefault(); submitForm(form); return; }
    if (form.id === 'proto-request-form') {
      e.preventDefault();
      const protoId = form.dataset.id, reason = val('proto-req-reason').trim();
      const btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }
      S.request('/api/protocols/' + encodeURIComponent(protoId) + '/request', { method: 'POST', body: { reason: reason } }).then(function () {
        closeModal();
        toast('已提交查看申请，系统已邮件通知创建者与 PI', 'success');
        return syncProtoState();
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = '提交查看申请'; }
        toast('申请失败：' + (err && err.message ? err.message : '请重试'), 'error');
      });
      return;
    }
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
    if (t.classList.contains('experiment-file-input')) { uploadExperimentFiles(t); return; }
    if (t.id === 'user-select') { AuthAdapter.switchTo(t.value); toast('已切换为 ' + AuthAdapter.current().name); render(); return; }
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
    if (t.classList.contains('paper-state')) { S.update('papers', t.dataset.id, { read_state: t.value }); toast('阅读状态已更新', 'success'); render(); return; }
    if (t.dataset.action === 'toggle-event') { S.update('events', t.dataset.id, { done: t.checked }); render(); return; }
    if (t.dataset.action === 'toggle-milestone') {
      const index = Number(t.dataset.index), checked = t.checked;
      saveMilestones(t.dataset.id, function (list) { if (list[index]) list[index].done = checked; });
      return;
    }
    if (t.dataset.action === 'notif-pref') { if (window.LabNotifications) window.LabNotifications.setPref(t.dataset.key, t.checked); return; }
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
    if (e.target.id === 'wall-input') wall.content = e.target.value;
    if (e.target.id === 'wall-alias') wall.alias = e.target.value;
    if (e.target.dataset && e.target.dataset.wallReply) wall.replyText[e.target.dataset.wallReply] = e.target.value;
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
    if (e.key === 'Enter' && !e.isComposing && e.target && e.target.dataset && e.target.dataset.wallReply) {
      e.preventDefault();
      const sendBtn = document.querySelector('[data-action="wall-send-comment"][data-id="' + e.target.dataset.wallReply + '"]');
      if (sendBtn) sendBtn.click();
      return;
    }
    if (e.key === 'Escape') { if (modalOpen()) closeModal(); else closeSidebar(); return; }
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
  const GOTO = { o: 'overview', d: 'daily', p: 'projects', t: 'tasks', e: 'experiments', l: 'papers', c: 'calendar', a: 'analyses', r: 'reviews', i: 'mailbox', u: 'nudges', k: 'protocols', w: 'wall', m: 'members', s: 'settings' };
  const NEW_FOR = { projects: 'projects', tasks: 'tasks', experiments: 'experiments', papers: 'papers', calendar: 'events', analyses: 'analyses', reviews: 'reviews', nudges: 'nudges', protocols: 'protocols' };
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
    state.view = v; closeSidebar(); closePalette(); render(); window.scrollTo(0, 0);
  });
  document.getElementById('quick-report').addEventListener('click', goReport);
  S.onError(function (err) {
    toast('同步失败：' + (err && err.message ? err.message : '请检查网络后重试'), 'error');
    render();
  });

  renderChrome();
  mountToday();
  render();
  if (S.isOnline()) {
    loadMail();
    loadWall(true);
    setInterval(function () { if (!document.hidden) { loadMail(true); if (state.view === 'wall') loadWall(true); } }, 60000);
  }
  if (window.LabNotifications) window.LabNotifications.check();
  }
  S.init().then(boot).catch(function (err) {
    const root = document.getElementById('view');
    if (root) { root.textContent = '工作台加载失败：' + (err && err.message ? err.message : '请刷新重试'); root.className = 'view empty'; }
  });
})();
