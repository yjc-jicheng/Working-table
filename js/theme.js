/* 暖色明场外观与个人皮肤。放在 <head> 中同步执行，避免首屏闪烁。 */
window.LabTheme = (function () {
  'use strict';
  const KEY = 'lab-workbench:theme';
  const SKIN_KEY = 'lab-workbench:skin';
  const DEFAULT_MODE = 'light';
  const SKINS = ['classic', 'cosmic', 'sakura'];
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const listeners = [];

  // The deployed warm-alabaster design is a light-only interface; discard the
  // old browser-local dark-mode toggle while preserving account-level skins.
  try { localStorage.removeItem(KEY); } catch (_) { /* ignore restricted storage */ }

  function mode() {
    try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' || v === 'auto' ? v : DEFAULT_MODE; } catch (_) { return DEFAULT_MODE; }
  }
  function isDark() { const m = mode(); return m === 'dark' || (m === 'auto' && Boolean(media && media.matches)); }
  function skin() {
    try { const value = localStorage.getItem(SKIN_KEY); return SKINS.indexOf(value) >= 0 ? value : 'classic'; } catch (_) { return 'classic'; }
  }
  function apply() {
    const dark = isDark();
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-skin', skin());
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#070706' : '#F2F0E9');
    listeners.forEach(function (fn) { try { fn(dark); } catch (_) {} });
  }
  function set(next) {
    try { if (next === DEFAULT_MODE) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (_) { /* 无痕模式下仅本次生效 */ }
    apply();
  }
  function toggle() { set(isDark() ? 'light' : 'dark'); }
  function setAccent(color) {
    const style = document.documentElement.style;
    const props = ['accent', 'accent-solid', 'accent-solid-hover', 'accent-ink', 'accent-soft', 'pku', 'pku-soft', 'pku-ink', 'focus', 'sidebar', 'bg', 'chart-1'];
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      props.forEach(key => style.removeProperty('--' + key));
      return;
    }
    // Use a darker variant for labels and white-on-color buttons, even for a pastel choice.
    const rgb = color.slice(1).match(/../g).map(s => parseInt(s, 16));
    function mix(factor, base = 0) {
      return 'rgb(' + rgb.map(c => Math.round(base + (c - base) * factor)).join(',') + ')';
    }
    function lum(factor) {
      return rgb.reduce((sum, c, i) => {
        const x = c * factor / 255;
        return sum + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
      }, 0);
    }
    let strength = 1;
    while (lum(strength) > .15) strength *= .92;
    const ink = mix(strength), deep = mix(strength * .82);
    const values = [ink, ink, deep, deep, mix(.12, 255), ink, mix(.13, 255), deep,
      mix(.44, 255), mix(.12, 246), mix(.05, 252), ink];
    props.forEach((key, i) => style.setProperty('--' + key, values[i]));
  }
  function setSkin(next, accentColor) {
    setAccent(accentColor);
    const value = SKINS.indexOf(next) >= 0 ? next : 'classic';
    try { if (value === 'classic') localStorage.removeItem(SKIN_KEY); else localStorage.setItem(SKIN_KEY, value); } catch (_) { /* 无痕模式下仅本次生效 */ }
    apply();
  }
  function onChange(fn) { listeners.push(fn); }

  if (media) {
    const handler = function () { if (mode() === 'auto') apply(); };
    if (media.addEventListener) media.addEventListener('change', handler); else if (media.addListener) media.addListener(handler);
  }
  apply();
  return { mode: mode, isDark: isDark, set: set, toggle: toggle, skin: skin, setSkin: setSkin, onChange: onChange };
})();
