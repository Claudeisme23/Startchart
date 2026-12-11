/* Starchart intro: low-res real-time 3D on a 2D canvas, upscaled with hard pixels. Original art. */
(function () {
  const KEY = 'starchart.intro.v1';
  const FULL = 9.0, STING_FROM = 7.1;
  function play(opts = {}) {
    const seen = localStorage.getItem(KEY) === '1' && !opts.full;
    const wrap = document.createElement('div'); wrap.id = 'intro';
    const cv = document.createElement('canvas'); wrap.appendChild(cv);
    const hint = document.createElement('div'); hint.className = 'intro-skip'; hint.textContent = 'Tap to skip'; wrap.appendChild(hint);
    document.body.appendChild(wrap);
    const vw = innerWidth, vh = innerHeight, W = 144, H = Math.round(W * vh / vw);
    cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const sfx = n => window.SFX && SFX.play(n);
    const INK = (window.ART && ART.INK) || {};
    const suits = ['sun', 'moon', 'star', 'nebula', 'sun'];
    const imgs = suits.map(s => { const im = new Image(); if (window.ART) im.src = ART.big(s); return im; });
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 170 }, () => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd() * 0.9 + 0.1 }));
    const blobs = [['#5b2a86', .25, .3, .7], ['#1d3f8a', .8, .45, .6], ['#8a2a5b', .45, .8, .5]];
    // constellation: 5 points in 3D (unit space), drawn around the upper middle
    const con = [[-.8, -.15, .1], [-.35, .25, -.2], [0, -.3, .25], [.4, .2, -.1], [.8, -.25, .05]];
    const fired = {};
    const once = (k, f) => { if (!fired[k]) { fired[k] = 1; f(); } };
    let t0 = performance.now() / 1000 - (seen ? STING_FROM : 0), done = false, raf;
    const end = seen ? STING_FROM + 1.9 : FULL;
    const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
    const px = (x, y, c, s = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), s, s); };
    function proj(p, rot, cx, cy, sc) {
      const c = Math.cos(rot), s = Math.sin(rot); const x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c + 2.4;
      return [cx + x / z * sc, cy + p[1] / z * sc, z];
    }
    function sky(t) {
      g.fillStyle = '#0a0720'; g.fillRect(0, 0, W, H);
      blobs.forEach(([c, bx, by, r], i) => {
        const x = (bx + Math.sin(t * .3 + i) * .05) * W, y = (by + Math.cos(t * .25 + i) * .04) * H, R = r * W;
        const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, c + 'aa'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      });
      const speed = t < 1.8 ? 1.3 - t * .5 : .25;
      stars.forEach(s => {
        const ox = W / 2 + s.x / s.z * W * .5, oy = H * .45 + s.y / s.z * W * .5;
        s.z -= speed * 0.016; let fresh = false; if (s.z < .08) { s.z = 1; s.x = rnd() * 2 - 1; s.y = rnd() * 2 - 1; fresh = true; }
        const x = W / 2 + s.x / s.z * W * .5, y = H * .45 + s.y / s.z * W * .5;
        const b = Math.min(255, 90 + (1 - s.z) * 200) | 0, col = `rgb(${b},${b},${Math.min(255, b + 30)})`;
        if (speed > .5 && !fresh) { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); }
        px(x, y, col, s.z < .3 ? 2 : 1);
      });
    }
    function dome(t) {
      const rise = ease((t - 1.6) / 1.0), leave = ease((t - 5.6) / .9);
      if (rise <= 0 || leave >= 1) return null;
      const r = Math.round(W * .26), cx = W / 2, base = Math.round(H + r * .2 - rise * (r * 1.25) + leave * r * 2);
      g.fillStyle = '#1b1430'; g.fillRect(cx - r - 4, base, 2 * r + 8, H);
      g.fillStyle = '#2b2142'; g.fillRect(cx - r - 4, base, 2 * r + 8, 2);
      const rot = t * .9, open = ease((t - 2.5) / .5);
      for (let yy = 0; yy < r; yy++) {
        const hw = Math.round(Math.sqrt(r * r - (r - yy) * (r - yy)));
        for (let xx = -hw; xx <= hw; xx++) {
          const a = Math.asin(Math.max(-1, Math.min(1, xx / (hw || 1)))) + rot;
          const rib = Math.abs(Math.sin(a * 4)) < .18, lit = xx < -hw * .2;
          let c = lit ? '#8a92a8' : '#5d6378'; if (rib) c = '#3b3f52'; if (yy < 2) c = '#a9b0c4';
          if (Math.abs(xx) <= Math.round(open * 3) && yy < r - 2) c = '#120c22';
          px(cx + xx, base - r + yy, c);
        }
      }
      return [cx, base - r];
    }
    function draw() {
      const t = performance.now() / 1000 - t0;
      if (t >= end) return finish();
      g.save();
      if (t > 7.45 && t < 7.9) g.translate((rnd() - .5) * 3, (rnd() - .5) * 3);
      sky(t);
      once('w', () => !seen && sfx('whoosh'));
      const top = dome(t);
      const rot = Math.sin(t * .5) * .5, cy = H * .32, sc = W * .95;
      const P = con.map(p => proj(p, rot, W / 2, cy, sc));
      // beam
      if (top && t > 2.9 && t < 6.2) {
        once('b', () => sfx('beam'));
        const a = Math.min(1, (t - 2.9) / .3) * (t > 5.7 ? (6.2 - t) / .5 : 1);
        g.globalAlpha = a * (.75 + Math.sin(t * 40) * .1); g.fillStyle = '#ffd36e';
        const tx = P[2][0], ty = P[2][1];
        const n = Math.ceil(Math.abs(ty - top[1])) + 1; for (let i = 0; i <= n; i++) { const k = i / n, x = top[0] + (tx - top[0]) * k, y = top[1] + (ty - top[1]) * k, w = 1 + (1 - k) * 2; g.fillRect(Math.round(x - w / 2), Math.round(y), Math.ceil(w), 1); }
        g.globalAlpha = 1;
      }
      // constellation
      if (t > 3.5 && t < 6.6) {
        const fade = t > 6.1 ? (6.6 - t) / .5 : 1; g.globalAlpha = fade;
        P.forEach((p, i) => {
          const ti = 3.6 + i * .35; if (t < ti) return; once('s' + i, () => sfx2('chip', i * 3));
          if (i > 0) { const k = ease((t - ti) / .3), q = P[i - 1]; g.strokeStyle = '#ffd36e'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(q[0]) + .5, Math.round(q[1]) + .5); g.lineTo(Math.round(q[0] + (p[0] - q[0]) * k) + .5, Math.round(q[1] + (p[1] - q[1]) * k) + .5); g.stroke(); }
          const pulse = 1 + (t - ti < .25 ? 1 : 0), x = Math.round(p[0]), y = Math.round(p[1]);
          px(x - 1 - pulse, y, '#fff6c8', 1); px(x + 1 + pulse, y, '#fff6c8', 1); px(x, y - 1 - pulse, '#fff6c8', 1); px(x, y + 1 + pulse, '#fff6c8', 1); px(x - 1, y - 1, '#ffffff', 3);
        });
        if (t > 5.4) once('c', () => sfx('chart'));
        g.globalAlpha = 1;
      }
      // cards fly from the stars and fan toward camera
      if (!seen && t > 6.0 && t < 7.55) {
        P.forEach((p, i) => {
          const k = ease((t - 6.0 - i * .06) / 1.1); once('d' + i, () => sfx2('deal', i));
          const fx = W / 2 + (i - 2) * W * .17, fy = H * .5 + Math.abs(i - 2) * 4;
          const x = p[0] + (fx - p[0]) * k, y = p[1] + (fy - p[1]) * k, s = .2 + k * .8;
          const spin = (1 - k) * Math.PI * 3 + (i - 2) * .12 * k, cw = Math.max(1, Math.abs(Math.cos(spin)) * 24 * s), ch = 34 * s;
          g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate((i - 2) * .14 * k);
          g.fillStyle = '#231b2e'; g.fillRect(-cw / 2 - 1, -ch / 2 - 1, cw + 2, ch + 2);
          if (Math.cos(spin) > 0) { g.fillStyle = '#f6efdc'; g.fillRect(-cw / 2, -ch / 2, cw, ch); if (imgs[i].complete && cw > 6) g.drawImage(imgs[i], -cw * .35, -ch * .2, cw * .7, cw * .7); }
          else { g.fillStyle = '#4b2a8a'; g.fillRect(-cw / 2, -ch / 2, cw, ch); g.fillStyle = '#ffd36e'; g.fillRect(-1, -1, 2, 2); }
          g.restore();
        });
      }
      // logo
      if (t > 7.4) {
        once('L', () => { sfx('boom'); navigator.vibrate && navigator.vibrate(40); });
        const k = ease((t - 7.4) / .35), fs = Math.round(W / 7.2);
        g.font = `700 ${fs}px Pix, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const y = H * .42;
        g.fillStyle = '#000'; g.fillText('STARCHART', W / 2 + 1, y + 2);
        g.fillStyle = '#ffd36e'; g.globalAlpha = k; g.fillText('STARCHART', W / 2, y); g.globalAlpha = 1;
        g.font = `${Math.round(fs * .42)}px Pix, monospace`; g.fillStyle = '#b9a6ff'; g.globalAlpha = ease((t - 7.8) / .4);
        g.fillText('chart the night sky', W / 2, y + fs * .95); g.globalAlpha = 1;
        const fl = 1 - (t - 7.4) / .35; if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(-4, -4, W + 8, H + 8); }
      }
      g.restore();
      const out = t - (end - .5); if (out > 0) wrap.style.opacity = String(1 - out / .5);
      raf = requestAnimationFrame(draw);
    }
    function sfx2(n, a) { window.SFX && SFX.play(n, a); }
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf); localStorage.setItem(KEY, '1');
      wrap.style.transition = 'opacity .25s'; wrap.style.opacity = '0'; setTimeout(() => wrap.remove(), 260);
      opts.onDone && opts.onDone();
    }
    wrap.addEventListener('pointerdown', e => { e.preventDefault(); finish(); });
    (document.fonts && document.fonts.load ? document.fonts.load('700 20px Pix').catch(() => {}) : Promise.resolve()).then(() => { t0 = performance.now() / 1000 - (seen ? STING_FROM : 0); draw(); });
    return { skip: finish, get t() { return performance.now() / 1000 - t0; } };
  }
  window.INTRO = { play, reset: () => localStorage.removeItem(KEY) };
})();
