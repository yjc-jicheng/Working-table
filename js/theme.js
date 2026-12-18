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
  function setSkin(next) {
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
