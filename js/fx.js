/* 视觉动效：卡片光标聚光、数字滚动、顶栏实时时钟、显微视野画布。
 * 全部可降级：prefers-reduced-motion 时只保留静态效果。 */
window.LabFX = (function () {
  'use strict';
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* ---------- 卡片聚光：把光标坐标写进 CSS 变量 ---------- */
  let spotTarget = null, spotX = 0, spotY = 0, spotQueued = false;
  function flushSpot() {
    spotQueued = false;
    if (!spotTarget) return;
    const r = spotTarget.getBoundingClientRect();
    spotTarget.style.setProperty('--mx', (spotX - r.left) + 'px');
    spotTarget.style.setProperty('--my', (spotY - r.top) + 'px');
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const card = e.target && e.target.closest ? e.target.closest('.card') : null;
    if (spotTarget && spotTarget !== card) { spotTarget.style.removeProperty('--mx'); spotTarget.style.removeProperty('--my'); }
    spotTarget = card; spotX = e.clientX; spotY = e.clientY;
    if (card && !spotQueued) { spotQueued = true; requestAnimationFrame(flushSpot); }
  }, { passive: true });

  /* ---------- 数字滚动：.m-value / [data-count] ---------- */
  function countUp(root) {
    if (reduce.matches || !root) return;
    root.querySelectorAll('.m-value, [data-count]').forEach(function (el) {
      const text = el.textContent.trim();
      const m = /^(\d{1,6})(.*)$/.exec(text);
      if (!m) return;
      const target = Number(m[1]), suffix = m[2];
      if (target < 2) return;
      const start = performance.now(), dur = 700 + Math.min(500, target * 6);
      el.textContent = '0' + suffix;
      (function step(now) {
        const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (t < 1 && el.isConnected) requestAnimationFrame(step);
      })(start);
    });
  }

  /* ---------- 顶栏时钟 ---------- */
  let clockTimer = null;
  function mountClock(el, dateText) {
    if (!el) return;
    el.innerHTML = '<span class="live-dot" aria-hidden="true"></span><span>' + dateText + '</span><span class="clock" aria-hidden="true"></span>';
    const clock = el.querySelector('.clock');
    function tick() { const d = new Date(); clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); }
    tick();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(tick, 1000);
  }

  /* ---------- 显微视野：漂移的荧光细胞 + 扫描线 + ROI 跟随 ---------- */
  function field(canvas, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return { stop: function () {} };
    const CH = [ // 荧光通道：FITC 青、DAPI 蓝、mCherry 红、Cy5 紫
      [92, 242, 193], [110, 155, 255], [255, 92, 122], [199, 146, 255]
    ];
    // 明场：H&E 染色切片配色（伊红胞质 / 苏木精胞核），用正片叠底绘制
    const HE = [[226, 110, 160], [214, 96, 150], [236, 140, 178], [200, 120, 190]];
    let light = Boolean(opts.light);
    let w = 0, h = 0, dpr = 1, cells = [], raf = 0, running = true, last = performance.now();
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    function rand(a, b) { return a + Math.random() * (b - a); }
    function makeCell() {
      const r = rand(10, 46) * (w < 700 ? .7 : 1);
      const weights = [.5, .25, .15, .1];
      let pick = Math.random(), ch = 0;
      for (let i = 0; i < weights.length; i++) { if (pick < weights[i]) { ch = i; break; } pick -= weights[i]; }
      return {
        x: rand(0, w), y: rand(0, h), r: r, vx: rand(-6, 6), vy: rand(-5, 5),
        ch: ch, phase: rand(0, Math.PI * 2), wob: rand(.04, .12), nuc: rand(.32, .5), bright: rand(.35, 1),
        lobes: Math.floor(rand(5, 9)), seed: rand(0, 100)
      };
    }
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(70, Math.max(18, (w * h) / 26000)));
      while (cells.length < target) cells.push(makeCell());
      cells.length = target;
    }
    function blob(c, t) {
      ctx.beginPath();
      for (let i = 0; i <= c.lobes * 4; i++) {
        const a = (i / (c.lobes * 4)) * Math.PI * 2;
        const k = 1 + Math.sin(a * c.lobes + c.seed + t * .6) * c.wob + Math.sin(a * 3 - t * .4 + c.seed) * c.wob * .6;
        const x = c.x + Math.cos(a) * c.r * k, y = c.y + Math.sin(a) * c.r * k;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    function draw(now) {
      if (!running) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      pointer.x += (pointer.tx - pointer.x) * .12; pointer.y += (pointer.ty - pointer.y) * .12;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = light ? 'multiply' : 'lighter';
      const accent = light ? '10,143,108' : '92,242,193';
      for (const c of cells) {
        if (!reduce.matches) {
          c.x += c.vx * dt; c.y += c.vy * dt;
          // 布朗运动式的轻微抖动
          c.vx += rand(-4, 4) * dt; c.vy += rand(-4, 4) * dt;
          c.vx = Math.max(-9, Math.min(9, c.vx)); c.vy = Math.max(-9, Math.min(9, c.vy));
          // 光标附近的细胞轻轻避让
          const dx = c.x - pointer.x, dy = c.y - pointer.y, d2 = dx * dx + dy * dy;
          if (d2 < 22000 && d2 > 1) { const f = 18 / Math.sqrt(d2); c.vx += dx * f * dt * .2; c.vy += dy * f * dt * .2; }
        }
        const m = c.r * 2;
        if (c.x < -m) c.x = w + m; if (c.x > w + m) c.x = -m;
        if (c.y < -m) c.y = h + m; if (c.y > h + m) c.y = -m;
        const col = (light ? HE : CH)[c.ch], flick = .75 + .25 * Math.sin(t * 1.3 + c.phase);
        const a = (light ? .34 : .2) * c.bright * flick;
        // 胞体
        const g = ctx.createRadialGradient(c.x, c.y, c.r * .1, c.x, c.y, c.r * 1.25);
        g.addColorStop(0, 'rgba(' + col + ',' + (a * 1.1) + ')');
        g.addColorStop(.7, 'rgba(' + col + ',' + (a * .55) + ')');
        g.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = g; blob(c, t); ctx.fill();
        // 膜边缘
        ctx.strokeStyle = 'rgba(' + col + ',' + (a * 1.4) + ')'; ctx.lineWidth = .8; ctx.stroke();
        // 细胞核（DAPI 蓝）
        const nr = c.r * c.nuc;
        const ng = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, nr);
        const nuc = light ? '78,58,150' : '120,160,255';
        ng.addColorStop(0, 'rgba(' + nuc + ',' + ((light ? .55 : .38) * c.bright) + ')');
        ng.addColorStop(1, 'rgba(' + nuc + ',0)');
        ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(c.x + Math.sin(t + c.seed) * 1.5, c.y, nr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // 扫描线
      if (!reduce.matches) {
        const sy = (t * 60) % (h + 200) - 100;
        const sg = ctx.createLinearGradient(0, sy - 60, 0, sy + 2);
        sg.addColorStop(0, 'rgba(' + accent + ',0)'); sg.addColorStop(1, 'rgba(' + accent + ',.07)');
        ctx.fillStyle = sg; ctx.fillRect(0, sy - 60, w, 62);
        ctx.fillStyle = 'rgba(' + accent + ',.22)'; ctx.fillRect(0, sy, w, 1);
      }
      // ROI 框
      if (pointer.active && opts.roi !== false) {
        const s = 92, x = pointer.x - s / 2, y = pointer.y - s / 2, l = 14;
        ctx.strokeStyle = 'rgba(' + accent + ',.9)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + l); ctx.lineTo(x, y); ctx.lineTo(x + l, y);
        ctx.moveTo(x + s - l, y); ctx.lineTo(x + s, y); ctx.lineTo(x + s, y + l);
        ctx.moveTo(x + s, y + s - l); ctx.lineTo(x + s, y + s); ctx.lineTo(x + s - l, y + s);
        ctx.moveTo(x + l, y + s); ctx.lineTo(x, y + s); ctx.lineTo(x, y + s - l);
        ctx.stroke();
        ctx.setLineDash([2, 4]); ctx.strokeStyle = 'rgba(' + accent + ',.4)';
        ctx.beginPath(); ctx.moveTo(pointer.x - 7, pointer.y); ctx.lineTo(pointer.x + 7, pointer.y); ctx.moveTo(pointer.x, pointer.y - 7); ctx.lineTo(pointer.x, pointer.y + 7); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '10px ' + getComputedStyle(document.documentElement).getPropertyValue('--mono');
        ctx.fillStyle = 'rgba(' + accent + ',.95)';
        ctx.fillText('25 µm ROI', x, y - 6);
        if (opts.onPointer) opts.onPointer(pointer.x / Math.max(1, w), pointer.y / Math.max(1, h));
      }
      raf = requestAnimationFrame(draw);
    }
    function move(e) { const r = canvas.getBoundingClientRect(); pointer.tx = e.clientX - r.left; pointer.ty = e.clientY - r.top; if (!pointer.active) { pointer.x = pointer.tx; pointer.y = pointer.ty; } pointer.active = true; }
    function leave() { pointer.active = false; }
    const host = opts.host || canvas;
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    window.addEventListener('resize', resize);
    function onVisibility() {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running && canvas.isConnected) { running = true; last = performance.now(); raf = requestAnimationFrame(draw); }
    }
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    raf = requestAnimationFrame(draw);
    return {
      setLight: function (on) { light = Boolean(on); },
      stop: function () {
        running = false; cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVisibility);
        host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave);
      }
    };
  }

  return { countUp: countUp, mountClock: mountClock, field: field, reducedMotion: function () { return reduce.matches; } };
})();
