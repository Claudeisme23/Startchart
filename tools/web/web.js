/* Starchart web/PWA shim (web build only, loaded before every game script). Android never loads this file. */
(function (root) {
  root.SC_WEB = true;
  const de = document.documentElement;
  de.classList.add('web');
  if ((root.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone) de.classList.add('standalone');
  // Tablets: the game is laid out for a ~860px-tall phone. Widen the layout viewport so the browser scales the
  // whole game up instead of drawing a phone-sized game in the middle of an iPad. Phones and desktops keep 1:1.
  const DESIGN_H = 860;
  function fitViewport() {
    const m = document.querySelector('meta[name=viewport]'); if (!m) return;
    const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    const land = root.matchMedia ? matchMedia('(orientation: landscape)').matches : innerWidth > innerHeight;
    const W = land ? b : a, H = land ? a : b;
    const touch = (navigator.maxTouchPoints || 0) > 0;
    let w = 'device-width';
    if (touch && a >= 600) { const t = Math.round(W * DESIGN_H / H); if (t < W * 0.97) w = String(Math.max(430, t)); }
    const c = 'width=' + w + ', initial-scale=' + (w === 'device-width' ? '1' : String(Math.round(W / +w * 1000) / 1000)) + ', maximum-scale=' + (w === 'device-width' ? '1' : String(Math.round(W / +w * 1000) / 1000)) + ', user-scalable=no, viewport-fit=cover';
    if (m.getAttribute('content') !== c) m.setAttribute('content', c);
  }
  fitViewport();
  addEventListener('orientationchange', () => setTimeout(fitViewport, 60));
  addEventListener('resize', fitViewport);
  // iOS Safari only lets Web Audio start inside a user gesture (touchend/click, not always touchstart).
  function unlockAudio() {
    try { root.SFX && SFX.unlock(); } catch (e) {}
  }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlockAudio, { passive: true, capture: true }));
  // Re-arm after the tab comes back (iOS suspends the context in the background).
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ['touchend', 'pointerup'].forEach(ev => addEventListener(ev, unlockAudio, { once: true, passive: true, capture: true })); });
  // Sideways phone: a small "turn it upright" card (CSS shows it only for short landscape touch screens).
  const ROT = { en: 'Turn your phone upright', fr: 'Tournez votre téléphone', es: 'Gira el teléfono', pt: 'Gire o telefone', de: 'Drehe dein Handy hochkant', it: 'Ruota il telefono',
    ru: 'Поверните телефон', tr: 'Telefonu dikey çevirin', id: 'Putar ponsel ke tegak', ja: '縦向きにしてください', ko: '세로로 돌려 주세요', zh: '请竖屏游玩' };
  document.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div'); d.id = 'rotate'; d.setAttribute('translate', 'no');
    d.innerHTML = '<b>📱</b><span></span>'; d.querySelector('span').textContent = ROT[root.SC_LANG_CODE] || ROT.en; document.body.appendChild(d);
  });
  // Offline play: cache every asset with the service worker.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    addEventListener('load', () => { navigator.serviceWorker.register('sw.js').then(r => { root.SC_SW = r; }).catch(() => {}); });
  }
})(window);
