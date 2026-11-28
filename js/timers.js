/* 实验计时器：多路倒计时，适合离心、孵育、染色、PCR 等等待步骤。
 * 结束时间以绝对时间保存在本机浏览器，刷新或切换页面不会丢失；到点后弹出提醒、提示音和浏览器通知。 */
window.LabTimers = (function () {
  'use strict';
  const KEY = 'lab-workbench:timers';
  const PRESETS = [
    { label: '曝光', min: 1 }, { label: '离心', min: 5 }, { label: '染色', min: 15 },
    { label: '孵育', min: 30 }, { label: '封闭', min: 60 }, { label: 'PCR', min: 120 }
  ];
  let timers = load();
  let open = false, openedAt = 0, ticker = null, audio = null, baseTitle = null;
  const root = document.createElement('div');
  root.id = 'timer-root';
  document.body.appendChild(root);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() {
    try { const list = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(list) ? list.filter(function (t) { return t && t.id && t.total > 0; }).slice(0, 12) : []; } catch (_) { return []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(timers)); } catch (_) {} }
  function remaining(t) { return t.endsAt ? Math.max(0, t.endsAt - Date.now()) : Math.max(0, t.remaining); }
  function running(t) { return Boolean(t.endsAt) && !t.done; }
  function clock(ms) {
    const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const two = function (n) { return String(n).padStart(2, '0'); };
    return h ? h + ':' + two(m) + ':' + two(sec) : two(m) + ':' + two(sec);
  }
  function add(label, minutes) {
    const ms = Math.round(Math.max(.1, Math.min(24 * 60, Number(minutes) || 0)) * 60000);
    timers.unshift({ id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: String(label || '计时').slice(0, 30), total: ms, remaining: ms, endsAt: Date.now() + ms, done: false });
    timers = timers.slice(0, 12);
    unlockAudio(); save(); render(); sync();
  }
  function find(id) { return timers.find(function (t) { return t.id === id; }); }
  function act(id, action) {
    const t = find(id);
    if (!t) return;
    if (action === 'pause' && running(t)) { t.remaining = remaining(t); t.endsAt = null; }
    else if (action === 'resume' && !t.endsAt && !t.done) { t.endsAt = Date.now() + t.remaining; }
    else if (action === 'plus') { if (t.done) { t.done = false; t.remaining = 60000; t.endsAt = Date.now() + 60000; } else if (t.endsAt) t.endsAt += 60000; else t.remaining += 60000; t.total += 60000; }
    else if (action === 'reset') { t.done = false; t.remaining = t.total; t.endsAt = Date.now() + t.total; }
    else if (action === 'remove') { timers = timers.filter(function (x) { return x.id !== id; }); }
    unlockAudio(); save(); render(); sync();
  }

  /* 提示音：用 WebAudio 合成三声短促的提示，不依赖音频文件 */
  function unlockAudio() {
    if (audio) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) try { audio = new Ctx(); } catch (_) { audio = null; }
  }
  function beep() {
    if (!audio) return;
    try {
      if (audio.state === 'suspended') audio.resume();
      [0, .28, .56].forEach(function (offset) {
        const o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + offset;
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.18, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + .22);
        o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + .24);
      });
    } catch (_) {}
  }
  function finish(t) {
    t.done = true; t.endsAt = null; t.remaining = 0;
    save(); beep();
    if (window.LabNotifications) window.LabNotifications.notify('⏰ ' + t.label + ' 计时结束', '共 ' + clock(t.total) + '，可以进行下一步了。', 'timer-' + t.id);
    if (!open) toggle(true); else render();
  }

  function tick() {
    let changed = false;
    timers.forEach(function (t) { if (running(t) && remaining(t) <= 0) { finish(t); changed = true; } });
    if (open && !changed) timers.forEach(function (t) {
      const row = root.querySelector('[data-timer="' + t.id + '"]');
      if (!row) return;
      const left = remaining(t);
      row.querySelector('.tm-time').textContent = clock(left);
      row.style.setProperty('--p', (1 - left / t.total).toFixed(4));
    });
    updateBadge();
    if (!timers.some(running) && !open) stopTicker();
  }
  function sync() { updateBadge(); if (timers.some(running) || open) startTicker(); }
  function startTicker() { if (!ticker) ticker = setInterval(tick, 250); }
  function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; } }

  function updateBadge() {
    const btn = document.getElementById('timer-btn');
    const active = timers.filter(running).sort(function (a, b) { return remaining(a) - remaining(b); });
    const done = timers.filter(function (t) { return t.done; }).length;
    if (btn) {
      const badge = btn.querySelector('.tm-badge');
      btn.classList.toggle('is-running', active.length > 0);
      btn.classList.toggle('is-done', done > 0);
      if (badge) badge.textContent = done ? '完成' : (active.length ? clock(remaining(active[0])) : '');
      btn.setAttribute('aria-label', '实验计时器' + (active.length ? '，' + active.length + ' 个进行中' : ''));
    }
    if (baseTitle === null) baseTitle = document.title;
    if (done) { if (document.title.indexOf('⏰') !== 0) { baseTitle = document.title; document.title = '⏰ 计时结束 · ' + baseTitle; } }
    else if (document.title.indexOf('⏰') === 0) document.title = baseTitle;
  }

  function render() {
    if (!open) { root.innerHTML = ''; root.classList.remove('open'); return; }
    root.classList.add('open');
    root.innerHTML = '<div class="tm-panel" role="dialog" aria-label="实验计时器">' +
      '<div class="tm-head"><div><div class="hud">Bench <b>Timers</b></div><strong>实验计时器</strong></div><button type="button" class="icon-btn sm" data-tm="close" aria-label="关闭计时器">×</button></div>' +
      '<div class="tm-presets">' + PRESETS.map(function (p) {
        return '<button type="button" class="tm-preset" data-tm="preset" data-label="' + esc(p.label) + '" data-min="' + p.min + '"><b>' + esc(p.label) + '</b><span>' + (p.min >= 60 ? (p.min / 60) + ' h' : p.min + '′') + '</span></button>';
      }).join('') + '</div>' +
      '<form class="tm-custom" data-tm-form><input type="text" name="label" maxlength="30" placeholder="步骤名称，例如：37℃ 孵育" aria-label="计时名称"><input type="number" name="min" min="0.1" max="1440" step="any" value="10" aria-label="分钟"><span class="hud">min</span><button type="submit" class="btn btn-primary btn-sm">开始</button></form>' +
      '<div class="tm-list">' + (timers.length ? timers.map(function (t) {
        const left = remaining(t);
        return '<div class="tm-item ' + (t.done ? 'done ' : '') + (!t.endsAt && !t.done ? 'paused' : '') + '" data-timer="' + t.id + '" style="--p:' + (1 - left / t.total).toFixed(4) + '">' +
          '<div class="tm-ring" aria-hidden="true"></div>' +
          '<div class="tm-main"><div class="tm-label">' + esc(t.label) + '</div><div class="tm-time">' + (t.done ? '00:00' : clock(left)) + '</div><div class="hud">' + (t.done ? '<b>已完成</b>' : !t.endsAt ? '已暂停' : '共 ' + clock(t.total)) + '</div></div>' +
          '<div class="tm-actions">' +
          (t.done ? '<button type="button" class="btn btn-sm btn-primary" data-tm="remove" data-id="' + t.id + '">知道了</button><button type="button" class="btn btn-sm" data-tm="reset" data-id="' + t.id + '">再来一次</button>' :
            (t.endsAt ? '<button type="button" class="btn btn-sm" data-tm="pause" data-id="' + t.id + '">暂停</button>' : '<button type="button" class="btn btn-sm btn-primary" data-tm="resume" data-id="' + t.id + '">继续</button>') +
            '<button type="button" class="btn btn-sm" data-tm="plus" data-id="' + t.id + '">+1′</button><button type="button" class="btn btn-sm btn-ghost btn-danger" data-tm="remove" data-id="' + t.id + '" aria-label="删除计时">删除</button>') +
          '</div></div>';
      }).join('') : '<div class="tm-empty">点上方预设或自定义时长，开始一段计时。<br>可同时运行多个计时，刷新页面也不会中断。</div>') + '</div>' +
      '<div class="tm-foot hud">到点会响铃并发送浏览器通知（需在「设置」中开启）</div></div>';
  }
  function toggle(force) {
    open = typeof force === 'boolean' ? force : !open;
    if (open) openedAt = Date.now();
    render(); sync();
    if (open) { const btn = root.querySelector('.tm-preset'); if (btn) btn.focus({ preventScroll: true }); }
  }

  root.addEventListener('click', function (e) {
    const el = e.target.closest('[data-tm]');
    if (!el) return;
    const a = el.dataset.tm;
    if (a === 'close') toggle(false);
    else if (a === 'preset') add(el.dataset.label, Number(el.dataset.min));
    else act(el.dataset.id, a);
  });
  root.addEventListener('submit', function (e) {
    const form = e.target.closest('[data-tm-form]');
    if (!form) return;
    e.preventDefault();
    const min = Number(form.min.value);
    if (!(min > 0)) { form.min.focus(); return; }
    add(form.label.value.trim() || '自定义计时', min);
  });
  document.addEventListener('click', function (e) {
    const btn = e.target.closest ? e.target.closest('#timer-btn') : null;
    if (btn) { toggle(); return; }
    if (open && Date.now() - openedAt > 120 && !root.contains(e.target) && e.target.isConnected) toggle(false);
  });
  document.addEventListener('keydown', function (e) { if (open && e.key === 'Escape') { toggle(false); const b = document.getElementById('timer-btn'); if (b) b.focus(); } });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { timers = load(); render(); sync(); } });

  // 页面关闭期间到点的计时，在回来时补一次提醒
  sync(); tick();
  return { toggle: toggle, add: add, list: function () { return timers.slice(); }, sync: sync };
})();
